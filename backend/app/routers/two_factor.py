import json

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.audit import LOGIN_FAILED, TWO_FACTOR_DISABLED, TWO_FACTOR_ENABLED, log_event
from app.crypto_at_rest import encrypt_secret
from app.database import get_db
from app.models import User
from app.routers.auth import _too_many_failures, get_current_user
from app.schemas import (
    TwoFactorCodeIn,
    TwoFactorDisableIn,
    TwoFactorEnabledOut,
    TwoFactorSetupOut,
)
from app.security import verify_auth_key
from app.totp import build_otpauth_uri, generate_secret, verify_totp
from app.two_factor import (
    generate_recovery_codes,
    get_secret,
    hash_recovery_code,
    verify_second_factor,
)

router = APIRouter(prefix="/account/2fa", tags=["two-factor"])


def _block_if_throttled(db: Session, request: Request) -> None:
    if _too_many_failures(db, request):
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Too many failed attempts. Try again in a few minutes.",
        )


def _fail(db: Session, user: User, request: Request, status_code: int, message: str):
    log_event(db, LOGIN_FAILED, user.id, request)  # counts toward throttling
    db.commit()
    raise HTTPException(status_code, message)


@router.post("/setup", response_model=TwoFactorSetupOut)
def setup(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Creates a pending secret. 2FA only turns on after /enable proves the app works."""
    if user.totp_enabled:
        raise HTTPException(status.HTTP_409_CONFLICT, "Two-factor authentication is already on")
    secret = generate_secret()
    user.totp_secret_enc = encrypt_secret(secret)
    user.totp_last_step = 0
    db.commit()
    return TwoFactorSetupOut(secret=secret, otpauth_uri=build_otpauth_uri(secret, user.email))


@router.post("/enable", response_model=TwoFactorEnabledOut)
def enable(
    data: TwoFactorCodeIn,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.totp_enabled:
        raise HTTPException(status.HTTP_409_CONFLICT, "Two-factor authentication is already on")
    secret = get_secret(user)
    if secret is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Start the setup first")
    _block_if_throttled(db, request)

    step = verify_totp(secret, data.code)
    if step is None:
        _fail(db, user, request, status.HTTP_400_BAD_REQUEST, "That code is not valid")

    codes = generate_recovery_codes()
    user.totp_enabled = True
    user.totp_last_step = step
    user.recovery_codes = json.dumps([hash_recovery_code(c) for c in codes])
    log_event(db, TWO_FACTOR_ENABLED, user.id, request)
    db.commit()
    return TwoFactorEnabledOut(recovery_codes=codes)  # shown once, only hashes are stored


@router.post("/disable", status_code=204)
def disable(
    data: TwoFactorDisableIn,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user.totp_enabled:
        raise HTTPException(status.HTTP_409_CONFLICT, "Two-factor authentication is not on")
    _block_if_throttled(db, request)

    # Needs both the master password and a valid code, so a stolen token is not enough.
    if not verify_auth_key(user.auth_hash, data.current_auth_key):
        _fail(db, user, request, status.HTTP_401_UNAUTHORIZED, "Current master password is incorrect")
    if verify_second_factor(user, data.code) is None:
        _fail(db, user, request, status.HTTP_401_UNAUTHORIZED, "That code is not valid")

    user.totp_secret_enc = None
    user.totp_enabled = False
    user.totp_last_step = 0
    user.recovery_codes = None
    log_event(db, TWO_FACTOR_DISABLED, user.id, request)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
