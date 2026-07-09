import { Router } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { deterministicAvatarColor, hashPassword, signToken, verifyPassword } from "../../utils/auth.js";

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().min(3).max(255),
  password: z.string().min(8).max(128),
});

function setSessionCookie(res: import("express").Response, userId: string) {
  res.cookie(env.cookieName, signToken(userId), {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

authRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ detail: "Invalid input", errors: parsed.error.issues });
  }
  const email = parsed.data.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ detail: "Email is already registered" });
  }
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name.trim(),
      email,
      passwordHash: await hashPassword(parsed.data.password),
      avatarColor: deterministicAvatarColor(email),
    },
  });
  setSessionCookie(res, user.id);
  res.status(201).json({ id: user.id, name: user.name, email: user.email });
});

const loginSchema = z.object({ email: z.string().min(1), password: z.string().min(1) });

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ detail: "Invalid input" });
  }
  const email = parsed.data.email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ detail: "Invalid email or password" });
  }
  setSessionCookie(res, user.id);
  res.json({ id: user.id, name: user.name, email: user.email });
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(env.cookieName, { path: "/" });
  res.status(204).end();
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId! } });
  if (!user) return res.status(401).json({ detail: "Not authenticated" });
  res.json({ id: user.id, name: user.name, email: user.email, avatarColor: user.avatarColor });
});
