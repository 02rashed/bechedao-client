"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiGet, apiPost } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { notify } from "@/lib/toast";
import { bdt, CONDITION_LABEL, fmtDate } from "@/lib/format";

export default function ListingDetail({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: session } = useSession();
  const [l, setL] = useState(null);
  const [error, setError] = useState("");
  const [imgIdx, setImgIdx] = useState(0);
  const [addr, setAddr] = useState("");
  const [phone, setPhone] = useState("");
  const [ordering, setOrdering] = useState(false);

  useEffect(() => {
    apiGet(`/api/listings/${id}`, { auth: false })
      .then((j) => setL(j.data))
      .catch((e) => setError(e.message));
  }, [id]);

  async function placeOrder(e) {
    e.preventDefault();
    if (!session?.user) { router.push("/login"); return; }
    if (!addr.trim()) { notify.error("Shipping address is required"); return; }
    setOrdering(true);
    try {
      await apiPost("/api/orders", { listingId: id, shippingAddress: addr, phone });
      notify.success("Order placed", "Complete payment from your dashboard to confirm it.");
      router.push("/dashboard?tab=orders");
    } catch (err) { notify.error("Could not place order", err.message); }
    finally { setOrdering(false); }
  }

  if (error) return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="font-heading text-2xl font-bold">Listing unavailable</h1>
      <p className="mt-2 text-muted-foreground">{error}</p>
      <Link href="/listings" className="mt-4 inline-block text-primary underline">Browse listings</Link>
    </div>
  );
  if (!l) return <div className="mx-auto max-w-7xl animate-pulse px-4 py-8"><div className="aspect-[16/9] rounded-xl bg-muted" /></div>;

  const available = l.status === "approved" && !l.reservedOrderId;
  const own = session?.user && String(l.sellerId) === String(session.user.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Link href="/listings" className="text-sm text-primary hover:underline">← Back to listings</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-2">
        <div>
          <div className="aspect-[4/3] overflow-hidden rounded-2xl border bg-muted">
            {l.images?.[imgIdx] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={l.images[imgIdx]} alt={l.title} className="h-full w-full object-cover" />
            ) : <div className="grid h-full place-items-center text-muted-foreground">No photo</div>}
          </div>
          {l.images?.length > 1 && (
            <div className="mt-3 flex gap-2">
              {l.images.map((src, i) => (
                <button key={i} onClick={() => setImgIdx(i)} aria-label={`Photo ${i + 1}`} aria-pressed={imgIdx === i}
                  className={`size-16 overflow-hidden rounded-lg border-2 ${imgIdx === i ? "border-primary" : "border-transparent"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="font-heading text-3xl font-bold">{l.title}</h1>
          <p className="mt-2 text-2xl font-bold text-primary">{bdt(l.price)}</p>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border p-3"><dt className="text-muted-foreground">Condition</dt><dd className="font-semibold">{CONDITION_LABEL[l.condition] || l.condition}</dd></div>
            <div className="rounded-lg border p-3"><dt className="text-muted-foreground">Location</dt><dd className="font-semibold">{l.location}</dd></div>
            <div className="rounded-lg border p-3"><dt className="text-muted-foreground">Category</dt><dd className="font-semibold">{l.categoryName || "—"}</dd></div>
            <div className="rounded-lg border p-3"><dt className="text-muted-foreground">Listed</dt><dd className="font-semibold">{fmtDate(l.createdAt)}</dd></div>
          </dl>

          <div className="mt-5 flex items-center gap-3 rounded-xl border p-4">
            {l.seller?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={l.seller.image} alt="" className="size-11 rounded-full object-cover" />
            ) : <span className="grid size-11 place-items-center rounded-full bg-primary/10 font-bold text-primary">{(l.seller?.name || "S")[0]}</span>}
            <div>
              <p className="font-semibold">{l.seller?.name || "Seller"}</p>
              <p className="text-xs text-muted-foreground">
                {l.seller?.sellerStatus === "approved" ? "Verified approved seller" : "Seller"}
                {l.seller?.avgRating ? ` · ★ ${l.seller.avgRating} (${l.seller.reviewCount} reviews)` : ""}
              </p>
            </div>
          </div>

          <h2 className="mt-6 font-heading text-lg font-bold">Description</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{l.description}</p>

          {available && !own ? (
            <form onSubmit={placeOrder} className="mt-6 space-y-3 rounded-xl border p-4">
              <h2 className="font-heading font-bold">Place an order</h2>
              <div>
                <label htmlFor="addr" className="mb-1 block text-xs font-semibold">Shipping address *</label>
                <textarea id="addr" required rows={2} value={addr} onChange={(e) => setAddr(e.target.value)} className="w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40" placeholder="House, road, area, city" />
              </div>
              <div>
                <label htmlFor="phone" className="mb-1 block text-xs font-semibold">Contact phone</label>
                <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-10 w-full rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40" placeholder="01XXXXXXXXX" />
              </div>
              <button disabled={ordering} className="w-full rounded-md bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-50">
                {ordering ? "Placing order…" : session?.user ? "Place Order" : "Sign in to Buy"}
              </button>
              <p className="text-xs text-muted-foreground">Payment is completed securely on the next step from your dashboard. The seller ships after payment is verified.</p>
            </form>
          ) : own ? (
            <p className="mt-6 rounded-xl border bg-muted/50 p-4 text-sm">This is your listing. Manage it from <Link href="/dashboard?tab=listings" className="text-primary underline">seller dashboard</Link>.</p>
          ) : (
            <p className="mt-6 rounded-xl bg-amber-500/10 p-4 text-sm font-medium text-amber-700 dark:text-amber-400">This listing is no longer available for purchase.</p>
          )}
        </div>
      </div>
    </div>
  );
}
