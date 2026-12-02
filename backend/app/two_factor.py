import hashlib
import hmac
import json
import secrets

from cryptography.fernet import InvalidToken

from app.config import settings
from app.crypto_at_rest import decrypt_secret
from app.models import User
from app.totp import verify_totp

RECOVERY_CODE_COUNT = 8


def generate_recovery_codes() -> list[str]:
    codes = []
    for _ in range(RECOVERY_CODE_COUNT):
        raw = secrets.token_hex(5)  # 10 hex characters
        codes.append(f"{raw[:5]}-{raw[5:]}")
    return codes


def normalize_recovery_code(code: str) -> str:
    return code.strip().lower().replace("-", "").replace(" ", "")


def hash_recovery_code(code: str) -> str:
    return hmac.new(
        settings.secret_key.encode(),
        normalize_recovery_code(code).encode(),
        hashlib.sha256,
    ).hexdigest()


def get_secret(user: User) -> str | None:
    if not user.totp_secret_enc:
        return None
    try:
        return decrypt_secret(user.totp_secret_enc)
    except InvalidToken:
        return None


def verify_second_factor(user: User, code: str, now: float | None = None) -> str | None:
    """Returns "totp", "recovery" or None.

    On success it updates the user (last used time step, or the consumed recovery
    code). The caller commits. On failure nothing is changed.
    """
    secret = get_secret(user)
    if secret is None:
        return None

    step = verify_totp(secret, code, now=now, last_step=user.totp_last_step)
    if step is not None:
        user.totp_last_step = step
        return "totp"

    hashes = json.loads(user.recovery_codes or "[]")
    candidate = hash_recovery_code(code)
    for existing in hashes:
        if hmac.compare_digest(existing, candidate):
            hashes.remove(existing)
            user.recovery_codes = json.dumps(hashes)
            return "recovery"
    return None
