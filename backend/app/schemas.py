from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class SignupIn(BaseModel):
    email: str = Field(pattern=EMAIL_PATTERN, max_length=255)
    kdf_salt: str = Field(min_length=16, max_length=64)
    auth_key: str = Field(min_length=32, max_length=256)


class LoginIn(BaseModel):
    email: str = Field(max_length=255)
    auth_key: str = Field(min_length=32, max_length=256)
    totp_code: str | None = Field(default=None, max_length=32)  # 6-digit code or recovery code


class SaltOut(BaseModel):
    kdf_salt: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    two_factor_enabled: bool = False


class VaultItemIn(BaseModel):
    ciphertext: str = Field(min_length=1, max_length=20000)
    iv: str = Field(min_length=12, max_length=32)


class VaultItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    ciphertext: str
    iv: str
    created_at: datetime
    updated_at: datetime


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event: str
    ip: str | None
    created_at: datetime


class ReencryptedItem(BaseModel):
    id: int
    ciphertext: str = Field(min_length=1, max_length=20000)
    iv: str = Field(min_length=12, max_length=32)


class ChangePasswordIn(BaseModel):
    current_auth_key: str = Field(min_length=32, max_length=256)
    new_kdf_salt: str = Field(min_length=16, max_length=64)
    new_auth_key: str = Field(min_length=32, max_length=256)
    # Every item of the user, re-encrypted with the new key.
    items: list[ReencryptedItem] = Field(max_length=5000)


class TwoFactorSetupOut(BaseModel):
    secret: str
    otpauth_uri: str


class TwoFactorCodeIn(BaseModel):
    code: str = Field(min_length=6, max_length=32)


class TwoFactorEnabledOut(BaseModel):
    recovery_codes: list[str]


class TwoFactorDisableIn(BaseModel):
    current_auth_key: str = Field(min_length=32, max_length=256)
    code: str = Field(min_length=6, max_length=32)


class DeleteAccountIn(BaseModel):
    current_auth_key: str = Field(min_length=32, max_length=256)
    code: str | None = Field(default=None, max_length=32)  # needed when 2FA is on
