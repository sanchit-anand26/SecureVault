import base64
import hashlib
import hmac
from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from app.config import settings

_ph = PasswordHasher()
# Used to keep login timing similar when the email does not exist.
DUMMY_HASH = _ph.hash("dummy-auth-key")


def hash_auth_key(auth_key: str) -> str:
    return _ph.hash(auth_key)


def verify_auth_key(stored_hash: str, auth_key: str) -> bool:
    try:
        return _ph.verify(stored_hash, auth_key)
    except (VerificationError, InvalidHashError):
        return False


def fake_salt(email: str) -> str:
    """Deterministic fake salt so /auth/salt does not reveal which emails exist."""
    digest = hmac.new(
        settings.secret_key.encode(), email.lower().encode(), hashlib.sha256
    ).digest()[:16]
    return base64.b64encode(digest).decode()


def create_access_token(user_id: int, token_version: int) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.token_expire_minutes
    )
    return jwt.encode(
        {"sub": str(user_id), "ver": token_version, "exp": expire},
        settings.secret_key,
        algorithm="HS256",
    )


def decode_access_token(token: str) -> tuple[int, int] | None:
    """Returns (user_id, token_version), or None if the token is invalid."""
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
        return int(payload["sub"]), int(payload["ver"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None
