import type { Server } from "socket.io";

let ioInstance: Server | null = null;

export function setIo(io: Server): void {
  ioInstance = io;
}

export function emitToBoard(boardId: string, event: string, payload: unknown): void {
  ioInstance?.to(`board:${boardId}`).emit(event, payload);
}
