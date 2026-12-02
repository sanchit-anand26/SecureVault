# Runs every check CI runs: backend tests, frontend tests and the production build.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

function Run($title, $dir, $command) {
    Write-Host "== $title =="
    Push-Location (Join-Path $root $dir)
    try {
        Invoke-Expression $command
        if ($LASTEXITCODE -ne 0) { throw "$title failed (exit code $LASTEXITCODE)" }
    } finally {
        Pop-Location
    }
}

Run "Backend tests" "backend" "python -m pytest -q"
Run "Frontend tests" "frontend" "npm test --silent"
Run "Frontend production build" "frontend" "npm run build"

Write-Host "All checks passed."
