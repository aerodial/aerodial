# Security Policy

## Supported Versions

Security fixes are handled on the `main` branch unless a release branch is
explicitly documented.

## Reporting a Vulnerability

Please do not open a public issue for security reports.

Report suspected vulnerabilities through GitHub private vulnerability reporting
if it is enabled for this repository. If that is unavailable, contact the
maintainers privately and include:

- Affected version or commit SHA
- Steps to reproduce
- Impact and likely attack path
- Any logs, packet captures, or proof-of-concept details that are safe to share

We will acknowledge valid reports as quickly as possible and coordinate a fix
before public disclosure.

## Deployment Security Notes

AeroDial is a WebRTC softphone and can expose SIP credentials to any user who
can load the frontend. Do not deploy it on a public network without an
authentication layer, restricted network access, or short-lived credentials.

Before publishing or deploying your fork:

- Run a full-history secret scan.
- Rotate any credentials that were ever committed or shared in issue logs.
- Replace generated self-signed certificates with deployment-specific
  certificates.
- Use strong values for `SIP_PASSWORD` and `HOMER_DB_PASSWORD`.
- Review `frontend/public/env-config.template.js` for customer-specific
  domains, phone numbers, hostnames, and headers.
