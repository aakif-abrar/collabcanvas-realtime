import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { authRouter } from "./modules/auth/router.js";
import { boardsRouter } from "./modules/boards/router.js";
import { workspaceRouter } from "./modules/workspaces/router.js";

const authAttempts = new Map<string, number[]>();

function authRateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip ?? "unknown";
  const now = Date.now();
  const windowStart = now - 60_000;
  const hits = (authAttempts.get(key) ?? []).filter((t) => t > windowStart);
  if (hits.length >= 10) {
    return res.status(429).json({ detail: "Too many requests. Please try again later." });
  }
  hits.push(now);
  authAttempts.set(key, hits);
  next();
}

export function createApp() {
  const app = express();
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(cookieParser());
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  app.get("/api/health", async (_req, res) => {
    let database = "ok";
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      database = "unavailable";
    }
    res.json({ status: "ok", database });
  });

  app.use("/api/auth", authRateLimit, authRouter);
  app.use("/api/workspaces", workspaceRouter);
  app.use("/api/boards", boardsRouter);

  app.use((_req, res) => {
    res.status(404).json({ detail: "Not found" });
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({ detail: "Internal server error" });
  });

  return app;
}
