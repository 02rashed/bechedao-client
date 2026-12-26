"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient, useSession } from "@/lib/auth-client";
import { apiGet, clearTokenCache } from "@/lib/api";
import { notify } from "@/lib/toast";

const links = [
  ["Home", "/"],
  ["Browse Listings", "/listings"],
  ["Categories", "/categories"],
  ["About Us", "/about"],
  ["Contact", "/contact"],
];

function initials(name = "?") {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

export default function Navbar() {
  const { data: session } = useSession();
  const [me, setMe] = useState(null);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clear cached profile on sign-out
    if (!session?.user) { setMe(null); return; }
    apiGet("/api/users/me").then((j) => setMe(j.data)).catch(() => setMe(null));
  }, [session?.user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const role = me?.role || session?.user?.role || "user";
  const user = me || session?.user;

  async function logout() {
    clearTokenCache();
    await authClient.signOut();
    clearTokenCache();
    setMe(null);
    notify.info("Signed out", "See you again soon.");
    router.push("/");
    router.refresh();
  }

  function submitSearch(e) {
    e.preventDefault();
    router.push(q.trim() ? `/listings?search=${encodeURIComponent(q.trim())}` : "/listings");
    setMenu(false);
  }

  const ddLink = "block px-4 py-2 text-sm hover:bg-muted";
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
        <Link href="/" className="flex items-center gap-2 font-heading text-xl font-bold tracking-tight">
          <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">B</span>
          Bechedaw<span className="text-primary">.com</span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Primary">
          {links.map(([label, href]) => (
            <Link key={href} href={href}
              className={`rounded-md px-3 py-2 text-sm font-medium hover:bg-muted ${pathname === href ? "text-primary" : "text-muted-foreground"}`}>
              {label}
            </Link>
          ))}
        </nav>

        <form onSubmit={submitSearch} className="ml-auto hidden max-w-xs flex-1 items-center md:flex" role="search">
          <label className="sr-only" htmlFor="nav-search">Search listings</label>
          <input id="nav-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search phones, furniture…"
            className="h-9 w-full rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40" />
        </form>

        {session?.user ? (
          <div className="relative ml-auto md:ml-0">
            <button onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}
              className="flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 hover:bg-muted">
              {user?.image || user?.profileImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.image || user.profileImage} alt="" className="size-8 rounded-full object-cover" />
              ) : (
                <span className="grid size-8 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{initials(user?.name)}</span>
              )}
              <span className="hidden max-w-28 truncate text-sm font-medium sm:block">{user?.name}</span>
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold capitalize text-primary">{role}</span>
            </button>
            {open && (
              <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border bg-popover shadow-lg" onBlur={() => setOpen(false)}>
                <div className="border-b px-4 py-3">
                  <p className="truncate text-sm font-semibold">{user?.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                  {role === "seller" && <p className="mt-1 text-xs text-muted-foreground">Seller status: <b className="capitalize">{me?.sellerStatus || "pending"}</b></p>}
                </div>
                <Link href="/dashboard" className={ddLink} onClick={() => setOpen(false)}>Dashboard</Link>
                {role === "seller" && <Link href="/dashboard?tab=listings" className={ddLink} onClick={() => setOpen(false)}>My Listings</Link>}
                <Link href="/dashboard?tab=orders" className={ddLink} onClick={() => setOpen(false)}>My Orders</Link>
                <Link href="/dashboard?tab=profile" className={ddLink} onClick={() => setOpen(false)}>Profile Settings</Link>
                {role !== "seller" && <Link href="/become-seller" className={ddLink} onClick={() => setOpen(false)}>Become a Seller</Link>}
                <button onClick={logout} className={`${ddLink} w-full text-left text-destructive`}>Logout</button>
              </div>
            )}
          </div>
        ) : (
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <Link href="/login" className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted">Login</Link>
            <Link href="/register" className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/85">Register</Link>
          </div>
        )}

        <button className="rounded-md border px-2.5 py-1.5 text-sm lg:hidden" aria-label="Toggle menu" aria-expanded={menu}
          onClick={() => setMenu((v) => !v)}>Menu</button>
      </div>

      {menu && (
        <nav className="border-t px-4 py-3 lg:hidden" aria-label="Mobile">
          <form onSubmit={submitSearch} className="mb-3 flex gap-2 md:hidden" role="search">
            <label className="sr-only" htmlFor="m-search">Search listings</label>
            <input id="m-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search listings…"
              className="h-9 flex-1 rounded-md border bg-transparent px-3 text-sm outline-none" />
            <button className="rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground">Search</button>
          </form>
          {links.map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setMenu(false)} className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-muted">{label}</Link>
          ))}
          {!session?.user && <Link href="/become-seller" onClick={() => setMenu(false)} className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-muted">Become a Seller</Link>}
        </nav>
      )}
    </header>
  );
}
