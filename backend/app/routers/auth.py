from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.audit import LOGIN_FAILED, LOGIN_SUCCESS, RECOVERY_CODE_USED, SIGNUP, log_event
from app.config import settings
from app.database import get_db
from app.models import AuditLog, User
from app.schemas import LoginIn, SaltOut, SignupIn, TokenOut, UserOut
from app.two_factor import verify_second_factor
from app.security import (
    DUMMY_HASH,
    create_access_token,
    decode_access_token,
    fake_salt,
    hash_auth_key,
    verify_auth_key,
)

router = APIRouter(prefix="/auth", tags=["auth"])
bearer = HTTPBearer()


def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    decoded = decode_access_token(creds.credentials)
    user = db.get(User, decoded[0]) if decoded else None
    if not user or user.token_version != decoded[1]:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token")
    return user


def _too_many_failures(db: Session, request: Request) -> bool:
    """Throttle by IP using the audit log, so unknown emails count too and the
    response never reveals whether an account exists."""
    ip = request.client.host if request.client else None
    if ip is None:
        return False
    since = datetime.now(timezone.utc) - timedelta(minutes=settings.login_window_minutes)
    failures = (
        db.query(func.count(AuditLog.id))
        .filter(
            AuditLog.event == LOGIN_FAILED,
            AuditLog.ip == ip,
            AuditLog.created_at >= since,
        )
        .scalar()
    )
    return failures >= settings.login_max_failures


@router.post("/signup", response_model=TokenOut, status_code=201)
def signup(data: SignupIn, request: Request, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")
    user = User(
        email=email, kdf_salt=data.kdf_salt, auth_hash=hash_auth_key(data.auth_key)
    )
    db.add(user)
    db.flush()  # assigns user.id
    log_event(db, SIGNUP, user.id, request)
    db.commit()
    db.refresh(user)
    return TokenOut(access_token=create_access_token(user.id, user.token_version))


@router.get("/salt", response_model=SaltOut)
def get_salt(email: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == email.lower()).first()
    return SaltOut(kdf_salt=user.kdf_salt if user else fake_salt(email))


@router.post("/login", response_model=TokenOut)
def login(data: LoginIn, request: Request, db: Session = Depends(get_db)):
    if _too_many_failures(db, request):
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Too many failed attempts. Try again in a few minutes.",
            headers={"Retry-After": str(settings.login_window_minutes * 60)},
        )
    user = db.query(User).filter(User.email == data.email.lower()).first()
    valid = verify_auth_key(user.auth_hash if user else DUMMY_HASH, data.auth_key)
    if not user or not valid:
        log_event(db, LOGIN_FAILED, user.id if user else None, request)
        db.commit()
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid credentials")
    method = None
    if user.totp_enabled:
        if not data.totp_code:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "two_factor_required")
        method = verify_second_factor(user, data.totp_code)
        if method is None:
            log_event(db, LOGIN_FAILED, user.id, request)
            db.commit()
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid credentials")
    log_event(db, LOGIN_SUCCESS, user.id, request)
    if method == "recovery":
        log_event(db, RECOVERY_CODE_USED, user.id, request)
    db.commit()
    return TokenOut(access_token=create_access_token(user.id, user.token_version))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return UserOut(id=user.id, email=user.email, two_factor_enabled=user.totp_enabled)
