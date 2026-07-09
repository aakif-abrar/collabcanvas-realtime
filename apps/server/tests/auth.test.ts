import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

const app = createApp();

beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Activity","Comment","ChecklistItem","CardLabel","Card","BoardColumn","Board","Label","WorkspaceMember","Workspace","User" RESTART IDENTITY CASCADE',
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("auth", () => {
  it("registers a user and returns their profile", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ name: "Ada", email: "ada@example.local", password: "TestPass123!" });

    expect(response.status).toBe(201);
    expect(response.body.email).toBe("ada@example.local");
    expect(response.body.passwordHash).toBeUndefined();
  });

  it("rejects a duplicate email", async () => {
    const payload = { name: "Ada", email: "ada@example.local", password: "TestPass123!" };
    await request(app).post("/api/auth/register").send(payload);
    const response = await request(app).post("/api/auth/register").send(payload);
    expect(response.status).toBe(409);
  });

  it("rejects a short password", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ name: "Ada", email: "short@example.local", password: "short" });
    expect(response.status).toBe(422);
  });

  it("rejects login with a wrong password", async () => {
    await request(app).post("/api/auth/register").send({ name: "Ada", email: "ada2@example.local", password: "TestPass123!" });
    const response = await request(app).post("/api/auth/login").send({ email: "ada2@example.local", password: "WrongPass123!" });
    expect(response.status).toBe(401);
  });

  it("requires authentication for /api/auth/me", async () => {
    const response = await request(app).get("/api/auth/me");
    expect(response.status).toBe(401);
  });
});

describe("workspace isolation", () => {
  it("does not expose another user's workspace", async () => {
    const agentA = request.agent(app);
    await agentA.post("/api/auth/register").send({ name: "A", email: "a@example.local", password: "TestPass123!" });
    const created = await agentA.post("/api/workspaces").send({ name: "Org A" });

    const agentB = request.agent(app);
    await agentB.post("/api/auth/register").send({ name: "B", email: "b@example.local", password: "TestPass123!" });

    const list = await agentB.get("/api/workspaces");
    expect(list.body).toEqual([]);

    const detail = await agentB.get(`/api/workspaces/${created.body.id}`);
    expect(detail.status).toBe(404);
  });
});
