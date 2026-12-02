import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <h1>Page not found</h1>
      <p className="muted">The page you are looking for does not exist.</p>
      <Link href="/">
        <button className="primary">Go to the start page</button>
      </Link>
    </main>
  );
}
