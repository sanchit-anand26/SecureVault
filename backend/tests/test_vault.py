SALT = "A" * 24
KEY = "k" * 64
ITEM = {"ciphertext": "Y2lwaGVydGV4dA==", "iv": "aXZpdml2aXZpdml2"}


def auth_headers(client, email="a@example.com"):
    r = client.post(
        "/auth/signup", json={"email": email, "kdf_salt": SALT, "auth_key": KEY}
    )
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_create_list_get(client):
    h = auth_headers(client)
    created = client.post("/vault/items", json=ITEM, headers=h)
    assert created.status_code == 201
    item_id = created.json()["id"]
    assert len(client.get("/vault/items", headers=h).json()) == 1
    got = client.get(f"/vault/items/{item_id}", headers=h)
    assert got.status_code == 200
    assert got.json()["ciphertext"] == ITEM["ciphertext"]


def test_update_and_delete(client):
    h = auth_headers(client)
    item_id = client.post("/vault/items", json=ITEM, headers=h).json()["id"]
    new = {"ciphertext": "bmV3Y2lwaGVy", "iv": "bmV3aXZuZXdpdm5l"}
    upd = client.put(f"/vault/items/{item_id}", json=new, headers=h)
    assert upd.status_code == 200
    assert upd.json()["ciphertext"] == new["ciphertext"]
    assert client.delete(f"/vault/items/{item_id}", headers=h).status_code == 204
    assert client.get(f"/vault/items/{item_id}", headers=h).status_code == 404


def test_users_cannot_access_each_others_items(client):
    h1 = auth_headers(client, "one@example.com")
    h2 = auth_headers(client, "two@example.com")
    item_id = client.post("/vault/items", json=ITEM, headers=h1).json()["id"]
    assert client.get(f"/vault/items/{item_id}", headers=h2).status_code == 404
    assert client.put(f"/vault/items/{item_id}", json=ITEM, headers=h2).status_code == 404
    assert client.delete(f"/vault/items/{item_id}", headers=h2).status_code == 404
    assert client.get("/vault/items", headers=h2).json() == []


def test_requires_auth(client):
    assert client.get("/vault/items").status_code in (401, 403)
    assert client.post("/vault/items", json=ITEM).status_code in (401, 403)


def test_rejects_empty_ciphertext(client):
    h = auth_headers(client)
    r = client.post("/vault/items", json={"ciphertext": "", "iv": ITEM["iv"]}, headers=h)
    assert r.status_code == 422
