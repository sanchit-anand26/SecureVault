# Security notes

See [crypto.md](crypto.md) for the encryption design. This page covers the rest of the stack.

## Implemented
- **Zero-knowledge storage:** the server stores only ciphertext, IVs and an Argon2 hash of a derived auth key.
- **Account enumeration resistance:** `/auth/salt` returns a deterministic fake salt for unknown emails; login verifies a dummy hash so timing looks similar.
- **Login throttling:** after 10 failed logins from one IP in 15 minutes, `/auth/login` returns `429`. Counted from the audit log, so unknown emails are throttled too.
- **Per-user isolation:** items are always queried by `user_id`; other users' items return `404`.
- **Audit log:** signup, logins (success and failure) and item changes, visible to the account owner. Never stores secrets.
- **Short-lived tokens:** JWT valid for 30 minutes (configurable). The token and encryption key live in memory only; a page refresh locks the vault.
- **CORS** limited to configured origins. **Containers** run as non-root users.
- **CI** runs backend tests, frontend tests and a production build on every push.

## Known limitations
- IP is taken from the direct connection. Behind a reverse proxy, `X-Forwarded-For` must be handled for throttling and audit IPs to be accurate.
- Throttling is per IP, so users behind one shared IP share the limit.
- No HTTPS in the provided Docker setup. Put a TLS-terminating proxy (Caddy, Nginx) in front for any real deployment.
- No refresh tokens, 2FA, or master password change yet.
- Tables are created at startup (`create_all`); there are no database migrations yet.
- The default `SECRET_KEY` is for local development only. Docker Compose refuses to start without one.
