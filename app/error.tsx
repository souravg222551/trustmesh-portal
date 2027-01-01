'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-5xl px-5 py-16">
      <h1 className="text-4xl font-extrabold tracking-tight">TrustMesh is not available right now</h1>
      <p className="mt-4 text-lg text-muted">The registry did not respond. Try again in a few minutes.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button onClick={reset} className="btn">Try again</button>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="btn-plain">Go to the home page</a>
      </div>
    </main>
  );
}
