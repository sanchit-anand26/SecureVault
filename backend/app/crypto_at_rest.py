import base64
import hashlib

from cryptography.fernet import Fernet

from app.config import settings


def _fernet() -> Fernet:
    # The key is derived from SECRET_KEY, so rotating SECRET_KEY makes stored 2FA secrets unreadable.
    key = base64.urlsafe_b64encode(
        hashlib.sha256(("securevault-totp:" + settings.secret_key).encode()).digest()
    )
    return Fernet(key)


def encrypt_secret(plaintext: str) -> str:
    return _fernet().encrypt(plaintext.encode()).decode()


def decrypt_secret(token: str) -> str:
    """Raises cryptography.fernet.InvalidToken if the token is damaged or the key changed."""
    return _fernet().decrypt(token.encode()).decode()
