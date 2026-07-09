# Demo guide

## Prerequisites

Docker and Docker Compose, or Node 22 + a local PostgreSQL.

## Setup

```bash
docker compose up -d
```

The server container runs `prisma migrate deploy` and the seed script on startup.

## Seed command (non-Docker)

```bash
cd apps/server
npx prisma migrate deploy
npx tsx prisma/seed.ts
```

## Demo credentials

| Role   | Email                       | Password     |
| ------ | --------------------------- | ------------ |
| Owner  | aakif@collabcanvas.local    | DemoPass123! |
| Member | sara@collabcanvas.local     | DemoPass123! |
| Guest  | guest@collabcanvas.local    | DemoPass123! |

For local development only.

## Recommended demonstration flow

1. Visit `http://localhost:5173` and log in as the owner.
2. Open the **Aakif Product Lab** workspace, then the **Portfolio Launch** board.
3. Open the same board in a second browser (or a private window) logged in as `sara`.
4. Drag a card to another column in one window — it moves in the other window immediately.
5. Note the presence avatars in the header and the "Live" connection indicator.
6. Open a card, post a comment, and watch it appear in the other session.
7. Stop the server container: the indicator flips to "Offline", and it reconnects
   automatically when the container comes back.

## Main features to show

- Real-time board synchronization over Socket.IO.
- Optimistic drag-and-drop with rollback on server rejection.
- Card `version` conflict detection (a `409` when two sessions edit the same card).
- Live presence and connection state.
- Mobile column selector instead of a shrunken board.

## Troubleshooting

- **Port already in use**: another process is using 5173/4000/5432. Stop it or change the
  port mappings in `docker-compose.yml`.
- **Socket won't connect**: confirm `CLIENT_ORIGIN` on the server matches the URL you are
  browsing from — the CORS credentials check depends on an exact match.

## Resetting local demo data

```bash
docker compose down -v
docker compose up -d
```
