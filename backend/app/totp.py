"""TOTP (RFC 6238, SHA-1, 6 digits, 30 s) using only the standard library."""
import base64
import hmac
import os
import struct
import time
from urllib.parse import quote, urlencode

PERIOD = 30
DIGITS = 6


def current_time() -> float:
    return time.time()


def generate_secret() -> str:
    """160-bit random secret, base32 without padding (what authenticator apps expect)."""
    return base64.b32encode(os.urandom(20)).decode().rstrip("=")


def _hotp(secret: str, counter: int) -> str:
    key = base64.b32decode(secret + "=" * (-len(secret) % 8), casefold=True)
    digest = hmac.new(key, struct.pack(">Q", counter), "sha1").digest()
    offset = digest[-1] & 0x0F
    value = struct.unpack(">I", digest[offset : offset + 4])[0] & 0x7FFFFFFF
    return str(value % 10**DIGITS).zfill(DIGITS)


def verify_totp(
    secret: str,
    code: str,
    now: float | None = None,
    last_step: int = 0,
    window: int = 1,
) -> int | None:
    """Returns the matching time step, or None.

    Accepts +-`window` steps of clock drift. Steps <= `last_step` are rejected,
    so a code that was already used cannot be replayed.
    """
    code = code.strip().replace(" ", "")
    if len(code) != DIGITS or not code.isdigit():
        return None
    step = int((current_time() if now is None else now) // PERIOD)
    for candidate in range(step - window, step + window + 1):
        if candidate > last_step and hmac.compare_digest(_hotp(secret, candidate), code):
            return candidate
    return None


def build_otpauth_uri(secret: str, email: str, issuer: str = "SecureVault") -> str:
    label = f"{quote(issuer)}:{quote(email)}"
    query = urlencode(
        {"secret": secret, "issuer": issuer, "algorithm": "SHA1", "digits": DIGITS, "period": PERIOD}
    )
    return f"otpauth://totp/{label}?{query}"
