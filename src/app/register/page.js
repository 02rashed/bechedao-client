"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { notify } from "@/lib/toast";
import { uploadImage, clearTokenCache } from "@/lib/api";

function RegisterForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [intent, setIntent] = useState(sp.get("intent") === "sell" ? "sell" : "buy");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  function validate() {
    if (!name.trim()) return "Name is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email";
    if (password.length < 6 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) return "Password must be at least 6 characters with one uppercase and one lowercase letter";
    return "";
  }

  async function submit(e) {
    e.preventDefault();
    const v = validate(); if (v) { setErr(v); return; }
    setErr(""); setBusy(true);
    let image;
    try {
      if (file) {
        try { image = await uploadImage(file); } catch { /* optional avatar; continue without */ }
      }
    } catch { /* ignore */ }
    const { error } = await authClient.signUp.email({
      name: name.trim(), email, password,
      accountType: intent === "sell" ? "sell" : "buyer",
      ...(image ? { image } : {}),
    });
    setBusy(false);
    if (error) { setErr(error.message || "Registration failed"); return; }
    clearTokenCache(); // never reuse a previous account's JWT
    notify.success(intent === "sell" ? "Seller account created" : "Account created", intent === "sell" ? "Your seller application is pending admin approval — you can sign in and browse as a buyer meanwhile." : "Welcome to Bechedaw!");
    router.push(intent === "sell" ? "/become-seller" : "/dashboard");
    router.refresh();
  }

  const cls = "h-11 w-full rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40";
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="font-heading text-3xl font-bold">Create your account</h1>
      <p className="mt-1 text-sm text-muted-foreground">Choose how you want to use Bechedaw.</p>

      <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
        {[["buy", "Buy", "Browse and purchase pre-owned goods"], ["sell", "Sell", "List items after admin approval"]].map(([v, t, d]) => (
          <button key={v} type="button" role="radio" aria-checked={intent === v} onClick={() => setIntent(v)}
            className={`rounded-xl border p-4 text-left ${intent === v ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted"}`}>
            <span className="block font-heading font-bold">I want to {t}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{d}</span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-4 space-y-4 rounded-2xl border bg-card p-6 shadow-sm">
        <div><label htmlFor="name" className="mb-1 block text-sm font-medium">Full name</label>
          <input id="name" required autoComplete="name" className={cls} value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><label htmlFor="email" className="mb-1 block text-sm font-medium">Email</label>
          <input id="email" type="email" required autoComplete="email" className={cls} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label htmlFor="password" className="mb-1 block text-sm font-medium">Password</label>
          <input id="password" type="password" required autoComplete="new-password" className={cls} value={password} onChange={(e) => setPassword(e.target.value)} />
          <p className="mt-1 text-xs text-muted-foreground">Minimum 6 characters, with one uppercase and one lowercase letter.</p></div>
        <div><label htmlFor="avatar" className="mb-1 block text-sm font-medium">Profile image (optional)</label>
          <input id="avatar" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" /></div>
        {err && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
        <button disabled={busy} className="w-full rounded-md bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-50">
          {busy ? "Creating account…" : intent === "sell" ? "Create Seller Account" : "Create Buyer Account"}
        </button>
        {intent === "sell" && <p className="text-xs text-muted-foreground">Seller accounts start as <b>pending</b>. Complete the Become a Seller application so an admin can review and approve you.</p>}
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Already have an account? <Link href="/login" className="font-medium text-primary hover:underline">Login</Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return <Suspense fallback={<p className="mx-auto max-w-md px-4 py-14">Loading…</p>}><RegisterForm /></Suspense>;
}
