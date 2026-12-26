"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { apiPost } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { fetchTokenPublic } from "@/lib/ai-api";
import { bdt } from "@/lib/format";

function MiniCard({ l }) {
  return (
    <Link href={`/listings/${l._id}`} className="flex items-center gap-3 rounded-lg border bg-background p-2 hover:bg-muted">
      {l.images?.[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={l.images[0]} alt="" className="size-12 rounded-md object-cover" />
      ) : <span className="grid size-12 place-items-center rounded-md bg-muted text-xs">Photo</span>}
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{l.title}</span>
        <span className="block text-xs text-muted-foreground">{bdt(l.price)} · {l.location}</span>
      </span>
    </Link>
  );
}

export default function Assistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { data: session } = useSession();
  const [msgs, setMsgs] = useState([
    { role: "assistant", text: "Hi! I'm the Bechedaw Assistant. Tell me what you're looking for — e.g. “a used phone under 15000 tk in Dhaka” — and I'll find real listings for you.", listings: [] },
  ]);
  const bottomRef = useRef(null);

  async function send(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput(""); setError(""); setBusy(true);
    setMsgs((m) => [...m, { role: "user", text, listings: [] }]);
    try {
      const res = session?.user ? await apiPost("/api/ai/chat", { message: text }) : await fetchTokenPublic(text);
      setMsgs((m) => [...m, { role: "assistant", text: res.data.reply, listings: res.data.listings || [] }]);
    } catch (err) {
      setError(err.message);
      setMsgs((m) => [...m, { role: "assistant", text: "Sorry, I couldn't process that right now. Please try again.", listings: [] }]);
    } finally {
      setBusy(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  }

  return (
    <>
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Open Bechedaw Assistant"
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg hover:bg-primary/85">
        <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true"><path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 1-2z"/></svg>
        Bechedaw Assistant
      </button>
      {open && (
        <section aria-label="Bechedaw Assistant chat" className="fixed bottom-20 right-5 z-50 flex h-[min(560px,75vh)] w-[min(400px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border bg-popover shadow-2xl">
          <div className="flex items-center justify-between border-b bg-primary px-4 py-3 text-primary-foreground">
            <p className="font-semibold">Bechedaw Assistant</p>
            <button onClick={() => setOpen(false)} aria-label="Close assistant" className="rounded-md px-2 py-1 hover:bg-white/15">✕</button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "text-right" : ""}>
                <div className={`inline-block max-w-[90%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{m.text}</div>
                {m.listings?.length > 0 && (
                  <div className="mt-2 space-y-2 text-left">
                    {m.listings.map((l) => <MiniCard key={l._id} l={l} />)}
                  </div>
                )}
              </div>
            ))}
            {busy && <p className="text-sm text-muted-foreground" role="status">Searching the marketplace…</p>}
            {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
            <div ref={bottomRef} />
          </div>
          <form onSubmit={send} className="flex gap-2 border-t p-3">
            <label className="sr-only" htmlFor="assistant-input">Ask the Bechedaw Assistant</label>
            <input id="assistant-input" value={input} onChange={(e) => setInput(e.target.value)} maxLength={1000}
              placeholder="e.g. used bike under 80000 tk in Chattogram" disabled={busy}
              className="h-10 flex-1 rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40" />
            <button disabled={busy || !input.trim()} className="rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">Send</button>
          </form>
          <button onClick={() => setInput("How do I become a seller?")} className="sr-only">Ask about becoming a seller</button>
        </section>
      )}
    </>
  );
}
