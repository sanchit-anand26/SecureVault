SALT = "A" * 24
KEY = "k" * 64
EMAIL = "a@example.com"


def signup(client):
    client.post("/auth/signup", json={"email": EMAIL, "kdf_salt": SALT, "auth_key": KEY})


def test_login_blocked_after_too_many_failures(client):
    signup(client)
    bad = {"email": EMAIL, "auth_key": "x" * 64}
    for _ in range(10):
        assert client.post("/auth/login", json=bad).status_code == 401
    assert client.post("/auth/login", json=bad).status_code == 429
    good = client.post("/auth/login", json={"email": EMAIL, "auth_key": KEY})
    assert good.status_code == 429


def test_unknown_email_failures_are_throttled_too(client):
    bad = {"email": "ghost@example.com", "auth_key": "x" * 64}
    for _ in range(10):
        client.post("/auth/login", json=bad)
    assert client.post("/auth/login", json=bad).status_code == 429


def test_few_failures_do_not_block(client):
    signup(client)
    for _ in range(3):
        client.post("/auth/login", json={"email": EMAIL, "auth_key": "x" * 64})
    ok = client.post("/auth/login", json={"email": EMAIL, "auth_key": KEY})
    assert ok.status_code == 200
