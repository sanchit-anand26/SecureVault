import sqlalchemy as sa

from app.migrate import run_migrations


def columns(engine, table):
    return [c["name"] for c in sa.inspect(engine).get_columns(table)]


def test_fresh_database_is_fully_created_and_rerun_is_safe(tmp_path):
    url = f"sqlite:///{tmp_path / 'fresh.db'}"
    run_migrations(url)
    run_migrations(url)  # running again must not fail
    engine = sa.create_engine(url)
    tables = set(sa.inspect(engine).get_table_names())
    assert {"users", "vault_items", "audit_logs"} <= tables
    assert "token_version" in columns(engine, "users")
    assert {"totp_secret_enc", "totp_enabled", "totp_last_step", "recovery_codes"} <= set(
        columns(engine, "users")
    )
    engine.dispose()


def test_database_created_before_alembic_is_upgraded_without_data_loss(tmp_path):
    url = f"sqlite:///{tmp_path / 'old.db'}"
    engine = sa.create_engine(url)
    with engine.begin() as conn:
        conn.execute(sa.text(
            "CREATE TABLE users (id INTEGER PRIMARY KEY, email VARCHAR(255) NOT NULL, "
            "kdf_salt VARCHAR(64) NOT NULL, auth_hash VARCHAR(255) NOT NULL, "
            "created_at DATETIME NOT NULL)"
        ))
        conn.execute(sa.text(
            "INSERT INTO users VALUES (1, 'old@example.com', 's', 'h', '2026-01-01 00:00:00')"
        ))

    run_migrations(url)

    assert "token_version" in columns(engine, "users")
    assert {"totp_secret_enc", "totp_enabled", "totp_last_step", "recovery_codes"} <= set(
        columns(engine, "users")
    )
    with engine.connect() as conn:
        row = conn.execute(sa.text("SELECT email, token_version FROM users WHERE id = 1")).one()
    assert tuple(row) == ("old@example.com", 0)
    assert "vault_items" in sa.inspect(engine).get_table_names()
    engine.dispose()
