"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import ListingCard from "@/components/listing-card";
import { apiGet } from "@/lib/api";

function Skeleton() {
  return <div className="aspect-[4/3] animate-pulse rounded-xl bg-muted" aria-hidden="true" />;
}

export default function Home() {
  const [featured, setFeatured] = useState(null);
  const [cats, setCats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [f, c] = await Promise.all([
          apiGet("/api/listings/featured", { auth: false }),
          apiGet("/api/categories", { auth: false }),
        ]);
        setFeatured(f.data); setCats(c.data);
      } catch (err) { setError(err.message); setFeatured([]); setCats([]); }
    })();
  }, []);

  return (
    <div>
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary-foreground/70">Community Buy &amp; Sell</p>
          <h1 className="mt-3 max-w-2xl font-heading text-4xl font-bold leading-tight sm:text-5xl">
            Great pre-owned finds, from verified sellers near you.
          </h1>
          <p className="mt-4 max-w-xl text-primary-foreground/85">
            Bechedaw replaces scattered social-media posts with structured, moderated listings — search by category, price, condition and location, then check out securely.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/listings" className="rounded-md bg-background px-5 py-3 text-sm font-semibold text-primary hover:bg-muted">Explore Listings</Link>
            <Link href="/register?intent=sell" className="rounded-md border border-primary-foreground/40 px-5 py-3 text-sm font-semibold hover:bg-primary-foreground/10">Start Selling</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12" aria-labelledby="cats-heading">
        <div className="flex items-end justify-between">
          <h2 id="cats-heading" className="font-heading text-2xl font-bold">Popular Categories</h2>
          <Link href="/categories" className="text-sm font-medium text-primary hover:underline">View all</Link>
        </div>
        {cats === null ? (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{[...Array(4)].map((_, i) => <Skeleton key={i} />)}</div>
        ) : cats.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed p-8 text-center text-muted-foreground">No categories yet. An admin can add categories from the dashboard.</p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {cats.slice(0, 8).map((c) => (
              <Link key={c._id} href={`/categories/${c._id}`} className="group overflow-hidden rounded-xl border bg-card hover:shadow-md">
                <div className="aspect-[16/9] bg-muted">
                  {c.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image} alt="" className="h-full w-full object-cover group-hover:scale-105 transition" loading="lazy" />
                  ) : <div className="grid h-full place-items-center font-heading text-3xl font-bold text-primary/40">{c.name[0]}</div>}
                </div>
                <div className="p-3">
                  <p className="font-semibold">{c.name}</p>
                  {c.description && <p className="line-clamp-1 text-xs text-muted-foreground">{c.description}</p>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-12" aria-labelledby="featured-heading">
        <div className="flex items-end justify-between">
          <h2 id="featured-heading" className="font-heading text-2xl font-bold">Featured Listings</h2>
          <Link href="/listings" className="text-sm font-medium text-primary hover:underline">Browse all</Link>
        </div>
        {error && <p className="mt-6 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}
        {featured === null ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[...Array(4)].map((_, i) => <Skeleton key={i} />)}</div>
        ) : featured.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed p-8 text-center text-muted-foreground">No featured listings yet — approved sellers&apos; featured listings will appear here.</p>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((l) => <ListingCard key={l._id} listing={l} />)}
          </div>
        )}
      </section>

      <section className="border-t bg-muted/40" aria-labelledby="how-heading">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-3">
          <h2 id="how-heading" className="sr-only">How Bechedaw works</h2>
          {[
            ["For Buyers", "Search approved listings with real filters, save favourites to your wishlist, pay securely via Stripe checkout, and track your order until delivery."],
            ["For Sellers", "Apply with your business details and NID, get approved by an admin, then publish listings. Every listing is moderated before it goes public."],
            ["Trust & Safety", "Seller verification, moderated listings, server-verified payments and one review per delivered order keep the community trustworthy."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-xl border bg-card p-6">
              <h3 className="font-heading text-lg font-bold">{t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
