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

## Status
- [x] Backend skeleton
- [ ] Auth
- [ ] Encrypted vault CRUD
- [ ] Password generator
- [ ] Security score and audit logs
- [ ] Frontend
