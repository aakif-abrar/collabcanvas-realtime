# Architecture

## Purpose

CollabCanvas Realtime is a collaborative Kanban workspace where board changes made by one
person appear in every other open session immediately.

## Main components

- **apps/client** — React + Vite SPA (TypeScript, Tailwind, TanStack Query, `@dnd-kit`).
- **apps/server** — Node.js + Express REST API and Socket.IO gateway.
- **PostgreSQL** — System of record, accessed through Prisma.

## Request flow

```mermaid
flowchart LR
  Browser -->|REST, cookie auth| API[Express]
  Browser <-->|Socket.IO| Gateway[Socket.IO]
  API --> DB[(PostgreSQL via Prisma)]
  Gateway --> DB
  API -->|emit confirmed event| Gateway
  Gateway -->|broadcast to board room| Browser
```

Mutations always go over REST. The server persists the change, then emits the confirmed
event into the `board:{boardId}` Socket.IO room. Clients never write directly over the
socket, which keeps a single authorization and validation path.

## Database boundaries

Prisma owns the schema (`apps/server/prisma/schema.prisma`). Cursor positions are held in
process memory only and are never written to PostgreSQL.

## Authentication flow

1. `POST /api/auth/login` verifies the Argon2 password hash and issues a JWT.
2. The JWT is set as an HTTP-only, `SameSite=Lax` cookie.
3. Socket.IO connections read the same cookie during the handshake middleware and reject
   unauthenticated sockets before any room can be joined.

## Authorization approach

`requireWorkspaceRole(minRole)` loads the caller's `WorkspaceMember` row and compares role
rank (`GUEST < MEMBER < ADMIN < OWNER`). Board and card routes resolve the owning workspace
from the resource itself and verify membership — the client's claimed workspace or board ID
is never trusted. Socket room joins re-run the same membership check.

## Conflict handling

Every `Card` carries a `version` integer. `PATCH /api/boards/cards/:cardId` and
`POST /api/boards/cards/:cardId/move` require the client to send the version it last saw;
a mismatch returns `409` and the client rolls back its optimistic update.

## Error handling

- Validation failures return `422` with Zod issue details.
- Unauthenticated requests return `401`; insufficient role returns `403`.
- Cross-tenant access returns `404` rather than `403`, so resource existence is not leaked.

## Testing strategy

Server route tests (Vitest + Supertest) against a real PostgreSQL database, plus a
Socket.IO integration test. Client component tests with Vitest.

## Deployment approach

`docker-compose.yml` runs PostgreSQL, the server (migrations + seed on start), and the
client behind nginx.

## Trade-offs

- Cursor broadcast is throttled to ~20/second per socket and is deliberately not persisted.
- Presence is in-process, so a multi-instance deployment would need a Redis Socket.IO
  adapter to share room state.
- Optimistic updates reconcile by invalidating the board query rather than by patching the
  cache surgically — simpler, at the cost of one extra fetch per confirmed event.
