import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Input } from "@/components/ui";
import { useLogin, useRegister } from "@/hooks/useApi";
import { ApiError } from "@/lib/api";

function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <Link to="/" className="text-lg font-semibold">
          Collab<span className="text-indigo-500">Canvas</span>
        </Link>
        <h1 className="mt-4 text-xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        {children}
        <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>
      </div>
    </main>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const login = useLogin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await login.mutateAsync({ email, password });
      navigate("/workspaces");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed");
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to your workspaces."
      footer={
        <>
          No account?{" "}
          <Link to="/register" className="font-medium text-indigo-500">
            Register
          </Link>
        </>
      }
    >
      <form className="mt-6 flex flex-col gap-4" onSubmit={submit}>
        <Input label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error ? (
          <p role="alert" className="text-sm text-red-500">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={login.isPending}>
          {login.isPending ? "Logging in…" : "Log in"}
        </Button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const register = useRegister();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await register.mutateAsync({ name, email, password });
      navigate("/workspaces");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registration failed");
    }
  }

  return (
    <AuthShell
      title="Create an account"
      subtitle="Start collaborating in minutes."
      footer={
        <>
          Already registered?{" "}
          <Link to="/login" className="font-medium text-indigo-500">
            Log in
          </Link>
        </>
      }
    >
      <form className="mt-6 flex flex-col gap-4" onSubmit={submit}>
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input label="Password" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error ? (
          <p role="alert" className="text-sm text-red-500">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={register.isPending}>
          {register.isPending ? "Creating…" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}
