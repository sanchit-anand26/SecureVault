import re

import pytest

from app import totp

T0 = 1_700_000_000.0
STEP0 = int(T0 // 30)
EMAIL = "a@example.com"
SALT = "A" * 24
KEY = "k" * 64


@pytest.fixture(autouse=True)
def fixed_clock(monkeypatch):
    monkeypatch.setattr(totp, "current_time", lambda: T0)


def code_at(secret, step):
    return totp._hotp(secret, step)


def signup(client):
    r = client.post("/auth/signup", json={"email": EMAIL, "kdf_salt": SALT, "auth_key": KEY})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def enable_2fa(client, headers):
    secret = client.post("/account/2fa/setup", headers=headers).json()["secret"]
    r = client.post("/account/2fa/enable", json={"code": code_at(secret, STEP0)}, headers=headers)
    assert r.status_code == 200
    return secret, r.json()["recovery_codes"]


def login(client, code=None):
    body = {"email": EMAIL, "auth_key": KEY}
    if code is not None:
        body["totp_code"] = code
    return client.post("/auth/login", json=body)


def test_setup_and_enable_returns_recovery_codes(client):
    h = signup(client)
    assert client.get("/auth/me", headers=h).json()["two_factor_enabled"] is False
    secret, codes = enable_2fa(client, h)
    assert client.get("/auth/me", headers=h).json()["two_factor_enabled"] is True
    assert len(codes) == 8 and len(set(codes)) == 8
    assert all(re.fullmatch(r"[0-9a-f]{5}-[0-9a-f]{5}", c) for c in codes)


def test_login_needs_a_code_once_enabled(client):
    h = signup(client)
    secret, _ = enable_2fa(client, h)
    missing = login(client)
    assert missing.status_code == 403 and missing.json()["detail"] == "two_factor_required"
    ok = login(client, code_at(secret, STEP0 + 1))
    assert ok.status_code == 200
    token = ok.json()["access_token"]
    assert client.get("/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 200


def test_wrong_code_is_rejected_and_logged(client):
    h = signup(client)
    enable_2fa(client, h)
    assert login(client, "000000").status_code == 401
    events = [e["event"] for e in client.get("/audit/logs", headers=h).json()]
    assert "login_failed" in events


def test_a_used_code_cannot_be_replayed(client):
    h = signup(client)
    secret, _ = enable_2fa(client, h)  # consumed the code of STEP0 while enabling
    assert login(client, code_at(secret, STEP0)).status_code == 401
    assert login(client, code_at(secret, STEP0 + 1)).status_code == 200
    assert login(client, code_at(secret, STEP0 + 1)).status_code == 401


def test_recovery_code_works_exactly_once(client):
    h = signup(client)
    _, codes = enable_2fa(client, h)
    assert login(client, codes[0]).status_code == 200
    assert login(client, codes[0]).status_code == 401
    assert login(client, codes[1].upper().replace("-", " ")).status_code == 200
    events = [e["event"] for e in client.get("/audit/logs", headers=h).json()]
    assert "recovery_code_used" in events


def test_enable_rules(client):
    h = signup(client)
    assert client.post("/account/2fa/enable", json={"code": "123456"}, headers=h).status_code == 409
    secret = client.post("/account/2fa/setup", headers=h).json()["secret"]
    assert client.post("/account/2fa/enable", json={"code": "000000"}, headers=h).status_code == 400
    assert client.get("/auth/me", headers=h).json()["two_factor_enabled"] is False
    assert client.post("/account/2fa/enable", json={"code": code_at(secret, STEP0)}, headers=h).status_code == 200
    assert client.post("/account/2fa/setup", headers=h).status_code == 409


def test_disable_needs_password_and_code(client, monkeypatch):
    h = signup(client)
    secret, _ = enable_2fa(client, h)
    monkeypatch.setattr(totp, "current_time", lambda: T0 + 120)  # four steps later
    good = code_at(secret, STEP0 + 4)

    wrong_pw = client.post("/account/2fa/disable", json={"current_auth_key": "x" * 64, "code": good}, headers=h)
    assert wrong_pw.status_code == 401
    wrong_code = client.post("/account/2fa/disable", json={"current_auth_key": KEY, "code": "000000"}, headers=h)
    assert wrong_code.status_code == 401
    assert client.get("/auth/me", headers=h).json()["two_factor_enabled"] is True

    ok = client.post("/account/2fa/disable", json={"current_auth_key": KEY, "code": good}, headers=h)
    assert ok.status_code == 204
    assert client.get("/auth/me", headers=h).json()["two_factor_enabled"] is False
    assert login(client).status_code == 200


def test_requires_auth(client):
    assert client.post("/account/2fa/setup").status_code in (401, 403)
