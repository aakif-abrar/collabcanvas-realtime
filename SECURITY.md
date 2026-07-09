# Security Policy

CollabCanvas Realtime is a portfolio project. It is not a certified security product, but reasonable
care has been taken with authentication, authorization, and input handling.

## Reporting a vulnerability

Please open a private report via GitHub's "Report a vulnerability" feature on this
repository, or open an issue without including exploit details. Do not test against any
deployment you do not own.

## Scope and known limitations

- Socket.IO rooms are authorized server-side against workspace membership; clients cannot join a board room by guessing its ID.
- Cursor positions are broadcast in memory only and never persisted.
- Rate limiting on authentication endpoints is in-memory and per-process, suitable for a single-instance deployment.
- Demo/seed credentials (`*.local` emails, `DemoPass123!`) are for local development only.

## Supported versions

Only the `main` branch is supported.
