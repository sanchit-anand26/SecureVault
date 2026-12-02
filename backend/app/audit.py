from fastapi import Request
from sqlalchemy.orm import Session

from app.models import AuditLog

SIGNUP = "signup"
LOGIN_SUCCESS = "login_success"
LOGIN_FAILED = "login_failed"
ITEM_CREATED = "item_created"
ITEM_UPDATED = "item_updated"
ITEM_DELETED = "item_deleted"
PASSWORD_CHANGED = "password_changed"
SESSIONS_REVOKED = "sessions_revoked"
TWO_FACTOR_ENABLED = "two_factor_enabled"
TWO_FACTOR_DISABLED = "two_factor_disabled"
RECOVERY_CODE_USED = "recovery_code_used"


def log_event(
    db: Session, event: str, user_id: int | None = None, request: Request | None = None
) -> None:
    """Add an audit entry to the session. The caller commits, so the log and the
    action it describes are saved together."""
    ip = request.client.host if request and request.client else None
    db.add(AuditLog(user_id=user_id, event=event, ip=ip))
