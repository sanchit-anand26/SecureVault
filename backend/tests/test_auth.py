EMAIL = "user@example.com"
SALT = "A" * 24
KEY = "k" * 64


def signup(client, email=EMAIL, key=KEY):
    return client.post(
        "/auth/signup", json={"email": email, "kdf_salt": SALT, "auth_key": key}
    )


def test_signup_and_me(client):
    r = signup(client)
    assert r.status_code == 201
    token = r.json()["access_token"]
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == EMAIL


def test_duplicate_email_rejected(client):
    signup(client)
    assert signup(client).status_code == 409


def test_login_success_and_wrong_key(client):
    signup(client)
    ok = client.post("/auth/login", json={"email": EMAIL, "auth_key": KEY})
    assert ok.status_code == 200
    bad = client.post("/auth/login", json={"email": EMAIL, "auth_key": "x" * 64})
    assert bad.status_code == 401


def test_login_unknown_email(client):
    r = client.post("/auth/login", json={"email": "no@example.com", "auth_key": KEY})
    assert r.status_code == 401


def test_salt_known_and_unknown(client):
    signup(client)
    assert client.get("/auth/salt", params={"email": EMAIL}).json()["kdf_salt"] == SALT
    a = client.get("/auth/salt", params={"email": "no@example.com"}).json()
    b = client.get("/auth/salt", params={"email": "no@example.com"}).json()
    assert a == b and a["kdf_salt"] != SALT


def test_me_requires_valid_token(client):
    assert client.get("/auth/me").status_code in (401, 403)
    bad = client.get("/auth/me", headers={"Authorization": "Bearer nonsense"})
    assert bad.status_code == 401
