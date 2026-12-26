"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiGet } from "@/lib/api";

export default function CategoriesPage() {
  const [cats, setCats] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    apiGet("/api/categories", { auth: false }).then((j) => setCats(j.data)).catch((e) => { setError(e.message); setCats([]); });
  }, []);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-heading text-3xl font-bold">Categories</h1>
      {error && <p className="mt-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}
      {cats === null ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[...Array(4)].map((_, i) => <div key={i} className="aspect-[16/9] animate-pulse rounded-xl bg-muted" />)}</div>
      ) : cats.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed p-10 text-center text-muted-foreground">No active categories yet.</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cats.map((c) => (
            <Link key={c._id} href={`/categories/${c._id}`} className="group overflow-hidden rounded-xl border bg-card hover:shadow-md">
              <div className="aspect-[16/9] bg-muted">
                {c.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.image} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                ) : <div className="grid h-full place-items-center font-heading text-4xl font-bold text-primary/40">{c.name[0]}</div>}
              </div>
              <div className="p-4">
                <h2 className="font-semibold">{c.name}</h2>
                {c.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>}
                <span className="mt-2 inline-block text-sm font-medium text-primary">View listings →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
