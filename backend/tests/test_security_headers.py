def test_api_responses_carry_security_headers(client):
    r = client.get("/health")
    assert r.headers["cache-control"] == "no-store"
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["x-frame-options"] == "DENY"
    assert r.headers["referrer-policy"] == "no-referrer"
    assert "max-age" in r.headers["strict-transport-security"]
    assert r.headers["content-security-policy"] == "default-src 'none'; frame-ancestors 'none'"


def test_sensitive_endpoints_are_not_cacheable(client):
    r = client.get("/auth/salt", params={"email": "a@example.com"})
    assert r.headers["cache-control"] == "no-store"


def test_error_responses_also_carry_headers(client):
    r = client.get("/auth/me")  # no token
    assert r.status_code in (401, 403)
    assert r.headers["x-content-type-options"] == "nosniff"


def test_docs_keep_working_without_the_strict_csp(client):
    r = client.get("/docs")
    assert r.status_code == 200
    assert "content-security-policy" not in r.headers
    assert r.headers["x-content-type-options"] == "nosniff"
