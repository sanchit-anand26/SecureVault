"""add two-factor columns to users"""
import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    columns = {c["name"] for c in sa.inspect(op.get_bind()).get_columns("users")}
    if "totp_secret_enc" not in columns:
        op.add_column("users", sa.Column("totp_secret_enc", sa.Text(), nullable=True))
    if "totp_enabled" not in columns:
        op.add_column(
            "users",
            sa.Column("totp_enabled", sa.Boolean(), nullable=False, server_default=sa.false()),
        )
    if "totp_last_step" not in columns:
        op.add_column(
            "users",
            sa.Column("totp_last_step", sa.Integer(), nullable=False, server_default="0"),
        )
    if "recovery_codes" not in columns:
        op.add_column("users", sa.Column("recovery_codes", sa.Text(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.drop_column("recovery_codes")
        batch.drop_column("totp_last_step")
        batch.drop_column("totp_enabled")
        batch.drop_column("totp_secret_enc")
