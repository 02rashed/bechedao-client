"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { clearTokenCache } from "@/lib/api";
import { notify } from "@/lib/toast";

function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e) {
    e.preventDefault(); setErr(""); setBusy(true);
    const { error } = await authClient.signIn.email({ email, password });
    setBusy(false);
    if (error) { setErr(error.message || "Login failed"); return; }
    clearTokenCache(); // never reuse a previous account's JWT
    notify.success("Welcome back!");
    router.push(sp.get("callbackUrl") || "/dashboard");
    router.refresh();
  }
  async function google() {
    await authClient.signIn.social({ provider: "google", callbackURL: "/dashboard" });
  }

  const cls = "h-11 w-full rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40";
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="font-heading text-3xl font-bold">Login to Bechedaw</h1>
      <p className="mt-1 text-sm text-muted-foreground">Buy, sell and track your orders in one place.</p>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border bg-card p-6 shadow-sm">
        <div><label htmlFor="email" className="mb-1 block text-sm font-medium">Email</label>
          <input id="email" type="email" required autoComplete="email" className={cls} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label htmlFor="password" className="mb-1 block text-sm font-medium">Password</label>
          <input id="password" type="password" required autoComplete="current-password" className={cls} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {err && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
        <button disabled={busy} className="w-full rounded-md bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-50">
          {busy ? "Signing in…" : "Login"}
        </button>
        <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
        <button type="button" onClick={google} className="w-full rounded-md border py-3 text-sm font-semibold hover:bg-muted">Continue with Google</button>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        New to Bechedaw? <Link href="/register" className="font-medium text-primary hover:underline">Create an account</Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<p className="mx-auto max-w-md px-4 py-14">Loading…</p>}><LoginForm /></Suspense>;
}
