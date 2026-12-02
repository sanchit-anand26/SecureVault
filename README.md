# SecureVault

A zero-knowledge password manager. Everything is encrypted in your browser, so the server only ever stores data it cannot read.

![CI](https://github.com/<your-username>/securevault/actions/workflows/ci.yml/badge.svg)

## Features
- Signup and login with a master password that never leaves the browser
- AES-256-GCM client-side encryption (PBKDF2 + HKDF key derivation)
- Add, edit, delete, show and copy vault items
- Secure password generator (Web Crypto, no modulo bias)
- Security score: weak, reused and old passwords (computed client-side)
- Activity log with failed-login visibility, plus login throttling
- Master password change that re-encrypts the whole vault in one atomic request
- "Sign out everywhere" session revocation (token versioning)
- Alembic database migrations, applied automatically on startup
- Two-factor authentication (TOTP) with QR setup, one-time recovery codes and replay protection
- Encrypted backup export and import (separate passphrase, duplicates skipped)
- Search by name, username, website or tag
- Tags with filter chips (stored inside the encrypted item, so the server never sees them)
- Password history per item (last 5, inside the encrypted item, can be cleared) and a warning when you reuse an old password
- Optional breached-password check via Have I Been Pwned (k-anonymity: only a 5-character hash prefix is sent)
- Auto-lock after inactivity (configurable) and clipboard auto-clear after copying a password
- Docker Compose setup and GitHub Actions CI

## Architecture
```mermaid
flowchart LR
  B["Browser: Next.js + Web Crypto"] -- "ciphertext + derived auth key" --> A["FastAPI"]
  A --> D[("PostgreSQL / SQLite")]
```
The browser derives two independent keys from your master password: an encryption key (never sent anywhere) and an auth key (sent for login, then hashed again with Argon2 on the server).

More detail: [docs/crypto.md](docs/crypto.md) (design and threat model) and [docs/security.md](docs/security.md) (hardening and limitations).

## Quick start (Docker)
```bash
cp .env.example .env
# set SECRET_KEY in .env:  python -c "import secrets; print(secrets.token_hex(32))"
docker compose up --build
```
Open http://localhost:3000. The frontend needs `frontend/package-lock.json` (created by `npm install`) to be committed.

## Run locally without Docker
Backend (Python 3.12):
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```
Frontend (Node 20+):
```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

## Tests
```bash
cd backend && pytest
cd frontend && npm test
```

## Screenshots
Add images to `docs/screenshots/` and reference them here (login, vault with security score, activity page).

## Future work
- Secure sharing (public-key crypto)
- Argon2id via WASM instead of PBKDF2
- WebAuthn / passkeys
- Browser extension for autofill
