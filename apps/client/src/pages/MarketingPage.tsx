import { Link } from "react-router-dom";

const FEATURES = [
  { title: "Real-time boards", description: "Card moves broadcast to every open session over Socket.IO." },
  { title: "Live presence", description: "See who else is on the board, with initials-based avatars." },
  { title: "Optimistic updates", description: "The UI responds instantly and rolls back if the server rejects a change." },
  { title: "Conflict-aware edits", description: "Card versioning returns a 409 when two people edit the same card." },
  { title: "Activity history", description: "Every workspace action is recorded to a queryable timeline." },
  { title: "Role-based access", description: "Owner, Admin, Member, and Guest roles enforced on the server." },
];

export function MarketingPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 dark:border-slate-800">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link to="/" className="text-lg font-semibold">
            Collab<span className="text-indigo-500">Canvas</span>
          </Link>
          <div className="flex gap-3">
            <Link to="/login" className="inline-flex min-h-11 items-center px-3 text-sm">
              Log in
            </Link>
            <Link to="/register" className="inline-flex min-h-11 items-center rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white">
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-20">
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
          A collaborative workspace that updates as fast as your team thinks.
        </h1>
        <p className="mt-4 max-w-xl text-lg text-slate-600 dark:text-slate-400">
          Kanban boards with live presence, optimistic drag-and-drop, comments, and a full activity history.
        </p>
        <div className="mt-8 flex gap-3">
          <Link to="/register" className="inline-flex min-h-11 items-center rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white">
            Create a workspace
          </Link>
          <Link
            to="/login"
            className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-5 text-sm font-medium dark:border-slate-700"
          >
            Log in
          </Link>
        </div>

        <section className="mt-20 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-semibold">{feature.title}</h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{feature.description}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 dark:border-slate-800">
        <div className="mx-auto max-w-6xl px-4 text-sm text-slate-500">Built by Aakif Abrar.</div>
      </footer>
    </div>
  );
}
