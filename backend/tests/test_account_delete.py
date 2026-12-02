import pytest

from app import totp

T0 = 1_700_000_000.0
STEP0 = int(T0 // 30)
SALT = "A" * 24
KEY = "k" * 64
ITEM = {"ciphertext": "Y2lwaGVydGV4dA==", "iv": "aXZpdml2aXZpdml2"}


@pytest.fixture(autouse=True)
def fixed_clock(monkeypatch):
    monkeypatch.setattr(totp, "current_time", lambda: T0)


def signup(client, email="a@example.com"):
    r = client.post("/auth/signup", json={"email": email, "kdf_salt": SALT, "auth_key": KEY})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def delete(client, headers, key=KEY, code=None):
    body = {"current_auth_key": key}
    if code is not None:
        body["code"] = code
    return client.post("/account/delete", json=body, headers=headers)


def test_deleting_removes_the_account_and_everything_in_it(client):
    h = signup(client)
    client.post("/vault/items", json=ITEM, headers=h)
    client.post("/vault/items", json=ITEM, headers=h)

    assert delete(client, h).status_code == 204

    assert client.get("/auth/me", headers=h).status_code == 401  # token stops working
    login = client.post("/auth/login", json={"email": "a@example.com", "auth_key": KEY})
    assert login.status_code == 401

    # The same email can sign up again and starts completely empty. The new account
    # may reuse the old id, so leftover items or logs would show up here.
    h2 = signup(client)
    assert client.get("/vault/items", headers=h2).json() == []
    events = [e["event"] for e in client.get("/audit/logs", headers=h2).json()]
    assert events == ["signup"]


def test_wrong_password_deletes_nothing(client):
    h = signup(client)
    client.post("/vault/items", json=ITEM, headers=h)
    assert delete(client, h, key="x" * 64).status_code == 401
    assert client.get("/auth/me", headers=h).status_code == 200
    assert len(client.get("/vault/items", headers=h).json()) == 1


def test_other_users_are_not_affected(client):
    h1 = signup(client, "one@example.com")
    h2 = signup(client, "two@example.com")
    client.post("/vault/items", json=ITEM, headers=h2)
    assert delete(client, h1).status_code == 204
    assert client.get("/auth/me", headers=h2).status_code == 200
    assert len(client.get("/vault/items", headers=h2).json()) == 1


def test_two_factor_code_is_required_when_enabled(client):
    h = signup(client)
    secret = client.post("/account/2fa/setup", headers=h).json()["secret"]
    ok = client.post("/account/2fa/enable", json={"code": totp._hotp(secret, STEP0)}, headers=h)
    assert ok.status_code == 200

    missing = delete(client, h)
    assert missing.status_code == 403 and missing.json()["detail"] == "two_factor_required"
    assert delete(client, h, code="000000").status_code == 401
    assert client.get("/auth/me", headers=h).status_code == 200  # still there

    assert delete(client, h, code=totp._hotp(secret, STEP0 + 1)).status_code == 204
    assert client.get("/auth/me", headers=h).status_code == 401


def test_requires_auth(client):
    r = client.post("/account/delete", json={"current_auth_key": KEY})
    assert r.status_code in (401, 403)
