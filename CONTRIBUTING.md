# Contributing to CollabCanvas Realtime

Thanks for your interest in improving CollabCanvas Realtime.

## Local setup

See [README.md](README.md) for full setup instructions.

## Development workflow

1. Fork and clone the repository.
2. Create a branch: `git checkout -b feat/short-description`.
3. Make your change with tests.
4. Run the validation commands below.
5. Open a pull request against `main` using the PR template.

## Validation before opening a PR

```bash
# Server
cd apps/server && npm run lint && npx tsc --noEmit && npm test

# Client
cd apps/client && npm run lint && npm run build
```

## Commit style

Use conventional prefixes where practical: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.

## Code of Conduct

This project follows the [Code of Conduct](CODE_OF_CONDUCT.md).
