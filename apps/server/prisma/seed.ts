import { PrismaClient } from "@prisma/client";
import { deterministicAvatarColor, hashPassword } from "../src/utils/auth.js";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.workspace.findUnique({ where: { slug: "aakif-product-lab" } });
  if (existing) {
    console.log("Seed data already present. Skipping.");
    return;
  }

  const password = "DemoPass123!";
  const [owner, member, guest] = await Promise.all([
    prisma.user.create({
      data: { name: "Aakif Owner", email: "aakif@collabcanvas.local", passwordHash: await hashPassword(password), avatarColor: deterministicAvatarColor("aakif@collabcanvas.local") },
    }),
    prisma.user.create({
      data: { name: "Sara Member", email: "sara@collabcanvas.local", passwordHash: await hashPassword(password), avatarColor: deterministicAvatarColor("sara@collabcanvas.local") },
    }),
    prisma.user.create({
      data: { name: "Guest User", email: "guest@collabcanvas.local", passwordHash: await hashPassword(password), avatarColor: deterministicAvatarColor("guest@collabcanvas.local") },
    }),
  ]);

  const workspace = await prisma.workspace.create({
    data: {
      name: "Aakif Product Lab",
      slug: "aakif-product-lab",
      createdById: owner.id,
      members: {
        create: [
          { userId: owner.id, role: "OWNER" },
          { userId: member.id, role: "MEMBER" },
          { userId: guest.id, role: "GUEST" },
        ],
      },
    },
  });

  const label = await prisma.label.create({ data: { workspaceId: workspace.id, name: "Design", color: "#818cf8" } });

  const board = await prisma.board.create({
    data: {
      workspaceId: workspace.id,
      name: "Portfolio Launch",
      columns: {
        create: [
          { title: "Backlog", position: 0 },
          { title: "Planned", position: 1 },
          { title: "In Progress", position: 2 },
          { title: "Review", position: 3 },
          { title: "Completed", position: 4 },
        ],
      },
    },
    include: { columns: true },
  });

  const cardTitles = [
    "Design landing hero", "Write API docs", "Set up CI pipeline", "Draft pricing page",
    "Fix mobile nav bug", "Add dark mode", "Onboarding email flow", "Audit accessibility",
    "Performance pass on dashboard", "Ship changelog page", "Configure error tracking",
    "Write demo script", "Record product walkthrough", "Prepare launch checklist", "Retro on beta feedback",
  ];

  for (const [index, title] of cardTitles.entries()) {
    const column = board.columns[index % board.columns.length];
    const card = await prisma.card.create({
      data: {
        columnId: column.id,
        title,
        description: `Details for "${title}".`,
        priority: ["LOW", "MEDIUM", "HIGH", "URGENT"][index % 4] as never,
        position: Math.floor(index / board.columns.length),
        createdById: owner.id,
        assignedToId: index % 3 === 0 ? member.id : undefined,
        labels: index % 4 === 0 ? { create: { labelId: label.id } } : undefined,
        checklistItems: { create: [{ content: "Review with team", position: 0 }] },
      },
    });
    if (index % 5 === 0) {
      await prisma.comment.create({ data: { cardId: card.id, authorId: member.id, content: "Looks good, one small note." } });
    }
    await prisma.activity.create({
      data: { workspaceId: workspace.id, boardId: board.id, cardId: card.id, actorId: owner.id, action: "card.created" },
    });
  }

  console.log("Seed complete.");
  console.log("Owner login:  aakif@collabcanvas.local / DemoPass123!");
  console.log("Member login: sara@collabcanvas.local / DemoPass123!");
  console.log("Guest login:  guest@collabcanvas.local / DemoPass123!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
