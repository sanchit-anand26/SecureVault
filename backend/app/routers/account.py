from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.audit import LOGIN_FAILED, PASSWORD_CHANGED, SESSIONS_REVOKED, log_event
from app.database import get_db
from app.models import User, VaultItem
from app.routers.auth import _too_many_failures, get_current_user
from app.schemas import ChangePasswordIn, TokenOut
from app.security import create_access_token, hash_auth_key, verify_auth_key

router = APIRouter(prefix="/account", tags=["account"])


@router.post("/change-password", response_model=TokenOut)
def change_password(
    data: ChangePasswordIn,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if _too_many_failures(db, request):
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Too many failed attempts. Try again in a few minutes.",
        )

    # Re-authenticate: a stolen token alone must not be enough to change the password.
    if not verify_auth_key(user.auth_hash, data.current_auth_key):
        log_event(db, LOGIN_FAILED, user.id, request)  # counts toward throttling
        db.commit()
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED, "Current master password is incorrect"
        )

    # The client must send every item, otherwise some would stay encrypted with
    # the old key and become unreadable forever.
    items = db.query(VaultItem).filter(VaultItem.user_id == user.id).all()
    sent = {i.id: i for i in data.items}
    if len(sent) != len(data.items) or set(sent) != {i.id for i in items}:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Your vault changed. Reload the page and try again."
        )

    for item in items:
        item.ciphertext = sent[item.id].ciphertext
        item.iv = sent[item.id].iv
    user.kdf_salt = data.new_kdf_salt
    user.auth_hash = hash_auth_key(data.new_auth_key)
    user.token_version += 1  # signs out every other session
    log_event(db, PASSWORD_CHANGED, user.id, request)
    db.commit()  # salt, hash and all items change together or not at all
    return TokenOut(access_token=create_access_token(user.id, user.token_version))


@router.post("/logout-all", status_code=204)
def logout_all(
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Invalidates every token issued so far, on every device."""
    user.token_version += 1
    log_event(db, SESSIONS_REVOKED, user.id, request)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
