# Security notes

See [crypto.md](crypto.md) for the encryption design. This page covers the rest of the stack.

## Implemented
- **Zero-knowledge storage:** the server stores only ciphertext, IVs and an Argon2 hash of a derived auth key.
- **Account enumeration resistance:** `/auth/salt` returns a deterministic fake salt for unknown emails; login verifies a dummy hash so timing looks similar.
- **Login throttling:** after 10 failed logins from one IP in 15 minutes, `/auth/login` returns `429`. Counted from the audit log, so unknown emails are throttled too.
- **Per-user isolation:** items are always queried by `user_id`; other users' items return `404`.
- **Master password change:** needs the current password, re-encrypts every item in the browser, and the server swaps salt, auth hash and all ciphertexts in one transaction (rejects the request if any item is missing).
- **Session revocation:** every token carries a version number. Changing the master password or using "Sign out everywhere" bumps it, which invalidates all existing tokens at once.
- **Encrypted backups:** exported in the browser and encrypted with a separate passphrase (PBKDF2 + HKDF + AES-256-GCM, random salt and IV). The file is useless without the passphrase, and plaintext never leaves the browser.
- **Auto-lock:** the vault locks after inactivity (5 minutes by default, configurable up to 1 hour, never disabled). The key and token are dropped from memory, and the login page explains why.
- **Clipboard auto-clear:** a copied password is removed from the clipboard after 30 seconds, or immediately when the vault locks or you log out.
- **Breached-password check (opt-in):** runs only when you click the button. For each password the browser sends just the first 5 characters of its SHA-1 hash to api.pwnedpasswords.com and compares the returned list locally, so the password and its full hash never leave the browser.
- **Tags:** stored inside the encrypted item like every other field, so the server cannot read, count or index them. Filtering and search happen in the browser.
- **Password history:** when you change an item's password, the old one is kept (last 5) inside the same encrypted item, so you can recover it after a bad change. It can be cleared per item.
- **Two-factor authentication (TOTP, RFC 6238):** verified against the RFC test vectors. The secret is encrypted at rest (Fernet, key derived from `SECRET_KEY`), a code can only be used once (replay protection), and wrong codes count toward login throttling. Turning it on needs a valid code first; turning it off needs the master password and a code.
- **Recovery codes:** 8 one-time codes, shown once and stored only as HMAC hashes.
- **Audit log:** signup, logins (success and failure) and item changes, visible to the account owner. Never stores secrets.
- **Short-lived tokens:** JWT valid for 30 minutes (configurable). The token and encryption key live in memory only; a page refresh locks the vault.
- **CORS** limited to configured origins. **Containers** run as non-root users.
- **CI** runs backend tests, frontend tests and a production build on every push.

## Known limitations
- IP is taken from the direct connection. Behind a reverse proxy, `X-Forwarded-For` must be handled for throttling and audit IPs to be accurate.
- Throttling is per IP, so users behind one shared IP share the limit.
- No HTTPS in the provided Docker setup. Put a TLS-terminating proxy (Caddy, Nginx) in front for any real deployment.
- No refresh tokens or WebAuthn/passkeys yet.
- Rotating `SECRET_KEY` makes stored 2FA secrets unreadable, so affected users must log in with a recovery code and set 2FA up again. Keep `SECRET_KEY` stable.
- Password history and encrypted backups both contain old passwords. After a breach, clear the item's history and make a fresh backup.
- The breach check contacts a third party. It learns your IP and when you checked, and the responses are not padded, so response sizes could hint at which prefixes were requested.
- Clipboard clearing overwrites the clipboard with an empty value, even if you copied something else in between, and browsers may block it while the tab is unfocused.
- Import is not transactional: a network failure can leave a partial import. Importing the same file again is safe because exact duplicates are skipped.
- Migrations run automatically on startup, which is fine for one instance. With several instances, run `alembic upgrade head` once as a deploy step instead.
- The default `SECRET_KEY` is for local development only. Docker Compose refuses to start without one.
