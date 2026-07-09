import type { Server, Socket } from "socket.io";
import { prisma } from "../config/prisma.js";
import { verifyToken } from "../utils/auth.js";
import { env } from "../config/env.js";

interface PresenceEntry {
  userId: string;
  name: string;
  avatarColor: string;
}

const boardPresence = new Map<string, Map<string, PresenceEntry>>();

function parseCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  const match = header.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

export function registerSocketHandlers(io: Server): void {
  io.use(async (socket, next) => {
    const token = parseCookie(socket.handshake.headers.cookie, env.cookieName);
    const userId = token ? verifyToken(token) : null;
    if (!userId) return next(new Error("unauthorized"));
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return next(new Error("unauthorized"));
    socket.data.userId = user.id;
    socket.data.name = user.name;
    socket.data.avatarColor = user.avatarColor;
    next();
  });

  io.on("connection", (socket: Socket) => {
    let currentBoardId: string | null = null;

    socket.on("board:join", async (boardId: string) => {
      const board = await prisma.board.findUnique({ where: { id: boardId } });
      if (!board) return socket.emit("board:error", { detail: "Board not found" });
      const membership = await prisma.workspaceMember.findUnique({
        where: { workspaceId_userId: { workspaceId: board.workspaceId, userId: socket.data.userId } },
      });
      if (!membership) return socket.emit("board:error", { detail: "Not authorized for this board" });

      currentBoardId = boardId;
      const room = `board:${boardId}`;
      socket.join(room);

      if (!boardPresence.has(boardId)) boardPresence.set(boardId, new Map());
      const presence = boardPresence.get(boardId)!;
      presence.set(socket.id, { userId: socket.data.userId, name: socket.data.name, avatarColor: socket.data.avatarColor });

      socket.emit("presence:list", Array.from(presence.values()));
      socket.to(room).emit("presence:joined", { userId: socket.data.userId, name: socket.data.name, avatarColor: socket.data.avatarColor });
    });

    socket.on("board:leave", () => leaveBoard());

    let lastCursorEmit = 0;
    socket.on("cursor:move", (position: { x: number; y: number }) => {
      if (!currentBoardId) return;
      const now = Date.now();
      if (now - lastCursorEmit < 50) return;
      lastCursorEmit = now;
      socket.to(`board:${currentBoardId}`).emit("cursor:moved", { userId: socket.data.userId, ...position });
    });

    function leaveBoard() {
      if (!currentBoardId) return;
      const presence = boardPresence.get(currentBoardId);
      presence?.delete(socket.id);
      socket.to(`board:${currentBoardId}`).emit("presence:left", { userId: socket.data.userId });
      socket.leave(`board:${currentBoardId}`);
      currentBoardId = null;
    }

    socket.on("disconnect", () => leaveBoard());
  });
}
