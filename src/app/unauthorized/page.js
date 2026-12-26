import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-heading text-6xl font-bold text-primary">403</p>
      <h1 className="mt-3 font-heading text-2xl font-bold">Unauthorized access</h1>
      <p className="mt-2 text-muted-foreground">You don&apos;t have permission to view this page — or you need to sign in first.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/login" className="rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Login</Link>
        <Link href="/" className="rounded-md border px-5 py-3 text-sm font-semibold">Back to Marketplace</Link>
      </div>
    </div>
  );
}
