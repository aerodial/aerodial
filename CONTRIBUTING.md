# Contributing

Thanks for taking the time to improve AeroDial.

## Development

Prerequisites:

- Docker with Compose v2.4 or newer
- OpenSSL
- Bash
- Node.js and npm for frontend-only development

Recommended local workflow:

```bash
cp .env.example .env
./setup.sh
docker compose up
```

Frontend checks:

```bash
cd frontend
npm ci
npm run lint
npm run build
```

## Pull Requests

Before opening a PR:

- Keep changes focused on one concern.
- Do not commit `.env`, generated certificates, logs, packet captures, or
  customer-specific configuration.
- Run the frontend lint/build checks when changing frontend code.
- Update `README.md` when behavior, configuration, ports, or deployment steps
  change.
- Include security notes for changes that affect SIP credentials, TLS, media
  routing, telemetry, or exposed ports.

## Secret Scanning

Run a local scan before pushing:

```bash
gitleaks detect --source . --verbose
```

If a real secret was committed, do not just delete it from the latest commit.
Rotate the credential and clean git history before publishing the repository.
