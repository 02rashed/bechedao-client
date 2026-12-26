"use client";
import Link from "next/link";
import { useState } from "react";
import { useSession } from "@/lib/auth-client";
import { apiPost, apiDelete } from "@/lib/api";
import { notify } from "@/lib/toast";
import { bdt, CONDITION_LABEL } from "@/lib/format";

export default function ListingCard({ listing, inWishlist = false }) {
  const { data: session } = useSession();
  const [saved, setSaved] = useState(inWishlist);
  const img = listing.images?.[0];

  async function toggleWish(e) {
    e.preventDefault();
    if (!session?.user) { notify.info("Please sign in", "Sign in to save listings to your wishlist."); return; }
    try {
      if (saved) { await apiDelete(`/api/wishlist/${listing._id}`); setSaved(false); notify.success("Removed from wishlist"); }
      else { await apiPost(`/api/wishlist/${listing._id}`, {}); setSaved(true); notify.success("Saved to wishlist"); }
    } catch (err) { notify.error("Wishlist", err.message); }
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition hover:shadow-md">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt={listing.title} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
        ) : (
          <div className="grid h-full place-items-center text-sm text-muted-foreground">No photo</div>
        )}
        <button onClick={toggleWish} aria-label={saved ? "Remove from wishlist" : "Save to wishlist"} aria-pressed={saved}
          className={`absolute right-2 top-2 grid size-9 place-items-center rounded-full border shadow-sm ${saved ? "bg-primary text-primary-foreground" : "bg-background/90"}`}>
          <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true"><path d="M12 21s-7.5-4.9-10-9.3C.4 8.6 2.3 4.5 6.2 4.5c2.4 0 4 1.3 5.8 3.6 1.8-2.3 3.4-3.6 5.8-3.6 3.9 0 5.8 4.1 4.2 7.2C19.5 16.1 12 21 12 21z"/></svg>
        </button>
        {listing.isFeatured && <span className="absolute left-2 top-2 rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">Featured</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 font-semibold leading-snug">{listing.title}</h3>
          <p className="whitespace-nowrap font-bold text-primary">{bdt(listing.price)}</p>
        </div>
        <p className="text-xs text-muted-foreground">
          {listing.categoryName || "Category"} · {CONDITION_LABEL[listing.condition] || listing.condition}
        </p>
        <p className="text-xs text-muted-foreground">
          {listing.location}
          {listing.seller?.name ? ` · by ${listing.seller.name}` : ""}
          {listing.seller?.avgRating ? ` · ★ ${listing.seller.avgRating} (${listing.seller.reviewCount})` : ""}
        </p>
        <Link href={`/listings/${listing._id}`}
          className="mt-auto inline-flex justify-center rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/85">
          View Details
        </Link>
      </div>
    </article>
  );
}
