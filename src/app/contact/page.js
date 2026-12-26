"use client";
import { useState } from "react";
import { apiPost } from "@/lib/api";
import { notify } from "@/lib/toast";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);
  const cls = "h-11 w-full rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40";

  async function submit(e) {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      await apiPost("/api/contact", form, { auth: false });
      setSent(true);
      notify.success("Message sent", "Thanks — we'll get back to you.");
    } catch (e2) { setErr(e2.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="font-heading text-3xl font-bold">Contact Us</h1>
      <p className="mt-2 text-sm text-muted-foreground">Questions about buying, selling or an order? Send us a message.</p>
      {sent ? (
        <p className="mt-6 rounded-xl border border-primary/40 bg-primary/5 p-6 text-sm" role="status">Thank you — your message has been received. We&apos;ll reply to your email shortly.</p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border bg-card p-6 shadow-sm">
          <div><label htmlFor="cn" className="mb-1 block text-sm font-medium">Name</label>
            <input id="cn" required className={cls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label htmlFor="ce" className="mb-1 block text-sm font-medium">Email</label>
            <input id="ce" type="email" required className={cls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label htmlFor="cm" className="mb-1 block text-sm font-medium">Message</label>
            <textarea id="cm" required rows={5} className="w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
          {err && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
          <button disabled={busy} className="w-full rounded-md bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-50">
            {busy ? "Sending…" : "Send Message"}
          </button>
        </form>
      )}
    </div>
  );
}
