#!/usr/bin/env bash
# Runs every check CI runs: backend tests, frontend tests and the production build.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"

echo "== Backend tests =="
(cd "$root/backend" && python -m pytest -q)

echo "== Frontend tests =="
(cd "$root/frontend" && npm test --silent)

echo "== Frontend production build =="
(cd "$root/frontend" && npm run build)

echo "All checks passed."
