from app import totp

SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"  # ASCII "12345678901234567890" (RFC 6238 test secret)


def test_matches_rfc_6238_vectors():
    vectors = {
        59: "287082",
        1111111109: "081804",
        1111111111: "050471",
        1234567890: "005924",
        2000000000: "279037",
        20000000000: "353130",
    }
    for t, expected in vectors.items():
        assert totp._hotp(SECRET, t // 30) == expected


def test_accepts_current_and_neighbouring_steps_only():
    now = 1_700_000_000.0
    step = int(now // 30)
    for offset in (-1, 0, 1):
        assert totp.verify_totp(SECRET, totp._hotp(SECRET, step + offset), now=now) == step + offset
    assert totp.verify_totp(SECRET, totp._hotp(SECRET, step + 2), now=now) is None
    assert totp.verify_totp(SECRET, totp._hotp(SECRET, step - 2), now=now) is None


def test_used_steps_cannot_be_replayed():
    now = 1_700_000_000.0
    step = int(now // 30)
    code = totp._hotp(SECRET, step)
    assert totp.verify_totp(SECRET, code, now=now, last_step=step) is None
    assert totp.verify_totp(SECRET, totp._hotp(SECRET, step + 1), now=now, last_step=step) == step + 1


def test_rejects_malformed_codes_and_tolerates_spaces():
    now = 1_700_000_000.0
    code = totp._hotp(SECRET, int(now // 30))
    assert totp.verify_totp(SECRET, "abcdef", now=now) is None
    assert totp.verify_totp(SECRET, code[:5], now=now) is None
    assert totp.verify_totp(SECRET, code + "0", now=now) is None
    assert totp.verify_totp(SECRET, f"{code[:3]} {code[3:]}", now=now) is not None


def test_generate_secret_is_valid_base32_and_random():
    a, b = totp.generate_secret(), totp.generate_secret()
    assert a != b and len(a) == 32
    assert totp._hotp(a, 1).isdigit()


def test_otpauth_uri():
    uri = totp.build_otpauth_uri("ABCDEFGH", "a@b.com")
    assert uri.startswith("otpauth://totp/SecureVault:a%40b.com?")
    assert "secret=ABCDEFGH" in uri and "issuer=SecureVault" in uri
