SALT = "A" * 24
KEY = "k" * 64
NEW_SALT = "B" * 24
NEW_KEY = "n" * 64
EMAIL = "a@example.com"
ITEM = {"ciphertext": "b2xkY2lwaGVy", "iv": "b2xkaXZvbGRpdm9s"}


def setup_user_with_items(client, count=2):
    r = client.post(
        "/auth/signup", json={"email": EMAIL, "kdf_salt": SALT, "auth_key": KEY}
    )
    headers = {"Authorization": f"Bearer {r.json()['access_token']}"}
    ids = [
        client.post("/vault/items", json=ITEM, headers=headers).json()["id"]
        for _ in range(count)
    ]
    return headers, ids


def body(ids, current=KEY):
    return {
        "current_auth_key": current,
        "new_kdf_salt": NEW_SALT,
        "new_auth_key": NEW_KEY,
        "items": [
            {"id": i, "ciphertext": f"bmV3{i}Y2lwaGVy", "iv": "bmV3aXZuZXdpdm5l"}
            for i in ids
        ],
    }


def test_change_password_rotates_everything(client):
    headers, ids = setup_user_with_items(client)
    r = client.post("/account/change-password", json=body(ids), headers=headers)
    assert r.status_code == 200
    fresh = {"Authorization": f"Bearer {r.json()['access_token']}"}
    assert client.get("/auth/salt", params={"email": EMAIL}).json()["kdf_salt"] == NEW_SALT
    ok = client.post("/auth/login", json={"email": EMAIL, "auth_key": NEW_KEY})
    assert ok.status_code == 200
    old = client.post("/auth/login", json={"email": EMAIL, "auth_key": KEY})
    assert old.status_code == 401
    item = client.get(f"/vault/items/{ids[0]}", headers=fresh).json()
    assert item["ciphertext"] == f"bmV3{ids[0]}Y2lwaGVy"
    logs = [e["event"] for e in client.get("/audit/logs", headers=fresh).json()]
    assert "password_changed" in logs


def test_wrong_current_password_changes_nothing(client):
    headers, ids = setup_user_with_items(client)
    r = client.post(
        "/account/change-password", json=body(ids, current="x" * 64), headers=headers
    )
    assert r.status_code == 401
    assert client.post("/auth/login", json={"email": EMAIL, "auth_key": KEY}).status_code == 200
    item = client.get(f"/vault/items/{ids[0]}", headers=headers).json()
    assert item["ciphertext"] == ITEM["ciphertext"]


def test_missing_item_is_rejected_and_nothing_changes(client):
    headers, ids = setup_user_with_items(client)
    r = client.post("/account/change-password", json=body(ids[:1]), headers=headers)
    assert r.status_code == 409
    assert client.post("/auth/login", json={"email": EMAIL, "auth_key": KEY}).status_code == 200
    item = client.get(f"/vault/items/{ids[0]}", headers=headers).json()
    assert item["ciphertext"] == ITEM["ciphertext"]


def test_empty_vault_can_change_password(client):
    headers, ids = setup_user_with_items(client, count=0)
    r = client.post("/account/change-password", json=body(ids), headers=headers)
    assert r.status_code == 200


def test_requires_auth(client):
    r = client.post("/account/change-password", json=body([]))
    assert r.status_code in (401, 403)
