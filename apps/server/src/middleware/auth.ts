import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { verifyToken } from "../utils/auth.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.[env.cookieName];
  const userId = token ? verifyToken(token) : null;
  if (!userId) {
    return res.status(401).json({ detail: "Not authenticated" });
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return res.status(401).json({ detail: "Not authenticated" });
  }
  req.userId = userId;
  next();
}

const ROLE_RANK: Record<string, number> = { GUEST: 0, MEMBER: 1, ADMIN: 2, OWNER: 3 };

export function requireWorkspaceRole(minRole: keyof typeof ROLE_RANK) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const workspaceId = req.params.workspaceId ?? req.body.workspaceId;
    if (!workspaceId) {
      return res.status(400).json({ detail: "workspaceId is required" });
    }
    const membership = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: req.userId! } },
    });
    if (!membership) {
      return res.status(404).json({ detail: "Workspace not found" });
    }
    if (ROLE_RANK[membership.role] < ROLE_RANK[minRole]) {
      return res.status(403).json({ detail: "You do not have permission to perform this action" });
    }
    req.membershipRole = membership.role;
    next();
  };
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      membershipRole?: string;
    }
  }
}
