'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 text-center text-white" style={{ background: '#0a0f1e' }}>
      <div>
        <h1 className="text-2xl font-bold mb-2">TrustMesh is not available right now</h1>
        <p className="text-gray-400 mb-6">Please try again in a few minutes.</p>
        <button onClick={reset} className="px-6 py-3 rounded-xl font-semibold text-sm bg-blue-600 hover:bg-blue-500">
          Try again
        </button>
      </div>
    </main>
  );
}
