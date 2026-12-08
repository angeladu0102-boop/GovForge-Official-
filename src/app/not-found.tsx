// Styled 404 (also shown for another organization's tool). Visual only: same content Next.js would show.
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page-main flex min-h-screen flex-col items-start justify-center">
      <p className="label text-moss">404</p>
      <h1 className="page-title mt-1">This page could not be found.</h1>
      <Link href="/" className="btn-secondary mt-6">Back to the register</Link>
    </main>
  );
}
