<p align="center">
  <img src="docs/cover.svg" alt="CollabCanvas Realtime" width="100%" />
</p>

# CollabCanvas Realtime

Real-time collaborative project workspace with Kanban boards, live presence, comments, activity history, and optimistic updates.

## Project status

Portfolio project. Core real-time collaboration, boards, cards, comments, presence, and
role-based access are implemented. Automated test coverage is in progress — see
[Test commands](#test-commands).

## Feature highlights

- Real-time board synchronization: card create/update/move/archive broadcast to every
  session viewing the board.
- Live presence with initials-based, deterministic avatar colors.
- Optimistic drag-and-drop that rolls back when the server rejects a move.
- Conflict-aware editing via a per-card `version` integer (stale writes get a `409`).
- Automatic reconnection with a visible connection-state indicator.
- Workspace roles: Owner, Admin, Member, Guest — enforced server-side.
- Activity timeline and workspace analytics.
- Mobile column selector instead of an unusable shrunken board.

## Screenshots / product preview

Run the app locally (below) to see the board, presence avatars, and live sync. The
marketing page at `/` describes the feature set.

## Technology stack

**Frontend**: React, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query,
Zustand, Socket.IO client, `@dnd-kit`, Zod.

**Backend**: Node.js, TypeScript, Express, Socket.IO, Prisma, PostgreSQL, Argon2, JWT in
HTTP-only cookies, Zod validation, Pino logging, rate limiting.

**Infrastructure**: Docker Compose, GitHub Actions CI.

## Architecture

See [docs/architecture.md](docs/architecture.md).

## Repository structure

```
collabcanvas-realtime/
├── apps/client/     React + Vite SPA
├── apps/server/     Express + Socket.IO API, Prisma schema and seed
├── packages/shared/ Shared types (reserved)
├── docs/
└── docker-compose.yml
```

## Local setup

### With Docker

```bash
docker compose up -d
```

- Client: http://localhost:5173
- API: http://localhost:4000/api
- Health check: http://localhost:4000/api/health

### Without Docker

```bash
# Server
cd apps/server
npm install
cp .env.example .env
npx prisma migrate dev
npx tsx prisma/seed.ts
npm run dev

# Client (separate terminal)
cd apps/client
npm install
cp .env.example .env.local
npm run dev
```

## Environment variables

See `.env.example` at the repository root and inside `apps/server` and `apps/client`.
No real secrets are committed.

## Database setup

Prisma manages the schema. Run `npx prisma migrate dev` (development) or
`npx prisma migrate deploy` (production) from `apps/server`.

## Running with Docker

```bash
docker compose up -d      # start
docker compose logs -f    # follow logs
docker compose down       # stop
docker compose down -v    # stop and delete the Postgres volume
```

## Demo accounts

| Role   | Email                     | Password     |
| ------ | ------------------------- | ------------ |
| Owner  | aakif@collabcanvas.local  | DemoPass123! |
| Member | sara@collabcanvas.local   | DemoPass123! |
| Guest  | guest@collabcanvas.local  | DemoPass123! |

For local development only. See [docs/demo-guide.md](docs/demo-guide.md).

## Test commands

```bash
cd apps/server && npm test     # Vitest + Supertest against a real PostgreSQL
cd apps/client && npm run build # type-checked production build
```

## API documentation

REST routes are mounted under `/api` (`/api/auth`, `/api/workspaces`, `/api/boards`).
Socket.IO events are listed in [docs/architecture.md](docs/architecture.md).

Health check: `GET /api/health`.

## Security notes

See [SECURITY.md](SECURITY.md).

## Future improvements

- Redis Socket.IO adapter so presence works across multiple server instances.
- Live cursor markers (the throttled `cursor:move` event already exists server-side).
- Board-level permissions in addition to workspace roles.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Author

**Aakif Abrar**

- GitHub: [@aakif-abrar](https://github.com/aakif-abrar)
- Email: aakifabrar74@gmail.com
- Software Developer at Treemate US
- BS Computer Science student at FAST NUCES

## License

[MIT](LICENSE)
