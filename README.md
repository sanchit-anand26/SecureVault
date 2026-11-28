# SecureVault

Zero-knowledge password and secrets manager.

- Client-side encryption (server stores only ciphertext)
- Master password never leaves the browser
- Password generator, security score, audit logs

**Stack:** Next.js, FastAPI, SQLAlchemy (SQLite for dev, PostgreSQL optional)

## Run backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
pytest
```

## Run frontend (Node 20+)
```bash
cd frontend
cp .env.local.example .env.local
npm install
npm test
npm run dev
```

Crypto design and threat model: [docs/crypto.md](docs/crypto.md)

## Status
- [x] Backend skeleton
- [x] Auth (zero-knowledge signup/login, JWT)
- [x] Encrypted vault CRUD (server stores only ciphertext)
- [ ] Password generator (client-side, Web Crypto)
- [x] Audit logs (login, signup, vault changes)
- [ ] Security score (computed client-side)
- [x] Client-side crypto and password generator (`frontend/src/lib`)
- [x] Frontend UI: signup, login, vault list/add/delete
- [ ] Edit items, security score dashboard, audit log page
