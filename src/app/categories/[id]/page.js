"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import ListingCard from "@/components/listing-card";
import { apiGet } from "@/lib/api";

export default function CategoryPage({ params }) {
  const { id } = use(params);
  const [cat, setCat] = useState(null);
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    (async () => {
      try {
        const [cats, listings] = await Promise.all([
          apiGet("/api/categories", { auth: false }),
          apiGet(`/api/listings?category=${id}&limit=24`, { auth: false }),
        ]);
        setCat(cats.data.find((c) => c._id === id) || null);
        setItems(listings.data);
      } catch (e) { setError(e.message); setItems([]); }
    })();
  }, [id]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Link href="/categories" className="text-sm text-primary hover:underline">← All categories</Link>
      <h1 className="mt-3 font-heading text-3xl font-bold">{cat ? cat.name : "Category"}</h1>
      {cat?.description && <p className="mt-1 text-muted-foreground">{cat.description}</p>}
      {error && <p className="mt-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}
      {items === null ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[...Array(4)].map((_, i) => <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-muted" />)}</div>
      ) : items.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed p-10 text-center text-muted-foreground">No approved listings in this category yet.</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((l) => <ListingCard key={l._id} listing={l} />)}
        </div>
      )}
    </div>
  );
}
