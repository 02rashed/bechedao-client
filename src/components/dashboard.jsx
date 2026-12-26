"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiGet, apiPost, apiPatch, apiDelete, uploadImage, API_BASE, clearTokenCache } from "@/lib/api";
import { authClient, useSession } from "@/lib/auth-client";
import { notify } from "@/lib/toast";
import { bdt, fmtDate, CONDITION_LABEL } from "@/lib/format";
import ListingCard from "@/components/listing-card";

const inCls = "h-10 w-full rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40";
const btn = "rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-50";
const btnGhost = "rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const badge = (s) => {
  const map = { approved: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400", paid: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400", delivered: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400", pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400", unpaid: "bg-amber-500/15 text-amber-700 dark:text-amber-400", rejected: "bg-red-500/15 text-red-600 dark:text-red-400", cancelled: "bg-red-500/15 text-red-600 dark:text-red-400", failed: "bg-red-500/15 text-red-600 dark:text-red-400", sold: "bg-muted text-muted-foreground", confirmed: "bg-sky-500/15 text-sky-700 dark:text-sky-400", shipped: "bg-sky-500/15 text-sky-700 dark:text-sky-400" };
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${map[s] || "bg-muted"}`}>{s}</span>;
};
const Empty = ({ children }) => <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{children}</p>;
const Th = ({ children }) => <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">{children}</th>;
const Td = ({ children }) => <td className="px-3 py-2 text-sm">{children}</td>;

function Stat({ label, value }) {
  return <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-heading text-2xl font-bold">{value}</p></div>;
}

export default function Dashboard({ initialTab = "overview" }) {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadMe = useCallback(async () => {
    try {
      const [m, a] = await Promise.all([apiGet("/api/users/me"), apiGet("/api/analytics/me")]);
      setMe(m.data); setAnalytics(a.data);
    } catch (e) { setLoadError(e.message); }
    finally { setLoading(false); }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on session change
  useEffect(() => { if (session?.user) loadMe(); }, [session?.user?.id, loadMe]); // eslint-disable-line react-hooks/exhaustive-deps

  // Stripe return: verify server-side before showing success.
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const tabParam = sp.get("tab");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial tab from URL
    if (tabParam) setTab(tabParam);
    const sessionId = sp.get("session_id");
    if (sessionId) {
      apiPost("/api/payments/verify", { sessionId })
        .then((j) => { notify.success(j.data.paid ? "Payment confirmed" : "Payment pending", j.data.paid ? "Your order is confirmed with the seller." : "We are still verifying your payment."); loadMe(); })
        .catch((e) => notify.error("Payment verification failed", e.message))
        .finally(() => window.history.replaceState({}, "", "/dashboard?tab=payments"));
    } else if (sp.get("paid") === "0") {
      notify.info("Checkout cancelled", "No charge was made.");
      window.history.replaceState({}, "", "/dashboard?tab=payments");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isPending || loading) return <div className="mx-auto max-w-7xl px-4 py-10"><div className="h-40 animate-pulse rounded-xl bg-muted" role="status" aria-label="Loading dashboard" /></div>;
  if (!session?.user) return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-heading text-2xl font-bold">Please sign in</h1>
      <p className="mt-2 text-muted-foreground">Your dashboard is available after login.</p>
      <Link href="/login?callbackUrl=/dashboard" className={`${btn} mt-5 inline-block`}>Login</Link>
    </div>
  );
  if (loadError) return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-heading text-2xl font-bold">Could not load your dashboard</h1>
      <p className="mt-2 text-sm text-destructive">{loadError}</p>
      <button onClick={() => window.location.reload()} className={`${btnGhost} mt-4`}>Retry</button>
    </div>
  );

  const role = me?.role || "user";
  const isSeller = role === "seller";
  const isApprovedSeller = isSeller && me?.sellerStatus === "approved";
  const isAdmin = role === "admin";

  const nav = [
    ["Overview", "overview"],
    ["My Orders", "orders"],
    ["My Wishlist", "wishlist"],
    ["Payment History", "payments"],
    ["Profile Settings", "profile"],
  ];
  if (isSeller) nav.push(["My Listings", "listings"], ["Add Listing", "add-listing"], ["Sales Orders", "sales"], ["Seller Analytics", "analytics"], ["My Reviews", "reviews"]);
  if (isAdmin) nav.push(["All Users", "admin-users"], ["Seller Applications", "admin-applications"], ["Categories", "admin-categories"], ["Moderate Listings", "admin-listings"], ["All Orders", "admin-orders"], ["All Payments", "admin-payments"], ["Reviews Admin", "admin-reviews"]);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 lg:flex-row">
      <aside className="lg:w-64 lg:shrink-0" aria-label="Dashboard">
        <div className="rounded-2xl border bg-card p-4">
          <div className="flex items-center gap-3">
            {me?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={me.image} alt="" className="size-12 rounded-full object-cover" />
            ) : <span className="grid size-12 place-items-center rounded-full bg-primary/10 font-bold text-primary">{(me?.name || "?")[0]}</span>}
            <div className="min-w-0">
              <p className="truncate font-semibold">{me?.name}</p>
              <p className="truncate text-xs text-muted-foreground">{me?.email}</p>
              <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold capitalize text-primary">{role}{isSeller ? ` · ${me.sellerStatus || "pending"}` : ""}</span>
            </div>
          </div>
          <nav className="mt-4 flex gap-1 overflow-x-auto lg:flex-col" aria-label="Dashboard sections">
            {nav.map(([label, key]) => (
              <button key={key} onClick={() => { setTab(key); router.replace(`/dashboard?tab=${key}`, { scroll: false }); }} aria-current={tab === key ? "page" : undefined}
                className={`whitespace-nowrap rounded-md px-3 py-2 text-left text-sm font-medium ${tab === key ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{label}</button>
            ))}
            <button onClick={async () => { clearTokenCache(); await authClient.signOut(); clearTokenCache(); router.push("/"); router.refresh(); }} className="whitespace-nowrap rounded-md px-3 py-2 text-left text-sm font-medium text-destructive hover:bg-muted">Logout</button>
          </nav>
        </div>
        {isSeller && !isApprovedSeller && (
          <div className="mt-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm" role="status">
            <p className="font-semibold">Seller application {me.sellerStatus || "pending"}</p>
            <p className="mt-1 text-muted-foreground">You can browse and buy as a buyer. Listing tools unlock once an admin approves you.</p>
            <Link href="/become-seller" className="mt-2 inline-block text-primary underline">View application</Link>
          </div>
        )}
        {!isSeller && (
          <div className="mt-4 rounded-2xl border bg-card p-4 text-sm">
            <p className="font-semibold">Sell on Bechedaw</p>
            <p className="mt-1 text-muted-foreground">Apply to become an approved seller.</p>
            <Link href="/become-seller" className="mt-2 inline-block text-primary underline">Become a Seller</Link>
          </div>
        )}
      </aside>

      <section className="min-w-0 flex-1" aria-label={`${tab} panel`}>
        {tab === "overview" && <Overview me={me} analytics={analytics} isApprovedSeller={isApprovedSeller} isAdmin={isAdmin} go={setTab} />}
        {tab === "orders" && <OrdersList endpoint="/api/orders/mine" buyer reload={loadMe} />}
        {tab === "sales" && isApprovedSeller && <OrdersList endpoint="/api/orders/seller" seller reload={loadMe} />}
        {tab === "wishlist" && <Wishlist />}
        {tab === "payments" && <Payments scope={isApprovedSeller ? "sales-toggle" : "mine"} />}
        {tab === "profile" && <Profile me={me} reload={loadMe} />}
        {tab === "listings" && (isApprovedSeller ? <MyListings /> : <SellerLocked me={me} />)}
        {tab === "add-listing" && (isApprovedSeller ? <ListingForm /> : <SellerLocked me={me} />)}
        {tab === "analytics" && isApprovedSeller && <SellerAnalytics analytics={analytics} />}
        {tab === "reviews" && isApprovedSeller && <SellerReviews me={me} />}
        {isAdmin && tab === "admin-users" && <AdminUsers />}
        {isAdmin && tab === "admin-applications" && <AdminApplications />}
        {isAdmin && tab === "admin-categories" && <AdminCategories />}
        {isAdmin && tab === "admin-listings" && <AdminListings />}
        {isAdmin && tab === "admin-orders" && <AdminOrders />}
        {isAdmin && tab === "admin-payments" && <AdminPayments />}
        {isAdmin && tab === "admin-reviews" && <AdminReviews />}
      </section>
    </div>
  );
}

function SellerLocked({ me }) {
  return (
    <Empty>
      <p className="font-semibold text-foreground">Seller tools are locked</p>
      <p className="mt-1">Your seller status is “{me?.sellerStatus || "pending"}”. Approved sellers can create and manage listings.</p>
      <p className="mt-2"><Link href="/become-seller" className="text-primary underline">Check your application</Link></p>
    </Empty>
  );
}

function Overview({ me, analytics, isApprovedSeller, isAdmin, go }) {
  const b = analytics?.buyer || {};
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">Overview</h1>
      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Total orders" value={b.total || 0} />
        <Stat label="Pending orders" value={b.pending || 0} />
        <Stat label="Delivered" value={b.delivered || 0} />
        <Stat label="Total spent" value={bdt(b.spent || 0)} />
      </div>
      <RecentOrders />
      {isApprovedSeller && analytics?.seller && (
        <>
          <h2 className="mt-8 font-heading text-lg font-bold">Seller snapshot</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat label="Total views" value={analytics.seller.totalViews || 0} />
            <Stat label="Approved listings" value={analytics.seller.listingsByStatus?.approved || 0} />
            <Stat label="Pending listings" value={analytics.seller.listingsByStatus?.pending || 0} />
            <Stat label="Rating" value={analytics.seller.avgRating ? `${analytics.seller.avgRating} ★ (${analytics.seller.reviewCount})` : "—"} />
          </div>
          <button onClick={() => go("analytics")} className={`${btnGhost} mt-4`}>Open seller analytics</button>
        </>
      )}
      {isAdmin && analytics?.admin && (
        <>
          <h2 className="mt-8 font-heading text-lg font-bold">Platform snapshot</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat label="Users (by role)" value={Object.entries(analytics.admin.usersByRole).map(([k, v]) => `${k}: ${v}`).join(" · ") || 0} />
            <Stat label="Pending seller apps" value={analytics.admin.pendingSellerApplications} />
            <Stat label="Revenue (paid)" value={bdt(analytics.admin.revenue)} />
            <Stat label="Paid payments" value={analytics.admin.paidPayments} />
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Listings by status: {Object.entries(analytics.admin.listingsByStatus).map(([k, v]) => `${k} ${v}`).join(" · ") || "none"}.
            Popular categories: {analytics.admin.popularCategories.map((c) => `${c.name} (${c.listings})`).join(", ") || "none yet"}.
          </p>
        </>
      )}
    </div>
  );
}

function RecentOrders() {
  const [items, setItems] = useState(null);
  useEffect(() => { apiGet("/api/orders/mine?limit=5").then((j) => setItems(j.data)).catch(() => setItems([])); }, []);
  return (
    <div className="mt-8">
      <h2 className="font-heading text-lg font-bold">Recent purchases</h2>
      {items === null ? <div className="mt-3 h-24 animate-pulse rounded-xl bg-muted" /> : items.length === 0 ? (
        <div className="mt-3"><Empty>No orders yet. <Link href="/listings" className="text-primary underline">Browse listings</Link></Empty></div>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-xl border bg-card">
          <table className="w-full"><thead><tr className="border-b"><Th>Item</Th><Th>Amount</Th><Th>Order</Th><Th>Payment</Th><Th>Date</Th></tr></thead>
            <tbody>{items.map((o) => (
              <tr key={o._id} className="border-b last:border-0">
                <Td>{o.listingTitle}</Td><Td>{bdt(o.amount)}</Td><Td>{badge(o.status)}</Td><Td>{badge(o.paymentStatus)}</Td><Td>{fmtDate(o.createdAt)}</Td>
              </tr>))}</tbody></table>
        </div>
      )}
    </div>
  );
}

function OrdersList({ endpoint, buyer, seller, reload }) {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState("");
  const [reviewFor, setReviewFor] = useState(null);
  const load = useCallback(() => {
    apiGet(`${endpoint}?limit=50`).then((j) => setItems(j.data)).catch((e) => { setErr(e.message); setItems([]); });
  }, [endpoint]);
  useEffect(() => { load(); }, [load]);

  async function act(order, fn, success) {
    try { await fn(); notify.success(success); load(); reload?.(); }
    catch (e) { notify.error("Action failed", e.message); }
  }

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">{seller ? "Sales Orders" : "My Orders"}</h1>
      {err && <p className="mt-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{err}</p>}
      {items === null ? <div className="mt-4 h-40 animate-pulse rounded-xl bg-muted" /> : items.length === 0 ? (
        <div className="mt-4"><Empty>{seller ? "No incoming orders yet." : <>No orders yet. <Link href="/listings" className="text-primary underline">Find something to buy</Link></>}</Empty></div>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((o) => (
            <article key={o._id} className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-start gap-3">
                {o.listingImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={o.listingImage} alt="" className="size-16 rounded-lg object-cover" />
                ) : <span className="grid size-16 place-items-center rounded-lg bg-muted text-xs">Photo</span>}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{o.listingTitle}</p>
                  <p className="text-xs text-muted-foreground">Order #{o._id.slice(-8)} · {fmtDate(o.createdAt)} · {bdt(o.amount)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Ship to: {o.shippingAddress}{o.phone ? ` · ${o.phone}` : ""}</p>
                  <p className="mt-2 flex flex-wrap gap-2">{badge(o.status)}{badge(o.paymentStatus)}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {buyer && o.status === "pending" && o.paymentStatus === "unpaid" && (
                  <button className={btnGhost} onClick={() => act(o, () => apiPatch(`/api/orders/${o._id}/cancel`, {}), "Order cancelled")}>Cancel order</button>
                )}
                {buyer && o.paymentStatus === "unpaid" && o.status !== "cancelled" && (
                  <button className={btn} onClick={() => act(o, async () => {
                    const j = await apiPost("/api/payments/checkout", { orderId: o._id });
                    window.location.href = j.data.url;
                  }, "Redirecting to secure checkout…")}>Pay now</button>
                )}
                {seller && o.status === "confirmed" && o.paymentStatus === "paid" && (
                  <button className={btn} onClick={() => act(o, () => apiPatch(`/api/orders/${o._id}/status`, { status: "shipped" }), "Marked as shipped")}>Mark shipped</button>
                )}
                {buyer && o.status === "shipped" && (
                  <button className={btn} onClick={() => act(o, () => apiPatch(`/api/orders/${o._id}/status`, { status: "delivered" }), "Confirmed delivered — you can now review the seller")}>Confirm delivery</button>
                )}
                {buyer && o.status === "delivered" && (
                  <button className={btnGhost} onClick={() => setReviewFor(o._id)}>Review seller</button>
                )}
              </div>
              {reviewFor === o._id && <ReviewForm orderId={o._id} done={() => { setReviewFor(null); load(); }} />}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewForm({ orderId, done }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  async function submit(e) {
    e.preventDefault();
    try { await apiPost("/api/reviews", { orderId, rating, comment }); notify.success("Review submitted. Thank you!"); done(); }
    catch (err) { notify.error("Could not submit review", err.message); }
  }
  return (
    <form onSubmit={submit} className="mt-3 space-y-2 rounded-lg border bg-muted/40 p-3">
      <label className="block text-sm font-medium">Rating (1–5)
        <select value={rating} onChange={(e) => setRating(+e.target.value)} className={`${inCls} mt-1`}>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
        </select></label>
      <label className="block text-sm font-medium">Comment
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} maxLength={1000} className="mt-1 w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none" placeholder="How was the item and seller?" /></label>
      <button className={btn}>Submit review</button>
    </form>
  );
}

function Wishlist() {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { apiGet("/api/wishlist").then((j) => setItems(j.data)).catch((e) => { setErr(e.message); setItems([]); }); }, []);
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">My Wishlist</h1>
      {err && <p className="mt-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{err}</p>}
      {items === null ? <div className="mt-4 h-40 animate-pulse rounded-xl bg-muted" /> : items.length === 0 ? (
        <div className="mt-4"><Empty>Nothing saved yet. Tap the heart on any listing to save it here.</Empty></div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{items.map((l) => <ListingCard key={l._id} listing={l} inWishlist />)}</div>
      )}
    </div>
  );
}

function Payments({ scope }) {
  const [items, setItems] = useState(null);
  const [mode, setMode] = useState("mine");
  const [err, setErr] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset to loading state before refetch
    setItems(null);
    apiGet(`/api/payments/mine?limit=50${mode === "sales" ? "&scope=sales" : ""}`)
      .then((j) => setItems(j.data)).catch((e) => { setErr(e.message); setItems([]); });
  }, [mode]);
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">Payment History</h1>
      {scope === "sales-toggle" && (
        <div className="mt-3 flex gap-2" role="group" aria-label="Payment scope">
          <button onClick={() => setMode("mine")} className={mode === "mine" ? btn : btnGhost}>My purchases</button>
          <button onClick={() => setMode("sales")} className={mode === "sales" ? btn : btnGhost}>My sales</button>
        </div>
      )}
      {err && <p className="mt-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{err}</p>}
      {items === null ? <div className="mt-4 h-40 animate-pulse rounded-xl bg-muted" /> : items.length === 0 ? (
        <div className="mt-4"><Empty>No payment records yet. Completed Stripe checkouts will appear here.</Empty></div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border bg-card">
          <table className="w-full"><thead><tr className="border-b"><Th>Transaction</Th><Th>Order</Th><Th>Amount</Th><Th>Method</Th><Th>Status</Th><Th>Date</Th></tr></thead>
            <tbody>{items.map((p) => (
              <tr key={p._id} className="border-b last:border-0">
                <Td><span className="font-mono text-xs">{p.transactionId}</span></Td><Td><Link className="text-primary hover:underline" href={`/listings/${p.orderId}`}>#{String(p.orderId).slice(-8)}</Link></Td>
                <Td>{bdt(p.amount)}</Td><Td className="capitalize">{p.method}</Td><Td>{badge(p.status)}</Td><Td>{fmtDate(p.createdAt)}</Td>
              </tr>))}</tbody></table>
        </div>
      )}
    </div>
  );
}

function Profile({ me, reload }) {
  const [f, setF] = useState({ name: me?.name || "", phone: me?.phone || "", address: me?.address || "", businessName: me?.businessName || "", businessDescription: me?.businessDescription || "", image: me?.image || "" });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true);
    try {
      const body = { ...f };
      if (file) body.image = await uploadImage(file);
      await apiPatch("/api/users/me", body);
      notify.success("Profile updated"); reload();
    } catch (err) { notify.error("Update failed", err.message); }
    finally { setBusy(false); }
  }
  const field = (id, label, props = {}) => (
    <div><label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={id} className={inCls} value={f[id]} onChange={(e) => setF({ ...f, [id]: e.target.value })} {...props} /></div>
  );
  return (
    <div className="max-w-xl">
      <h1 className="font-heading text-2xl font-bold">Profile Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">Email: {me?.email} · Role: <span className="capitalize">{me?.role}</span>{me?.role === "seller" ? ` · ${me.sellerStatus || "pending"}` : ""}</p>
      <form onSubmit={submit} className="mt-5 space-y-4 rounded-2xl border bg-card p-6">
        {field("name", "Full name", { required: true })}
        {field("phone", "Phone")}
        {field("address", "Address")}
        {me?.role === "seller" && <>{field("businessName", "Business name")}<div><label htmlFor="businessDescription" className="mb-1 block text-sm font-medium">Business description</label><textarea id="businessDescription" rows={3} className="w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none" value={f.businessDescription} onChange={(e) => setF({ ...f, businessDescription: e.target.value })} /></div></>}
        <div><label htmlFor="avatar" className="mb-1 block text-sm font-medium">Profile image</label>
          <input id="avatar" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" /></div>
        <button disabled={busy} className={btn}>{busy ? "Saving…" : "Save Changes"}</button>
      </form>
    </div>
  );
}

function ListingForm({ existing, done }) {
  const [cats, setCats] = useState([]);
  const [images, setImages] = useState(existing?.images || []);
  const [f, setF] = useState({
    title: existing?.title || "", description: existing?.description || "", price: existing?.price || "",
    categoryId: existing?.categoryId || "", condition: existing?.condition || "used", location: existing?.location || "",
  });
  const [busy, setBusy] = useState(false);
  useEffect(() => { apiGet("/api/categories", { auth: false }).then((j) => setCats(j.data)).catch(() => {}); }, []);

  async function onFiles(e) {
    const files = [...(e.target.files || [])];
    for (const file of files.slice(0, 8 - images.length)) {
      try { const url = await uploadImage(file); setImages((x) => [...x, url]); }
      catch (err) { notify.error("Image upload failed", err.message); }
    }
  }
  async function submit(e) {
    e.preventDefault(); setBusy(true);
    try {
      const body = { ...f, price: Number(f.price), images };
      if (existing) await apiPatch(`/api/listings/${existing._id}`, body);
      else await apiPost("/api/listings", body);
      notify.success("Listing saved", existing ? "Material changes were sent back for moderation." : "Your listing is pending admin moderation and is not public yet.");
      done?.();
    } catch (err) { notify.error("Could not save listing", err.message); }
    finally { setBusy(false); }
  }
  const field = (id, label, props = {}) => (
    <div><label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={id} className={inCls} value={f[id]} onChange={(e) => setF({ ...f, [id]: e.target.value })} {...props} /></div>
  );
  return (
    <form onSubmit={submit} className="max-w-2xl space-y-4 rounded-2xl border bg-card p-6">
      <h1 className="font-heading text-xl font-bold">{existing ? "Edit Listing" : "Add Listing"}</h1>
      {field("title", "Title *", { required: true, maxLength: 150 })}
      <div><label htmlFor="description" className="mb-1 block text-sm font-medium">Description *</label>
        <textarea id="description" required rows={5} className="w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        {field("price", "Price (BDT) *", { required: true, type: "number", min: "1", step: "0.01" })}
        {field("location", "Location *", { required: true })}
        <div><label htmlFor="categoryId" className="mb-1 block text-sm font-medium">Category *</label>
          <select id="categoryId" required className={inCls} value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}>
            <option value="">Select category</option>{cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select></div>
        <div><label htmlFor="condition" className="mb-1 block text-sm font-medium">Condition *</label>
          <select id="condition" className={inCls} value={f.condition} onChange={(e) => setF({ ...f, condition: e.target.value })}>
            {Object.entries(CONDITION_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
      </div>
      <div>
        <label htmlFor="limgs" className="mb-1 block text-sm font-medium">Images * (1–8)</label>
        <input id="limgs" type="file" accept="image/*" multiple onChange={onFiles} className="text-sm" />
        {images.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {images.map((src, i) => (
              <span key={i} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="size-20 rounded-lg border object-cover" />
                <button type="button" aria-label="Remove image" onClick={() => setImages(images.filter((_, x) => x !== i))} className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-destructive text-[10px] text-white">✕</button>
              </span>
            ))}
          </div>
        )}
      </div>
      <button disabled={busy || !images.length} className={btn}>{busy ? "Saving…" : existing ? "Save Changes" : "Submit for Moderation"}</button>
      {existing && <button type="button" onClick={done} className={`${btnGhost} ml-2`}>Cancel</button>}
    </form>
  );
}

function MyListings() {
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => apiGet("/api/listings/seller/mine?limit=100").then((j) => setItems(j.data)).catch((e) => { setErr(e.message); setItems([]); }), []);
  useEffect(() => { load(); }, [load]);
  if (editing) return <ListingForm existing={editing} done={() => { setEditing(null); load(); }} />;
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">My Listings</h1>
      {err && <p className="mt-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{err}</p>}
      {items === null ? <div className="mt-4 h-40 animate-pulse rounded-xl bg-muted" /> : items.length === 0 ? (
        <div className="mt-4"><Empty>No listings yet. <Link href="/dashboard?tab=add-listing" className="text-primary underline">Add your first listing</Link></Empty></div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border bg-card">
          <table className="w-full"><thead><tr className="border-b"><Th>Listing</Th><Th>Price</Th><Th>Status</Th><Th>Views</Th><Th>Updated</Th><Th>Actions</Th></tr></thead>
            <tbody>{items.map((l) => (
              <tr key={l._id} className="border-b last:border-0">
                <Td><span className="font-medium">{l.title}</span>{l.moderationReason ? <span className="block text-xs text-muted-foreground">Note: {l.moderationReason}</span> : null}</Td>
                <Td>{bdt(l.price)}</Td><Td>{badge(l.status)}</Td><Td>{l.views || 0}</Td><Td>{fmtDate(l.updatedAt)}</Td>
                <Td><span className="flex gap-2">
                  <button className={btnGhost} onClick={() => setEditing(l)}>Edit</button>
                  <button className={`${btnGhost} text-destructive`} onClick={async () => { if (!confirm(`Delete “${l.title}”?`)) return; try { await apiDelete(`/api/listings/${l._id}`); notify.success("Listing deleted"); load(); } catch (e2) { notify.error("Delete failed", e2.message); } }}>Delete</button>
                </span></Td>
              </tr>))}</tbody></table>
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Pending listings are visible only to you and admins until approved. Editing an approved listing sends it back for moderation.</p>
    </div>
  );
}

function SellerAnalytics({ analytics }) {
  const s = analytics?.seller;
  if (!s) return <Empty>Seller analytics are not available yet.</Empty>;
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">Seller Analytics</h1>
      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Total views" value={s.totalViews || 0} />
        <Stat label="Average rating" value={s.avgRating ? `${s.avgRating} ★` : "—"} />
        <Stat label="Reviews" value={s.reviewCount || 0} />
        <Stat label="Revenue this period (paid)" value={bdt((s.monthlyRevenue || []).reduce((a, x) => a + (x.revenue || 0), 0))} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Listings by status</h2>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
            {Object.entries(s.listingsByStatus).map(([k, v]) => <li key={k} className="flex justify-between"><span className="capitalize">{k}</span><b className="text-foreground">{v}</b></li>)}
            {!Object.keys(s.listingsByStatus).length && <li>No listings yet.</li>}
          </ul>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Monthly revenue (BDT)</h2>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
            {(s.monthlyRevenue || []).map((m) => <li key={m._id} className="flex justify-between"><span>{m._id}</span><span>{bdt(m.revenue)} · {m.orders} orders</span></li>)}
            {!(s.monthlyRevenue || []).length && <li>No paid sales yet.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

function SellerReviews({ me }) {
  const [data, setData] = useState(null);
  useEffect(() => { apiGet(`/api/reviews/seller/${me?._id}`).then((j) => setData(j.data)).catch(() => setData({ reviews: [], avgRating: null, reviewCount: 0 })); }, [me?._id]);
  if (!data) return <div className="h-32 animate-pulse rounded-xl bg-muted" />;
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">My Reviews</h1>
      <p className="mt-2 text-sm text-muted-foreground">Average: <b className="text-foreground">{data.avgRating ?? "—"}</b> · {data.reviewCount} review(s)</p>
      <div className="mt-4 space-y-3">
        {data.reviews.map((rv) => (
          <article key={rv._id} className="rounded-xl border bg-card p-4">
            <p className="font-semibold">{"★".repeat(rv.rating)}{"☆".repeat(5 - rv.rating)}</p>
            <p className="mt-1 text-sm text-muted-foreground">{rv.comment || "No comment"}</p>
            <p className="mt-1 text-xs text-muted-foreground">{fmtDate(rv.createdAt)}</p>
          </article>
        ))}
        {!data.reviews.length && <Empty>No reviews yet — they appear after delivered orders.</Empty>}
      </div>
    </div>
  );
}

// ---------------- Admin ----------------
function AdminUsers() {
  const [items, setItems] = useState(null);
  const [search, setSearch] = useState("");
  const load = useCallback(() => {
    apiGet(`/api/admin/users?limit=50${search ? `&search=${encodeURIComponent(search)}` : ""}`).then((j) => setItems(j.data)).catch(() => setItems([]));
  }, [search]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);
  async function patch(id, body, msg) {
    try { await apiPatch(`/api/admin/users/${id}`, body); notify.success(msg); load(); }
    catch (e) { notify.error("Update failed", e.message); }
  }
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">All Users</h1>
      <input aria-label="Search users" className={`${inCls} mt-4 max-w-sm`} placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
      {items === null ? <div className="mt-4 h-32 animate-pulse rounded-xl bg-muted" /> : (
        <div className="mt-4 overflow-x-auto rounded-xl border bg-card">
          <table className="w-full"><thead><tr className="border-b"><Th>User</Th><Th>Role</Th><Th>Seller status</Th><Th>Banned</Th><Th>Joined</Th><Th>Actions</Th></tr></thead>
            <tbody>{items.map((u) => (
              <tr key={u._id} className="border-b last:border-0">
                <Td><span className="font-medium">{u.name}</span><span className="block text-xs text-muted-foreground">{u.email}</span></Td>
                <Td className="capitalize">{u.role}</Td><Td>{u.sellerStatus || "—"}</Td><Td>{u.isBanned ? "Yes" : "No"}</Td><Td>{fmtDate(u.createdAt)}</Td>
                <Td><span className="flex flex-wrap gap-1.5">
                  <button className={btnGhost} onClick={() => { if (confirm(`${u.isBanned ? "Unban" : "Ban"} ${u.name}?`)) patch(u._id, { isBanned: !u.isBanned }, u.isBanned ? "User unbanned" : "User banned"); }}>{u.isBanned ? "Unban" : "Ban"}</button>
                  {u.role !== "seller" && <button className={btnGhost} onClick={() => patch(u._id, { role: "seller" }, "Promoted to approved seller")}>Make seller</button>}
                  {u.role !== "user" && <button className={btnGhost} onClick={() => patch(u._id, { role: "user" }, "Demoted to buyer")}>Make buyer</button>}
                  {u.role !== "admin" && <button className={`${btnGhost} text-destructive`} onClick={() => { if (confirm(`Make ${u.name} an ADMIN? This grants full platform control.`)) patch(u._id, { role: "admin" }, "Promoted to admin"); }}>Make admin</button>}
                </span></Td>
              </tr>))}</tbody></table>
          {!items.length && <p className="p-6 text-center text-sm text-muted-foreground">No users found.</p>}
        </div>
      )}
    </div>
  );
}

function AdminApplications() {
  const [items, setItems] = useState(null);
  const load = useCallback(() => apiGet("/api/admin/seller-applications?limit=50").then((j) => setItems(j.data)).catch(() => setItems([])), []);
  useEffect(() => { load(); }, [load]);
  async function decide(id, decision) {
    const reason = decision === "rejected" ? prompt("Reason for rejection (optional):") || "" : "";
    try { await apiPatch(`/api/admin/seller-applications/${id}`, { decision, reason }); notify.success(`Application ${decision}`); load(); }
    catch (e) { notify.error("Decision failed", e.message); }
  }
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">Seller Applications</h1>
      {items === null ? <div className="mt-4 h-32 animate-pulse rounded-xl bg-muted" /> : items.length === 0 ? <div className="mt-4"><Empty>No seller applications yet.</Empty></div> : (
        <div className="mt-4 space-y-3">
          {items.map((a) => (
            <article key={a._id} className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{a.businessName}</p>
                  <p className="text-xs text-muted-foreground">{a.applicant?.name} · {a.applicant?.email} · {fmtDate(a.createdAt)}</p>
                </div>
                {badge(a.status)}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{a.businessDescription}</p>
              {a.reviewReason && <p className="mt-1 text-sm">Note: {a.reviewReason}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {a.status === "pending" && <>
                  <button className={btn} onClick={() => decide(a._id, "approved")}>Approve</button>
                  <button className={`${btnGhost} text-destructive`} onClick={() => decide(a._id, "rejected")}>Reject</button>
                </>}
              </div>
              <AdminDocLink id={a._id} hasDoc={Boolean(a.documentId)} />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminDocLink({ id, hasDoc }) {
  const [url, setUrl] = useState("");
  if (!hasDoc) return null;
  if (!url) return <button className="mt-2 text-sm text-primary underline" onClick={async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/seller-applications/${id}/document`, { headers: { Authorization: `Bearer ${await authClient.token().then((r) => r?.data?.token).catch(() => "")}` } });
      if (!res.ok) throw new Error("Could not load document (sign in as admin).");
      setUrl(URL.createObjectURL(await res.blob()));
    } catch (e) { notify.error("Document", e.message); }
  }}>Load private document</button>;
  return <p className="mt-2 text-sm"><a className="text-primary underline" href={url} target="_blank" rel="noreferrer">Open document</a></p>;
}

function AdminCategories() {
  const [cats, setCats] = useState(null);
  const [f, setF] = useState({ name: "", description: "", image: "" });
  const load = useCallback(() => apiGet("/api/categories?all=1").then((j) => setCats(j.data)).catch(() => setCats([])), []);
  useEffect(() => { load(); }, [load]);
  async function create(e) {
    e.preventDefault();
    try { await apiPost("/api/categories", f); notify.success("Category created"); setF({ name: "", description: "", image: "" }); load(); }
    catch (err) { notify.error("Create failed", err.message); }
  }
  async function patch(id, body) { try { await apiPatch(`/api/categories/${id}`, body); load(); } catch (e) { notify.error("Update failed", e.message); } }
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">Categories</h1>
      <form onSubmit={create} className="mt-4 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-4">
        <input aria-label="Category name" required className={inCls} placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input aria-label="Description" className={inCls} placeholder="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <input aria-label="Image URL" className={inCls} placeholder="Image URL (optional)" value={f.image} onChange={(e) => setF({ ...f, image: e.target.value })} />
        <button className={btn}>Add Category</button>
      </form>
      {cats === null ? <div className="mt-4 h-24 animate-pulse rounded-xl bg-muted" /> : (
        <div className="mt-4 space-y-2">
          {cats.map((c) => (
            <div key={c._id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
              <span className="font-medium">{c.name}</span>
              <span className="text-xs text-muted-foreground">{c.isActive === false ? "Inactive" : "Active"}</span>
              <span className="ml-auto flex gap-2">
                <button className={btnGhost} onClick={() => patch(c._id, { isActive: c.isActive === false })}>{c.isActive === false ? "Activate" : "Deactivate"}</button>
                <button className={`${btnGhost} text-destructive`} onClick={async () => { if (!confirm(`Delete category ${c.name}?`)) return; try { await apiDelete(`/api/categories/${c._id}`); load(); } catch (e) { notify.error("Delete failed", e.message); } }}>Delete</button>
              </span>
            </div>
          ))}
          {!cats.length && <Empty>No categories yet.</Empty>}
        </div>
      )}
    </div>
  );
}

function AdminListings() {
  const [items, setItems] = useState(null);
  const [status, setStatus] = useState("");
  const load = useCallback(() => apiGet(`/api/admin/listings?limit=50${status ? `&status=${status}` : ""}`).then((j) => setItems(j.data)).catch(() => setItems([])), [status]);
  useEffect(() => { load(); }, [load]);
  async function moderate(id, decision) {
    const reason = decision === "rejected" ? prompt("Reason for rejection (shown to seller):") || "" : "";
    try { await apiPatch(`/api/admin/listings/${id}/moderate`, { decision, reason }); notify.success(`Listing ${decision}`); load(); }
    catch (e) { notify.error("Moderation failed", e.message); }
  }
  async function feature(l) {
    try { await apiPatch(`/api/admin/listings/${l._id}/feature`, { isFeatured: !l.isFeatured }); load(); }
    catch (e) { notify.error("Update failed", e.message); }
  }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-heading text-2xl font-bold">Moderate Listings</h1>
        <select aria-label="Filter by status" className={`${inCls} max-w-44`} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="sold">Sold</option>
        </select>
      </div>
      {items === null ? <div className="mt-4 h-32 animate-pulse rounded-xl bg-muted" /> : items.length === 0 ? <div className="mt-4"><Empty>No listings with this status.</Empty></div> : (
        <div className="mt-4 space-y-3">
          {items.map((l) => (
            <article key={l._id} className="flex flex-wrap gap-3 rounded-xl border bg-card p-4">
              {l.images?.[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={l.images[0]} alt="" className="size-20 rounded-lg object-cover" />
              ) : <span className="grid size-20 place-items-center rounded-lg bg-muted text-xs">Photo</span>}
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{l.title} {badge(l.status)} {l.isFeatured && badge("featured")}</p>
                <p className="text-xs text-muted-foreground">{bdt(l.price)} · {CONDITION_LABEL[l.condition] || l.condition} · {l.location} · by {l.seller?.name || "seller"} · {fmtDate(l.createdAt)}</p>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{l.description}</p>
                {l.moderationReason && <p className="mt-1 text-xs">Moderation note: {l.moderationReason}</p>}
                <div className="mt-2 flex flex-wrap gap-2">
                  <Link href={`/listings/${l._id}`} className={btnGhost}>View</Link>
                  {l.status === "pending" && <><button className={btn} onClick={() => moderate(l._id, "approved")}>Approve</button><button className={`${btnGhost} text-destructive`} onClick={() => moderate(l._id, "rejected")}>Reject</button></>}
                  {l.status === "approved" && <button className={btnGhost} onClick={() => feature(l)}>{l.isFeatured ? "Unfeature" : "Feature"}</button>}
                  {l.status !== "rejected" && <button className={`${btnGhost} text-destructive`} onClick={() => moderate(l._id, "rejected")}>Reject / remove</button>}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminOrders() {
  const [items, setItems] = useState(null);
  useEffect(() => { apiGet("/api/admin/orders?limit=50").then((j) => setItems(j.data)).catch(() => setItems([])); }, []);
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">All Orders</h1>
      {items === null ? <div className="mt-4 h-32 animate-pulse rounded-xl bg-muted" /> : items.length === 0 ? <div className="mt-4"><Empty>No orders yet.</Empty></div> : (
        <div className="mt-4 overflow-x-auto rounded-xl border bg-card">
          <table className="w-full"><thead><tr className="border-b"><Th>Item</Th><Th>Amount</Th><Th>Order</Th><Th>Payment</Th><Th>Date</Th></tr></thead>
            <tbody>{items.map((o) => (
              <tr key={o._id} className="border-b last:border-0"><Td>{o.listingTitle}</Td><Td>{bdt(o.amount)}</Td><Td>{badge(o.status)}</Td><Td>{badge(o.paymentStatus)}</Td><Td>{fmtDate(o.createdAt)}</Td></tr>
            ))}</tbody></table>
        </div>
      )}
    </div>
  );
}

function AdminPayments() {
  const [items, setItems] = useState(null);
  useEffect(() => { apiGet("/api/admin/payments?limit=50").then((j) => setItems(j.data)).catch(() => setItems([])); }, []);
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">All Payments</h1>
      {items === null ? <div className="mt-4 h-32 animate-pulse rounded-xl bg-muted" /> : items.length === 0 ? <div className="mt-4"><Empty>No payments recorded yet.</Empty></div> : (
        <div className="mt-4 overflow-x-auto rounded-xl border bg-card">
          <table className="w-full"><thead><tr className="border-b"><Th>Transaction</Th><Th>Amount</Th><Th>Method</Th><Th>Status</Th><Th>Date</Th></tr></thead>
            <tbody>{items.map((p) => (
              <tr key={p._id} className="border-b last:border-0"><Td><span className="font-mono text-xs">{p.transactionId}</span></Td><Td>{bdt(p.amount)}</Td><Td className="capitalize">{p.method}</Td><Td>{badge(p.status)}</Td><Td>{fmtDate(p.createdAt)}</Td></tr>
            ))}</tbody></table>
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Payments are only marked paid after server-side Stripe verification — never manually.</p>
    </div>
  );
}

function AdminReviews() {
  const [items, setItems] = useState(null);
  const load = useCallback(() => apiGet("/api/admin/reviews?limit=50").then((j) => setItems(j.data)).catch(() => setItems([])), []);
  useEffect(() => { load(); }, [load]);
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold">Reviews Moderation</h1>
      {items === null ? <div className="mt-4 h-32 animate-pulse rounded-xl bg-muted" /> : items.length === 0 ? <div className="mt-4"><Empty>No reviews yet.</Empty></div> : (
        <div className="mt-4 space-y-3">
          {items.map((rv) => (
            <article key={rv._id} className="rounded-xl border bg-card p-4">
              <p className="font-semibold">{"★".repeat(rv.rating)}{"☆".repeat(5 - rv.rating)} <span className="text-xs font-normal text-muted-foreground">· seller {String(rv.sellerId).slice(-6)} · {fmtDate(rv.createdAt)}</span></p>
              <p className="mt-1 text-sm text-muted-foreground">{rv.comment || "No comment"}</p>
              <button className={`${btnGhost} mt-2 text-destructive`} onClick={async () => { if (!confirm("Delete this review?")) return; try { await apiDelete(`/api/admin/reviews/${rv._id}`); notify.success("Review deleted"); load(); } catch (e) { notify.error("Delete failed", e.message); } }}>Delete review</button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
