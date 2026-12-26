import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="font-heading text-4xl font-bold">About Bechedaw.com</h1>
      <p className="mt-4 leading-relaxed text-muted-foreground">
        Bechedaw.com is a community buy-and-sell marketplace for pre-owned goods in Bangladesh. Instead of scattered
        social-media posts that are hard to search and easy to lose, Bechedaw gives every item a structured listing —
        title, photos, condition, location and a fair price — backed by verified sellers and admin moderation.
      </p>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {[
          ["Verified sellers", "Anyone can register to buy instantly. Selling requires an application with business details and an NID document, reviewed and approved by a platform admin before listings can be published."],
          ["Moderated listings", "New listings stay hidden until an admin approves them. That keeps fraudulent or prohibited items out of the marketplace."],
          ["Secure checkout", "Payments run through Stripe checkout and are verified server-side before an order is marked paid — sellers only ship confirmed, paid orders."],
          ["Community reviews", "After a delivered order, buyers can leave one review per purchase, building a public reputation record for sellers."],
        ].map(([t, d]) => (
          <section key={t} className="rounded-xl border bg-card p-6">
            <h2 className="font-heading text-lg font-bold">{t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
          </section>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/listings" className="rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Explore Listings</Link>
        <Link href="/become-seller" className="rounded-md border px-5 py-3 text-sm font-semibold">Become a Seller</Link>
      </div>
    </div>
  );
}
