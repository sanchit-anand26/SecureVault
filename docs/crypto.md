# SecureVault crypto design

## Flow
1. **Signup:** the browser generates a random 16-byte salt.
2. `master password` -> PBKDF2-HMAC-SHA256 (600,000 iterations, salt) -> 256-bit master secret.
3. Master secret -> HKDF-SHA256 with two labels:
   - `securevault-enc-v1` -> AES-256-GCM key (non-extractable, stays in the browser)
   - `securevault-auth-v1` -> auth key (hex), sent to the server for login
4. Each vault item is JSON-encrypted with AES-256-GCM using a fresh random 12-byte IV.
5. The server stores only `ciphertext` and `iv`. It also hashes the auth key with Argon2 before saving it.

## What the server can learn
- Email, salt, number of items, timestamps, IPs (audit logs).
- Not: master password, encryption key, item titles, usernames, passwords or notes.

## Threat model
Protects against: database leaks, a curious server operator, tampered ciphertext (GCM authentication).

Does **not** protect against:
- A weak master password (offline guessing is slowed by PBKDF2 but not prevented).
- A compromised browser or device (malware, malicious extensions).
- A compromised server that serves malicious JavaScript (the usual web zero-knowledge limitation).
- Metadata leaks (item count, timing).

## Known limitations / future work
- Argon2id is not in Web Crypto; PBKDF2 is used for key derivation. A WASM Argon2id build is a possible upgrade.
- No master password change or account recovery yet (losing the master password means losing the data).
- Secure sharing is not implemented (needs public-key crypto).
