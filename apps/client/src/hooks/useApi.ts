import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Activity, Board, Card, Member, User, Workspace } from "@/types";

export function useCurrentUser() {
  return useQuery<User>({ queryKey: ["me"], queryFn: () => api.get<User>("/auth/me"), retry: false });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string }) => api.post<User>("/auth/login", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });
}

export function useRegister() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; email: string; password: string }) => api.post<User>("/auth/register", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: () => api.post("/auth/logout"), onSuccess: () => qc.clear() });
}

export function useWorkspaces() {
  return useQuery<Workspace[]>({ queryKey: ["workspaces"], queryFn: () => api.get<Workspace[]>("/workspaces") });
}

export function useCreateWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string }) => api.post<Workspace>("/workspaces", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workspaces"] }),
  });
}

export function useBoards(workspaceId: string | undefined) {
  return useQuery<Board[]>({
    queryKey: ["boards", workspaceId],
    queryFn: () => api.get<Board[]>(`/workspaces/${workspaceId}/boards`),
    enabled: Boolean(workspaceId),
  });
}

export function useCreateBoard(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string }) => api.post<Board>(`/workspaces/${workspaceId}/boards`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["boards", workspaceId] }),
  });
}

export function useBoard(boardId: string | undefined) {
  return useQuery<Board>({
    queryKey: ["board", boardId],
    queryFn: () => api.get<Board>(`/boards/${boardId}`),
    enabled: Boolean(boardId),
  });
}

export function useMembers(workspaceId: string | undefined) {
  return useQuery<Member[]>({
    queryKey: ["members", workspaceId],
    queryFn: () => api.get<Member[]>(`/workspaces/${workspaceId}/members`),
    enabled: Boolean(workspaceId),
  });
}

export function useActivity(workspaceId: string | undefined) {
  return useQuery<Activity[]>({
    queryKey: ["activity", workspaceId],
    queryFn: () => api.get<Activity[]>(`/workspaces/${workspaceId}/activity`),
    enabled: Boolean(workspaceId),
  });
}

export function useAnalytics(workspaceId: string | undefined) {
  return useQuery<{ cardsByPriority: { priority: string; _count: number }[]; totalCards: number; totalBoards: number }>({
    queryKey: ["analytics", workspaceId],
    queryFn: () => api.get(`/workspaces/${workspaceId}/analytics`),
    enabled: Boolean(workspaceId),
  });
}

export function useCreateCard(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ columnId, title }: { columnId: string; title: string }) =>
      api.post<Card>(`/boards/columns/${columnId}/cards`, { title }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}

export function useCreateColumn(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { title: string }) => api.post(`/boards/${boardId}/columns`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}

/**
 * Optimistically moves a card, rolling back the cached board if the server
 * rejects the move (e.g. a 409 stale-version conflict from a concurrent edit).
 */
export function useMoveCard(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cardId, columnId, position, version }: { cardId: string; columnId: string; position: number; version: number }) =>
      api.post<Card>(`/boards/cards/${cardId}/move`, { columnId, position, version }),
    onMutate: async ({ cardId, columnId }) => {
      await qc.cancelQueries({ queryKey: ["board", boardId] });
      const previous = qc.getQueryData<Board>(["board", boardId]);
      if (previous) {
        const next: Board = {
          ...previous,
          columns: previous.columns.map((column) => ({
            ...column,
            cards: column.cards.filter((card) => card.id !== cardId),
          })),
        };
        const moved = previous.columns.flatMap((c) => c.cards).find((c) => c.id === cardId);
        if (moved) {
          const target = next.columns.find((c) => c.id === columnId);
          target?.cards.push({ ...moved, columnId });
        }
        qc.setQueryData(["board", boardId], next);
      }
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) qc.setQueryData(["board", boardId], context.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}

export function useAddComment(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cardId, content }: { cardId: string; content: string }) =>
      api.post(`/boards/cards/${cardId}/comments`, { content }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["board", boardId] }),
  });
}
