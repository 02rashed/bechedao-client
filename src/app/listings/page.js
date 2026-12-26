"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ListingCard from "@/components/listing-card";
import { apiGet } from "@/lib/api";
import { CONDITION_LABEL } from "@/lib/format";

function Browse() {
  const sp = useSearchParams();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [pag, setPag] = useState(null);
  const [cats, setCats] = useState([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    search: sp.get("search") || "", category: sp.get("category") || "", condition: sp.get("condition") || "",
    location: sp.get("location") || "", minPrice: sp.get("minPrice") || "", maxPrice: sp.get("maxPrice") || "",
    sort: sp.get("sort") || "newest",
  });
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);

  useEffect(() => {
    apiGet("/api/categories", { auth: false }).then((j) => setCats(j.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(sp.toString());
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset to loading state before refetch
    setError(""); setData(null);
    apiGet(`/api/listings?${params}`, { auth: false })
      .then((j) => { setData(j.data); setPag(j.pagination); })
      .catch((e) => { setError(e.message); setData([]); setPag({ page: 1, totalPages: 1, total: 0 }); });
  }, [sp]);

  function apply(e) {
    e.preventDefault();
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(form)) if (v) q.set(k, v);
    router.push(`/listings${q.toString() ? `?${q}` : ""}`);
  }
  function setPage(p) {
    const q = new URLSearchParams(sp.toString());
    q.set("page", String(p));
    router.push(`/listings?${q}`);
  }
  const clear = () => { setForm({ search: "", category: "", condition: "", location: "", minPrice: "", maxPrice: "", sort: "newest" }); router.push("/listings"); };
  const inputCls = "h-10 w-full rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40";
  const hasFilters = [...sp.values()].length > 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-heading text-3xl font-bold">Browse Listings</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {pag ? `${pag.total} approved listing${pag.total === 1 ? "" : "s"} found` : "Loading approved listings…"}
      </p>

      <form onSubmit={apply} className="mt-6 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Filter listings">
        <div><label htmlFor="f-search" className="mb-1 block text-xs font-semibold">Search</label>
          <input id="f-search" className={inputCls} value={form.search} onChange={(e) => setForm({ ...form, search: e.target.value })} placeholder="Title or description" /></div>
        <div><label htmlFor="f-cat" className="mb-1 block text-xs font-semibold">Category</label>
          <select id="f-cat" className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            <option value="">All categories</option>
            {cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select></div>
        <div><label htmlFor="f-cond" className="mb-1 block text-xs font-semibold">Condition</label>
          <select id="f-cond" className={inputCls} value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
            <option value="">Any condition</option>
            {Object.entries(CONDITION_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
        <div><label htmlFor="f-loc" className="mb-1 block text-xs font-semibold">Location</label>
          <input id="f-loc" className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Dhaka" /></div>
        <div><label htmlFor="f-min" className="mb-1 block text-xs font-semibold">Min price (৳)</label>
          <input id="f-min" type="number" min="0" className={inputCls} value={form.minPrice} onChange={(e) => setForm({ ...form, minPrice: e.target.value })} /></div>
        <div><label htmlFor="f-max" className="mb-1 block text-xs font-semibold">Max price (৳)</label>
          <input id="f-max" type="number" min="0" className={inputCls} value={form.maxPrice} onChange={(e) => setForm({ ...form, maxPrice: e.target.value })} /></div>
        <div><label htmlFor="f-sort" className="mb-1 block text-xs font-semibold">Sort by</label>
          <select id="f-sort" className={inputCls} value={form.sort} onChange={(e) => setForm({ ...form, sort: e.target.value })}>
            <option value="newest">Newest first</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="popular">Most viewed</option>
          </select></div>
        <div className="flex items-end gap-2">
          <button className="h-10 flex-1 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/85">Apply Filters</button>
          {hasFilters && <button type="button" onClick={clear} className="h-10 rounded-md border px-4 text-sm font-medium hover:bg-muted">Clear</button>}
        </div>
      </form>

      {error && <div className="mt-6 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error} <button onClick={() => window.location.reload()} className="font-semibold underline">Retry</button></div>}
      {data === null ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true">
          {[...Array(8)].map((_, i) => <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-muted" />)}
        </div>
      ) : data.length === 0 && !error ? (
        <div className="mt-6 rounded-xl border border-dashed p-10 text-center">
          <p className="font-semibold">No listings match your filters</p>
          <p className="mt-1 text-sm text-muted-foreground">Try a different search, or <button onClick={clear} className="text-primary underline">clear all filters</button>.</p>
          <p className="mt-3 text-sm"><Link href="/" className="text-primary underline">Back to home</Link></p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.map((l) => <ListingCard key={l._id} listing={l} />)}
        </div>
      )}

      {pag && pag.totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-md border px-3 py-2 text-sm disabled:opacity-40">Previous</button>
          {[...Array(pag.totalPages)].map((_, i) => (
            <button key={i} onClick={() => setPage(i + 1)} aria-current={page === i + 1 ? "page" : undefined}
              className={`rounded-md border px-3 py-2 text-sm ${page === i + 1 ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{i + 1}</button>
          ))}
          <button disabled={page >= pag.totalPages} onClick={() => setPage(page + 1)} className="rounded-md border px-3 py-2 text-sm disabled:opacity-40">Next</button>
        </nav>
      )}
    </div>
  );
}

export default function ListingsPage() {
  return <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8">Loading listings…</div>}><Browse /></Suspense>;
}
