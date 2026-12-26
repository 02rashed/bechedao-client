"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function Footer() {
  const [year, setYear] = useState(2026);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- year only known on client
  useEffect(() => { setYear(new Date().getFullYear()); }, []);
  return (
    <footer className="border-t bg-muted/40">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="flex items-center gap-2 font-heading text-lg font-bold">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">B</span>
            Bechedaw.com
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Bangladesh&apos;s community marketplace for pre-owned goods — verified sellers, moderated listings and secure checkout.
          </p>
        </div>
        <nav aria-label="Marketplace">
          <p className="text-sm font-semibold">Marketplace</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li><Link className="hover:text-foreground" href="/listings">Browse Listings</Link></li>
            <li><Link className="hover:text-foreground" href="/categories">Categories</Link></li>
            <li><Link className="hover:text-foreground" href="/become-seller">Become a Seller</Link></li>
            <li><Link className="hover:text-foreground" href="/register">Create Account</Link></li>
          </ul>
        </nav>
        <nav aria-label="Company">
          <p className="text-sm font-semibold">Company</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li><Link className="hover:text-foreground" href="/about">About Us</Link></li>
            <li><Link className="hover:text-foreground" href="/contact">Contact</Link></li>
            <li><Link className="hover:text-foreground" href="/dashboard">Dashboard</Link></li>
          </ul>
        </nav>
        <div>
          <p className="text-sm font-semibold">Stay in the loop</p>
          <p className="mt-3 text-sm text-muted-foreground">New listings and seller stories — newsletter signup coming soon.</p>
          <div className="mt-3 flex gap-2" aria-label="Social links">
            <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="Bechedaw on X" className="grid size-9 place-items-center rounded-md border hover:bg-muted">
              <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true"><path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.59l5.24 6.93zm-1.29 19.5h2.04L6.49 3.24H4.3z"/></svg>
            </a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Bechedaw on Facebook" className="grid size-9 place-items-center rounded-md border hover:bg-muted">
              <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true"><path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4h-3V12h3V9.4C10.1 6.9 11.8 5 14.4 5c1.2 0 2.4.2 2.4.2v2.7h-1.4c-1.3 0-1.7.8-1.7 1.7V12h2.9l-.5 3.5h-2.4v8.4A12 12 0 0 0 24 12z"/></svg>
            </a>
          </div>
        </div>
      </div>
      <div className="border-t py-4 text-center text-xs text-muted-foreground">
        © {year} Bechedaw.com — Community Buy &amp; Sell Marketplace. All rights reserved.
      </div>
    </footer>
  );
}
