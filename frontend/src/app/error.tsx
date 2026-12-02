"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="page">
      <h1>Something went wrong</h1>
      <p className="muted">An unexpected error occurred. You can try again.</p>
      <button className="primary" onClick={reset}>Try again</button>
    </main>
  );
}
