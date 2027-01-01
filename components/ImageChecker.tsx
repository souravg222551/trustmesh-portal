'use client';

import { useState } from 'react';
import { Show, SignInButton, useUser } from '@clerk/nextjs';
import Fingerprint from './Fingerprint';

type Result = {
  verified: boolean;
  aiChecked: boolean;
  isAI: boolean;
  aiReason: string;
  creator: string;
  hash: string;
  certificateId: string | null;
  remaining: number | null;
};

const MAX_BYTES = 4 * 1024 * 1024; // the live server rejects requests over about 4.5 MB
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const EMPTY = { title: '', description: '', location: '', dateTaken: '' };

function describe(result: Result, signedIn: boolean) {
  if (result.isAI) return { title: 'Looks AI-generated', text: `${result.aiReason}. No certificate was issued.`, color: 'bg-ai' };
  if (result.verified) return { title: 'Already registered', text: `First registered by ${result.creator}.`, color: 'bg-pass' };
  if (result.certificateId) return { title: 'Registered', text: 'Your certificate is ready.', color: 'bg-teal' };
  if (!result.aiChecked) return { title: 'Could not finish the check', text: 'The AI check is unavailable, so no certificate was issued. Try again later.', color: 'bg-warn' };
  return {
    title: 'No match found',
    text: signedIn
      ? 'No registered copy was found, and the image does not look AI-generated.'
      : 'No registered copy was found, and the image does not look AI-generated. Sign in to register it.',
    color: 'bg-teal',
  };
}

export default function ImageChecker() {
  const { user, isSignedIn } = useUser();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [details, setDetails] = useState(EMPTY);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const choose = (next?: File) => {
    if (!next) return;
    if (!TYPES.includes(next.type)) return setError('Choose a JPEG, PNG or WebP image.');
    if (next.size > MAX_BYTES) return setError('This image is over 4 MB. Choose a smaller one.');
    if (preview) URL.revokeObjectURL(preview);
    setError('');
    setResult(null);
    setFile(next);
    setPreview(URL.createObjectURL(next));
  };

  const reset = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview('');
    setResult(null);
    setDetails(EMPTY);
    setError('');
  };

  const check = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setError('');
    const body = new FormData();
    body.append('file', file);
    Object.entries(details).forEach(([key, value]) => body.append(key, value));
    try {
      const response = await fetch('/api/verify', { method: 'POST', body });
      const data = await response.json();
      if (data.status) setResult(data);
      else setError(data.error || 'The check failed. Try again.');
    } catch {
      setError('Cannot reach TrustMesh. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const set = (key: keyof typeof EMPTY) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setDetails((all) => ({ ...all, [key]: event.target.value }));

  const errorMessage = error && <p role="alert" className="mt-4 border-l-4 border-warn bg-[#fdf3e1] px-3 py-2 text-sm">{error}</p>;

  if (!file) {
    return (
      <div className="bg-white p-5 sm:p-6">
        <label
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]); }}
          className={`flex min-h-64 cursor-pointer flex-col items-center justify-center border-2 border-dashed px-6 text-center focus-within:border-teal ${dragging ? 'border-teal bg-paper' : 'border-[#7f9491] hover:border-teal'}`}
        >
          <span className="btn">Choose an image</span>
          <span className="mt-3 text-sm text-muted">or drop it here. JPEG, PNG or WebP, up to 4 MB.</span>
          <input type="file" accept={TYPES.join(',')} onChange={(e) => choose(e.target.files?.[0])} className="sr-only" />
        </label>
        {errorMessage}
        <p className="mt-4 text-sm text-muted">TrustMesh does not store your image. It is sent to Sightengine for the AI check.</p>
      </div>
    );
  }

  if (result) {
    const status = describe(result, Boolean(isSignedIn));
    return (
      <div className="bg-white" aria-live="polite">
        <div className={`px-5 py-4 text-white sm:px-6 ${status.color}`}>
          <h2 className="text-2xl font-bold">{status.title}</h2>
          <p className="mt-1">{status.text}</p>
        </div>
        <div className="p-5 sm:p-6">
          <div className="grid grid-cols-2 gap-4">
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Your image" className="aspect-square w-full bg-paper object-contain" />
              <figcaption className="mt-2 text-sm text-muted">Your image</figcaption>
            </figure>
            <figure>
              <Fingerprint hash={result.hash} className="aspect-square w-full" />
              <figcaption className="mt-2 text-sm text-muted">Its fingerprint</figcaption>
            </figure>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            {result.certificateId && <a href={`/certificate/${result.certificateId}`} className="btn">Open certificate</a>}
            {!isSignedIn && !result.verified && !result.isAI && result.aiChecked && (
              <SignInButton mode="modal"><button className="btn">Sign in to register</button></SignInButton>
            )}
            <button onClick={reset} className="btn-plain">Check another image</button>
          </div>
          {result.remaining !== null && (
            <p className="mt-4 text-sm text-muted">
              {result.remaining} {result.remaining === 1 ? 'check' : 'checks'} left today.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={check} className="bg-white p-5 sm:p-6">
      <div className="flex items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={preview} alt="Your image" className="size-28 shrink-0 bg-paper object-contain" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{file.name}</p>
          <button type="button" onClick={reset} className="mt-1 cursor-pointer text-sm font-medium text-teal underline">Choose a different image</button>
        </div>
      </div>

      <Show when="signed-in">
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium sm:col-span-2">Title<input required maxLength={120} value={details.title} onChange={set('title')} className="field" /></label>
          <label className="text-sm font-medium sm:col-span-2">Description (optional)<input maxLength={300} value={details.description} onChange={set('description')} className="field" /></label>
          <label className="text-sm font-medium">Location (optional)<input maxLength={120} value={details.location} onChange={set('location')} className="field" /></label>
          <label className="text-sm font-medium">Date taken (optional)<input type="date" value={details.dateTaken} onChange={set('dateTaken')} className="field" /></label>
        </div>
        <p className="mt-4 text-sm text-muted">These details and your name, {user?.fullName || 'from your account'}, will be on a public certificate.</p>
      </Show>

      {errorMessage}
      <button disabled={busy} className="btn mt-5 w-full">
        {busy ? 'Checking...' : isSignedIn ? 'Check and register' : 'Check image'}
      </button>
    </form>
  );
}
