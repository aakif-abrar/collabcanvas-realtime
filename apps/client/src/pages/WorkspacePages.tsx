import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Avatar, Button, EmptyState, Input, Skeleton } from "@/components/ui";
import { useActivity, useAnalytics, useBoards, useCreateBoard, useCreateWorkspace, useMembers, useWorkspaces } from "@/hooks/useApi";

export function WorkspaceListPage() {
  const { data: workspaces, isLoading } = useWorkspaces();
  const createWorkspace = useCreateWorkspace();
  const [name, setName] = useState("");

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Workspaces</h1>

      <form
        className="mt-6 flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          createWorkspace.mutate({ name }, { onSuccess: () => setName("") });
        }}
      >
        <Input label="New workspace" value={name} onChange={(e) => setName(e.target.value)} className="w-64" />
        <Button type="submit" disabled={createWorkspace.isPending}>
          Create
        </Button>
      </form>

      <div className="mt-8">
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : !workspaces?.length ? (
          <EmptyState title="No workspaces yet" description="Create one above to get started." />
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {workspaces.map((workspace) => (
              <li key={workspace.id}>
                <Link
                  to={`/workspaces/${workspace.id}`}
                  className="block rounded-xl border border-slate-200 bg-white p-5 hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900"
                >
                  <p className="font-semibold">{workspace.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{workspace.role}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

export function WorkspaceDashboardPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { data: boards, isLoading } = useBoards(workspaceId);
  const { data: members } = useMembers(workspaceId);
  const { data: activity } = useActivity(workspaceId);
  const { data: analytics } = useAnalytics(workspaceId);
  const createBoard = useCreateBoard(workspaceId!);
  const [boardName, setBoardName] = useState("");

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <Link to="/workspaces" className="text-sm text-indigo-500">
        ← All workspaces
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Workspace</h1>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Stat label="Boards" value={analytics?.totalBoards ?? "—"} />
        <Stat label="Cards" value={analytics?.totalCards ?? "—"} />
        <Stat label="Members" value={members?.length ?? "—"} />
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Boards</h2>
        <form
          className="mt-3 flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!boardName.trim()) return;
            createBoard.mutate({ name: boardName }, { onSuccess: () => setBoardName("") });
          }}
        >
          <Input label="New board" value={boardName} onChange={(e) => setBoardName(e.target.value)} className="w-64" />
          <Button type="submit" disabled={createBoard.isPending}>
            Create board
          </Button>
        </form>

        {isLoading ? (
          <Skeleton className="mt-4 h-20 w-full" />
        ) : !boards?.length ? (
          <div className="mt-4">
            <EmptyState title="No boards" description="Create your first board above." />
          </div>
        ) : (
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {boards.map((board) => (
              <li key={board.id}>
                <Link
                  to={`/boards/${board.id}`}
                  className="block rounded-lg border border-slate-200 bg-white p-4 hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900"
                >
                  {board.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Members</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {(members ?? []).map((member) => (
            <li key={member.id} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <Avatar name={member.name} color={member.avatarColor} />
              <div className="flex-1">
                <p className="text-sm font-medium">{member.name}</p>
                <p className="text-xs text-slate-500">{member.email}</p>
              </div>
              <span className="text-xs font-medium text-slate-500">{member.role}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Recent activity</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {(activity ?? []).slice(0, 10).map((entry) => (
            <li key={entry.id} className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">
              <span className="font-medium">{entry.actor?.name ?? "Someone"}</span>{" "}
              <span className="text-slate-500">{entry.action}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}
