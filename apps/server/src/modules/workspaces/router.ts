import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { requireAuth, requireWorkspaceRole } from "../../middleware/auth.js";
import { deterministicAvatarColor, hashPassword } from "../../utils/auth.js";

export const workspaceRouter = Router();
workspaceRouter.use(requireAuth);

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || `workspace-${Date.now()}`
  );
}

workspaceRouter.get("/", async (req, res) => {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: req.userId! },
    include: { workspace: true },
  });
  res.json(memberships.map((m) => ({ ...m.workspace, role: m.role })));
});

const createWorkspaceSchema = z.object({ name: z.string().min(1).max(160), description: z.string().max(2000).optional() });

workspaceRouter.post("/", async (req, res) => {
  const parsed = createWorkspaceSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ detail: "Invalid input" });

  let slug = slugify(parsed.data.name);
  let suffix = 1;
  while (await prisma.workspace.findUnique({ where: { slug } })) {
    suffix += 1;
    slug = `${slugify(parsed.data.name)}-${suffix}`;
  }

  const workspace = await prisma.workspace.create({
    data: {
      name: parsed.data.name.trim(),
      slug,
      description: parsed.data.description,
      createdById: req.userId!,
      members: { create: { userId: req.userId!, role: "OWNER" } },
    },
  });
  res.status(201).json(workspace);
});

workspaceRouter.get("/:workspaceId", requireWorkspaceRole("GUEST"), async (req, res) => {
  const workspace = await prisma.workspace.findUnique({ where: { id: req.params.workspaceId } });
  if (!workspace) return res.status(404).json({ detail: "Workspace not found" });
  res.json(workspace);
});

workspaceRouter.get("/:workspaceId/members", requireWorkspaceRole("GUEST"), async (req, res) => {
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId: req.params.workspaceId },
    include: { user: true },
  });
  res.json(
    members.map((m) => ({
      id: m.id,
      userId: m.userId,
      name: m.user.name,
      email: m.user.email,
      avatarColor: m.user.avatarColor,
      role: m.role,
    })),
  );
});

const addMemberSchema = z.object({
  name: z.string().min(1),
  email: z.string().min(3),
  password: z.string().min(8),
  role: z.enum(["ADMIN", "MEMBER", "GUEST"]),
});

workspaceRouter.post("/:workspaceId/invitations", requireWorkspaceRole("ADMIN"), async (req, res) => {
  const parsed = addMemberSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ detail: "Invalid input" });
  const email = parsed.data.email.toLowerCase().trim();

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email,
        passwordHash: await hashPassword(parsed.data.password),
        avatarColor: deterministicAvatarColor(email),
      },
    });
  }

  const existing = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId: req.params.workspaceId, userId: user.id } },
  });
  if (existing) return res.status(409).json({ detail: "User is already a member" });

  const member = await prisma.workspaceMember.create({
    data: { workspaceId: req.params.workspaceId, userId: user.id, role: parsed.data.role },
  });
  res.status(201).json({ id: member.id, userId: user.id, name: user.name, email: user.email, role: member.role });
});

workspaceRouter.patch("/:workspaceId/members/:memberId", requireWorkspaceRole("ADMIN"), async (req, res) => {
  const role = z.enum(["OWNER", "ADMIN", "MEMBER", "GUEST"]).safeParse(req.body.role);
  if (!role.success) return res.status(422).json({ detail: "Invalid role" });
  const member = await prisma.workspaceMember.update({
    where: { id: req.params.memberId },
    data: { role: role.data },
  });
  res.json(member);
});

workspaceRouter.delete("/:workspaceId/members/:memberId", requireWorkspaceRole("ADMIN"), async (req, res) => {
  await prisma.workspaceMember.delete({ where: { id: req.params.memberId } });
  res.status(204).end();
});

workspaceRouter.get("/:workspaceId/boards", requireWorkspaceRole("GUEST"), async (req, res) => {
  const boards = await prisma.board.findMany({
    where: { workspaceId: req.params.workspaceId, isArchived: false },
    orderBy: { createdAt: "asc" },
  });
  res.json(boards);
});

const createBoardSchema = z.object({ name: z.string().min(1).max(160), description: z.string().max(2000).optional() });

workspaceRouter.post("/:workspaceId/boards", requireWorkspaceRole("MEMBER"), async (req, res) => {
  const parsed = createBoardSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ detail: "Invalid input" });
  const board = await prisma.board.create({
    data: {
      workspaceId: req.params.workspaceId,
      name: parsed.data.name.trim(),
      description: parsed.data.description,
      columns: {
        create: [
          { title: "Backlog", position: 0 },
          { title: "In Progress", position: 1 },
          { title: "Done", position: 2 },
        ],
      },
    },
  });
  res.status(201).json(board);
});

workspaceRouter.get("/:workspaceId/activity", requireWorkspaceRole("GUEST"), async (req, res) => {
  const activities = await prisma.activity.findMany({
    where: { workspaceId: req.params.workspaceId },
    include: { actor: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  res.json(activities);
});

workspaceRouter.get("/:workspaceId/analytics", requireWorkspaceRole("GUEST"), async (req, res) => {
  const workspaceId = req.params.workspaceId;
  const [cardsByPriority, totalCards, totalBoards] = await Promise.all([
    prisma.card.groupBy({
      by: ["priority"],
      where: { column: { board: { workspaceId } }, archivedAt: null },
      _count: true,
    }),
    prisma.card.count({ where: { column: { board: { workspaceId } }, archivedAt: null } }),
    prisma.board.count({ where: { workspaceId, isArchived: false } }),
  ]);
  res.json({ cardsByPriority, totalCards, totalBoards });
});
