from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, String, Text, false
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    # Salt used by the client to derive keys from the master password.
    kdf_salt: Mapped[str] = mapped_column(String(64))
    # Argon2 hash of the client-derived auth key (never the master password).
    auth_hash: Mapped[str] = mapped_column(String(255))
    # Bumped to invalidate every token issued before (password change, sign out everywhere).
    token_version: Mapped[int] = mapped_column(default=0, server_default="0")
    # Two-factor (TOTP). The secret is encrypted at rest; recovery codes are stored as HMAC hashes.
    totp_secret_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    totp_enabled: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
    totp_last_step: Mapped[int] = mapped_column(default=0, server_default="0")
    recovery_codes: Mapped[str | None] = mapped_column(Text, nullable=True)  # JSON list of hashes
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow
    )


class VaultItem(Base):
    """Opaque encrypted blob. The server never sees title, username or password."""

    __tablename__ = "vault_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    ciphertext: Mapped[str] = mapped_column(Text)  # base64 AES-256-GCM output
    iv: Mapped[str] = mapped_column(String(32))  # base64 nonce, unique per item
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )


class AuditLog(Base):
    """Security events per user. Never stores passwords, keys or ciphertext."""

    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(primary_key=True)
    # NULL for events with no known account (e.g. login attempt on unknown email).
    user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=True
    )
    event: Mapped[str] = mapped_column(String(50))
    ip: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow
    )
