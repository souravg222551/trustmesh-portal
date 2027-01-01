'use client';

import Link from 'next/link';
import { Show, SignInButton, UserButton } from '@clerk/nextjs';

export default function SiteHeader() {
  return (
    <header className="no-print border-b border-line bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3">
        {/* A normal link, not <Link>: it also clears a finished check on the home page. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="text-xl font-extrabold tracking-tight text-teal">TrustMesh</a>
        <nav className="flex items-center gap-5 text-sm font-medium">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/#how" className="hidden hover:text-teal hover:underline sm:block">How it works</a>
          <Link href="/accuracy" className="hidden hover:text-teal hover:underline sm:block">Accuracy</Link>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/#extension" className="hidden hover:text-teal hover:underline sm:block">Chrome extension</a>
          <Show when="signed-in"><UserButton /></Show>
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button className="btn-plain px-4! py-1.5!">Sign in</button>
            </SignInButton>
          </Show>
        </nav>
      </div>
    </header>
  );
}
