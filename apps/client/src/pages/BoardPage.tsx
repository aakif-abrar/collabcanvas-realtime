import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Board } from "@/components/board/Board";
import { Avatar, Button, ConnectionIndicator, Input, Skeleton } from "@/components/ui";
import { useAddComment, useBoard, useCreateCard, useCreateColumn, useMoveCard } from "@/hooks/useApi";
import { useBoardSocket } from "@/hooks/useBoardSocket";
import type { Card } from "@/types";

export function BoardPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const { data: board, isLoading } = useBoard(boardId);
  const { presence, connection } = useBoardSocket(boardId);
  const moveCard = useMoveCard(boardId!);
  const createCard = useCreateCard(boardId!);
  const createColumn = useCreateColumn(boardId!);
  const addComment = useAddComment(boardId!);

  const [openCard, setOpenCard] = useState<Card | null>(null);
  const [search, setSearch] = useState("");
  const [newCardTitle, setNewCardTitle] = useState("");
  const [newColumnTitle, setNewColumnTitle] = useState("");
  const [comment, setComment] = useState("");

  if (isLoading || !board) {
    return (
      <main className="p-6">
        <Skeleton className="h-64 w-full" />
      </main>
    );
  }

  const filteredBoard = search
    ? { ...board, columns: board.columns.map((c) => ({ ...c, cards: c.cards.filter((card) => card.title.toLowerCase().includes(search.toLowerCase())) })) }
    : board;

  return (
    <main className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <Link to={`/workspaces/${board.workspaceId}`} className="text-sm text-indigo-500">
            ← Workspace
          </Link>
          <h1 className="text-lg font-semibold">{board.name}</h1>
          <ConnectionIndicator state={connection} />
          <div className="ml-auto flex items-center gap-3">
            <div className="flex -space-x-2">
              {presence.map((entry) => (
                <Avatar key={entry.userId} name={entry.name} color={entry.avatarColor} size={28} />
              ))}
            </div>
            <input
              type="search"
              aria-label="Search cards"
              placeholder="Search cards…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
        </div>
      </header>

      <div className="flex flex-wrap items-end gap-3 px-4 py-4">
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const firstColumn = board.columns[0];
            if (!firstColumn || !newCardTitle.trim()) return;
            createCard.mutate({ columnId: firstColumn.id, title: newCardTitle }, { onSuccess: () => setNewCardTitle("") });
          }}
        >
          <Input label="New card" value={newCardTitle} onChange={(e) => setNewCardTitle(e.target.value)} className="w-56" />
          <Button type="submit" disabled={createCard.isPending}>
            Add card
          </Button>
        </form>
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!newColumnTitle.trim()) return;
            createColumn.mutate({ title: newColumnTitle }, { onSuccess: () => setNewColumnTitle("") });
          }}
        >
          <Input label="New column" value={newColumnTitle} onChange={(e) => setNewColumnTitle(e.target.value)} className="w-56" />
          <Button type="submit" variant="secondary" disabled={createColumn.isPending}>
            Add column
          </Button>
        </form>
      </div>

      <div className="flex-1 px-4 pb-8">
        <Board board={filteredBoard} onOpenCard={setOpenCard} onMoveCard={(input) => moveCard.mutate(input)} />
      </div>

      {openCard ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={openCard.title}>
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-lg font-semibold">{openCard.title}</h2>
              <Button variant="ghost" onClick={() => setOpenCard(null)} aria-label="Close card details">
                ✕
              </Button>
            </div>
            {openCard.description ? <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{openCard.description}</p> : null}

            <h3 className="mt-6 text-sm font-semibold">Comments</h3>
            <ul className="mt-2 flex flex-col gap-2">
              {(openCard.comments ?? []).map((c) => (
                <li key={c.id} className="rounded-lg bg-slate-100 p-2 text-sm dark:bg-slate-800">
                  {c.content}
                </li>
              ))}
            </ul>

            <form
              className="mt-4 flex items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (!comment.trim()) return;
                addComment.mutate({ cardId: openCard.id, content: comment }, { onSuccess: () => { setComment(""); setOpenCard(null); } });
              }}
            >
              <Input label="Add a comment" value={comment} onChange={(e) => setComment(e.target.value)} className="flex-1" />
              <Button type="submit" disabled={addComment.isPending}>
                Post
              </Button>
            </form>
          </div>
        </div>
      ) : null}
    </main>
  );
}
