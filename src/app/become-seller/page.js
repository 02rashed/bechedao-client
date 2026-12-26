"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiGet, apiPost, uploadDocument } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { notify } from "@/lib/toast";

export default function BecomeSellerPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!session?.user) return;
    apiGet("/api/users/me").then((j) => setMe(j.data)).catch(() => {});
  }, [session?.user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isPending) return <p className="mx-auto max-w-xl px-4 py-16">Loading…</p>;
  if (!session?.user) return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="font-heading text-2xl font-bold">Become a Seller</h1>
      <p className="mt-2 text-muted-foreground">Please sign in first, then submit your seller application.</p>
      <Link href="/login?callbackUrl=/become-seller" className="mt-4 inline-block rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Login</Link>
    </div>
  );

  const app = me?.sellerApplication;
  const cls = "h-11 w-full rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40";

  async function submit(e) {
    e.preventDefault(); setErr("");
    if (!businessName.trim() || !businessDescription.trim()) { setErr("Business name and description are required"); return; }
    if (!file) { setErr("Please attach your NID / verification document (PDF or image)"); return; }
    setBusy(true);
    try {
      const documentId = await uploadDocument(file);
      await apiPost("/api/seller-applications", { businessName, businessDescription, documentId });
      notify.success("Application submitted", "An admin will review it. You can track the status here.");
      const j = await apiGet("/api/users/me"); setMe(j.data);
    } catch (e2) { setErr(e2.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="font-heading text-3xl font-bold">Become a Seller</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Tell us about your business and upload your NID or verification document. An admin reviews every application — you&apos;ll be able to publish listings once approved.
      </p>

      {app && (
        <div className={`mt-6 rounded-xl border p-4 ${app.status === "approved" ? "border-primary/40 bg-primary/5" : app.status === "rejected" ? "border-destructive/40 bg-destructive/5" : "bg-muted/50"}`} role="status">
          <p className="font-semibold">Your application: <span className="capitalize">{app.status}</span></p>
          <p className="mt-1 text-sm text-muted-foreground">{app.businessName} · submitted {new Date(app.createdAt).toLocaleDateString("en-GB")}</p>
          {app.reviewReason && <p className="mt-1 text-sm">Admin note: {app.reviewReason}</p>}
          {app.status === "approved" && <p className="mt-2 text-sm"><Link href="/dashboard?tab=listings" className="text-primary underline">Go to your seller dashboard</Link></p>}
        </div>
      )}

      {(!app || app.status === "rejected") && (
        <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border bg-card p-6 shadow-sm">
          {app?.status === "rejected" && <p className="text-sm text-muted-foreground">Your previous application was rejected — you may submit a new one below.</p>}
          <div><label htmlFor="bn" className="mb-1 block text-sm font-medium">Business name *</label>
            <input id="bn" className={cls} value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g. Rahim Electronics" /></div>
          <div><label htmlFor="bd" className="mb-1 block text-sm font-medium">Business description *</label>
            <textarea id="bd" rows={4} className="w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40" value={businessDescription} onChange={(e) => setBusinessDescription(e.target.value)} placeholder="What do you sell, and where?" /></div>
          <div><label htmlFor="doc" className="mb-1 block text-sm font-medium">NID / verification document *</label>
            <input id="doc" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" />
            <p className="mt-1 text-xs text-muted-foreground">PDF, JPG, PNG or WebP (max 5 MB). Stored privately — only admins can view it.</p></div>
          {err && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
          <button disabled={busy} className="w-full rounded-md bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-50">
            {busy ? "Submitting…" : "Submit Application"}
          </button>
        </form>
      )}
      <button onClick={() => router.push("/listings")} className="mt-4 text-sm text-primary hover:underline">Continue browsing as a buyer</button>
    </div>
  );
}
