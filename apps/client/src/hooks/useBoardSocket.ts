import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/lib/socket";
import type { PresenceEntry } from "@/types";

export type ConnectionState = "connecting" | "connected" | "disconnected";

/**
 * Joins the board-specific Socket.IO room and keeps the cached board query in
 * sync with confirmed server events. The server authorizes room access, so a
 * client that is not a workspace member receives `board:error` instead of data.
 */
export function useBoardSocket(boardId: string | undefined) {
  const queryClient = useQueryClient();
  const [presence, setPresence] = useState<PresenceEntry[]>([]);
  const [connection, setConnection] = useState<ConnectionState>("connecting");

  useEffect(() => {
    if (!boardId) return;

    const socket = getSocket();
    const invalidate = () => queryClient.invalidateQueries({ queryKey: ["board", boardId] });

    const onConnect = () => {
      setConnection("connected");
      socket.emit("board:join", boardId);
    };
    const onDisconnect = () => setConnection("disconnected");
    const onPresenceList = (entries: PresenceEntry[]) => setPresence(entries);
    const onPresenceJoined = (entry: PresenceEntry) =>
      setPresence((current) => (current.some((p) => p.userId === entry.userId) ? current : [...current, entry]));
    const onPresenceLeft = ({ userId }: { userId: string }) =>
      setPresence((current) => current.filter((p) => p.userId !== userId));

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("presence:list", onPresenceList);
    socket.on("presence:joined", onPresenceJoined);
    socket.on("presence:left", onPresenceLeft);
    socket.on("card:created", invalidate);
    socket.on("card:updated", invalidate);
    socket.on("card:moved", invalidate);
    socket.on("card:archived", invalidate);
    socket.on("comment:created", invalidate);
    socket.on("column:created", invalidate);

    if (!socket.connected) socket.connect();
    else onConnect();

    return () => {
      socket.emit("board:leave");
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("presence:list", onPresenceList);
      socket.off("presence:joined", onPresenceJoined);
      socket.off("presence:left", onPresenceLeft);
      socket.off("card:created", invalidate);
      socket.off("card:updated", invalidate);
      socket.off("card:moved", invalidate);
      socket.off("card:archived", invalidate);
      socket.off("comment:created", invalidate);
      socket.off("column:created", invalidate);
      setPresence([]);
    };
  }, [boardId, queryClient]);

  return { presence, connection };
}
