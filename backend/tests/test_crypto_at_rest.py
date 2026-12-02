import pytest
from cryptography.fernet import InvalidToken

from app.config import settings
from app.crypto_at_rest import decrypt_secret, encrypt_secret


def test_round_trip_and_not_plaintext():
    token = encrypt_secret("JBSWY3DPEHPK3PXP")
    assert "JBSWY3DPEHPK3PXP" not in token
    assert decrypt_secret(token) == "JBSWY3DPEHPK3PXP"


def test_unreadable_after_secret_key_change(monkeypatch):
    token = encrypt_secret("JBSWY3DPEHPK3PXP")
    monkeypatch.setattr(settings, "secret_key", "a-different-key")
    with pytest.raises(InvalidToken):
        decrypt_secret(token)
