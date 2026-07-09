import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { emitToBoard } from "../../sockets/io.js";

export const boardsRouter = Router();
boardsRouter.use(requireAuth);

async function assertBoardAccess(boardId: string, userId: string) {
  const board = await prisma.board.findUnique({ where: { id: boardId } });
  if (!board) return null;
  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId: board.workspaceId, userId } },
  });
  return membership ? board : null;
}

boardsRouter.get("/:boardId", async (req, res) => {
  const board = await assertBoardAccess(req.params.boardId, req.userId!);
  if (!board) return res.status(404).json({ detail: "Board not found" });
  const columns = await prisma.boardColumn.findMany({
    where: { boardId: board.id },
    orderBy: { position: "asc" },
    include: {
      cards: {
        where: { archivedAt: null },
        orderBy: { position: "asc" },
        include: { assignedTo: true, labels: { include: { label: true } }, checklistItems: true, comments: true },
      },
    },
  });
  res.json({ ...board, columns });
});

const updateBoardSchema = z.object({ name: z.string().min(1).max(160).optional(), description: z.string().max(2000).optional() });

boardsRouter.patch("/:boardId", async (req, res) => {
  const board = await assertBoardAccess(req.params.boardId, req.userId!);
  if (!board) return res.status(404).json({ detail: "Board not found" });
  const parsed = updateBoardSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ detail: "Invalid input" });
  const updated = await prisma.board.update({ where: { id: board.id }, data: parsed.data });
  res.json(updated);
});

boardsRouter.delete("/:boardId", async (req, res) => {
  const board = await assertBoardAccess(req.params.boardId, req.userId!);
  if (!board) return res.status(404).json({ detail: "Board not found" });
  await prisma.board.delete({ where: { id: board.id } });
  res.status(204).end();
});

const createColumnSchema = z.object({ title: z.string().min(1).max(160) });

boardsRouter.post("/:boardId/columns", async (req, res) => {
  const board = await assertBoardAccess(req.params.boardId, req.userId!);
  if (!board) return res.status(404).json({ detail: "Board not found" });
  const parsed = createColumnSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ detail: "Invalid input" });
  const count = await prisma.boardColumn.count({ where: { boardId: board.id } });
  const column = await prisma.boardColumn.create({
    data: { boardId: board.id, title: parsed.data.title.trim(), position: count },
  });
  emitToBoard(board.id, "column:created", column);
  res.status(201).json(column);
});

const createCardSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(10000).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  dueDate: z.string().datetime().optional(),
});

boardsRouter.post("/columns/:columnId/cards", async (req, res) => {
  const column = await prisma.boardColumn.findUnique({ where: { id: req.params.columnId }, include: { board: true } });
  if (!column) return res.status(404).json({ detail: "Column not found" });
  const board = await assertBoardAccess(column.boardId, req.userId!);
  if (!board) return res.status(404).json({ detail: "Board not found" });

  const parsed = createCardSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ detail: "Invalid input" });

  const count = await prisma.card.count({ where: { columnId: column.id } });
  const card = await prisma.card.create({
    data: {
      columnId: column.id,
      title: parsed.data.title.trim(),
      description: parsed.data.description,
      priority: parsed.data.priority ?? "MEDIUM",
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : undefined,
      position: count,
      createdById: req.userId!,
    },
  });
  await prisma.activity.create({
    data: { workspaceId: board.workspaceId, boardId: board.id, cardId: card.id, actorId: req.userId!, action: "card.created" },
  });
  emitToBoard(board.id, "card:created", { operationId: req.body.operationId, card });
  res.status(201).json(card);
});

const updateCardSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(10000).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  assignedToId: z.string().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  version: z.number().int(),
});

boardsRouter.patch("/cards/:cardId", async (req, res) => {
  const card = await prisma.card.findUnique({ where: { id: req.params.cardId }, include: { column: true } });
  if (!card) return res.status(404).json({ detail: "Card not found" });
  const board = await assertBoardAccess(card.column.boardId, req.userId!);
  if (!board) return res.status(404).json({ detail: "Card not found" });

  const parsed = updateCardSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ detail: "Invalid input" });
  if (parsed.data.version !== card.version) {
    return res.status(409).json({ detail: "This card was changed by someone else. Refresh and try again." });
  }

  const { version: _version, dueDate, ...rest } = parsed.data;
  const updated = await prisma.card.update({
    where: { id: card.id },
    data: { ...rest, dueDate: dueDate === null ? null : dueDate ? new Date(dueDate) : undefined, version: { increment: 1 } },
  });
  emitToBoard(board.id, "card:updated", { operationId: req.body.operationId, card: updated });
  res.json(updated);
});

const moveCardSchema = z.object({ columnId: z.string(), position: z.number().int().min(0), version: z.number().int() });

boardsRouter.post("/cards/:cardId/move", async (req, res) => {
  const card = await prisma.card.findUnique({ where: { id: req.params.cardId }, include: { column: true } });
  if (!card) return res.status(404).json({ detail: "Card not found" });
  const board = await assertBoardAccess(card.column.boardId, req.userId!);
  if (!board) return res.status(404).json({ detail: "Card not found" });

  const parsed = moveCardSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ detail: "Invalid input" });
  if (parsed.data.version !== card.version) {
    return res.status(409).json({ detail: "This card was changed by someone else. Refresh and try again." });
  }

  const updated = await prisma.card.update({
    where: { id: card.id },
    data: { columnId: parsed.data.columnId, position: parsed.data.position, version: { increment: 1 } },
  });
  emitToBoard(board.id, "card:moved", { operationId: req.body.operationId, card: updated });
  res.json(updated);
});

boardsRouter.delete("/cards/:cardId", async (req, res) => {
  const card = await prisma.card.findUnique({ where: { id: req.params.cardId }, include: { column: true } });
  if (!card) return res.status(404).json({ detail: "Card not found" });
  const board = await assertBoardAccess(card.column.boardId, req.userId!);
  if (!board) return res.status(404).json({ detail: "Card not found" });

  const archived = await prisma.card.update({ where: { id: card.id }, data: { archivedAt: new Date() } });
  emitToBoard(board.id, "card:archived", { cardId: archived.id });
  res.status(204).end();
});

const createCommentSchema = z.object({ content: z.string().min(1).max(5000) });

boardsRouter.post("/cards/:cardId/comments", async (req, res) => {
  const card = await prisma.card.findUnique({ where: { id: req.params.cardId }, include: { column: true } });
  if (!card) return res.status(404).json({ detail: "Card not found" });
  const board = await assertBoardAccess(card.column.boardId, req.userId!);
  if (!board) return res.status(404).json({ detail: "Card not found" });

  const parsed = createCommentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ detail: "Invalid input" });

  const comment = await prisma.comment.create({
    data: { cardId: card.id, authorId: req.userId!, content: parsed.data.content.trim() },
    include: { author: true },
  });
  emitToBoard(board.id, "comment:created", comment);
  res.status(201).json(comment);
});
