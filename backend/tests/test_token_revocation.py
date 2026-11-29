from datetime import datetime, timedelta, timezone

import jwt

from app.config import settings

SALT = "A" * 24
KEY = "k" * 64
EMAIL = "a@example.com"


def auth(token):
    return {"Authorization": f"Bearer {token}"}


def signup(client):
    r = client.post("/auth/signup", json={"email": EMAIL, "kdf_salt": SALT, "auth_key": KEY})
    return r.json()["access_token"]


def test_old_token_rejected_after_password_change(client):
    old = signup(client)
    r = client.post(
        "/account/change-password",
        json={
            "current_auth_key": KEY,
            "new_kdf_salt": "B" * 24,
            "new_auth_key": "n" * 64,
            "items": [],
        },
        headers=auth(old),
    )
    assert r.status_code == 200
    assert client.get("/auth/me", headers=auth(old)).status_code == 401
    assert client.get("/auth/me", headers=auth(r.json()["access_token"])).status_code == 200


def test_logout_all_revokes_every_session(client):
    first = signup(client)
    second = client.post("/auth/login", json={"email": EMAIL, "auth_key": KEY}).json()["access_token"]
    assert client.post("/account/logout-all", headers=auth(first)).status_code == 204
    assert client.get("/auth/me", headers=auth(first)).status_code == 401
    assert client.get("/auth/me", headers=auth(second)).status_code == 401
    again = client.post("/auth/login", json={"email": EMAIL, "auth_key": KEY}).json()["access_token"]
    assert client.get("/auth/me", headers=auth(again)).status_code == 200


def test_token_without_version_is_rejected(client):
    signup(client)
    legacy = jwt.encode(
        {"sub": "1", "exp": datetime.now(timezone.utc) + timedelta(minutes=5)},
        settings.secret_key,
        algorithm="HS256",
    )
    assert client.get("/auth/me", headers=auth(legacy)).status_code == 401
