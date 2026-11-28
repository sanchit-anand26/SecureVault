SALT = "A" * 24
KEY = "k" * 64
ITEM = {"ciphertext": "Y2lwaGVydGV4dA==", "iv": "aXZpdml2aXZpdml2"}


def signup(client, email="a@example.com"):
    r = client.post(
        "/auth/signup", json={"email": email, "kdf_salt": SALT, "auth_key": KEY}
    )
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def events(client, headers):
    return [e["event"] for e in client.get("/audit/logs", headers=headers).json()]


def test_auth_events_logged(client):
    h = signup(client)
    client.post("/auth/login", json={"email": "a@example.com", "auth_key": "x" * 64})
    client.post("/auth/login", json={"email": "a@example.com", "auth_key": KEY})
    assert events(client, h) == ["login_success", "login_failed", "signup"]


def test_vault_events_logged(client):
    h = signup(client)
    item_id = client.post("/vault/items", json=ITEM, headers=h).json()["id"]
    client.put(f"/vault/items/{item_id}", json=ITEM, headers=h)
    client.delete(f"/vault/items/{item_id}", headers=h)
    assert events(client, h)[:3] == ["item_deleted", "item_updated", "item_created"]


def test_logs_are_per_user(client):
    h1 = signup(client, "one@example.com")
    h2 = signup(client, "two@example.com")
    client.post("/vault/items", json=ITEM, headers=h1)
    assert "item_created" not in events(client, h2)


def test_unknown_email_failure_not_visible_to_anyone(client):
    h = signup(client)
    client.post("/auth/login", json={"email": "ghost@example.com", "auth_key": KEY})
    assert events(client, h) == ["signup"]


def test_limit_validation_and_auth(client):
    h = signup(client)
    assert client.get("/audit/logs", params={"limit": 0}, headers=h).status_code == 422
    assert client.get("/audit/logs").status_code in (401, 403)
