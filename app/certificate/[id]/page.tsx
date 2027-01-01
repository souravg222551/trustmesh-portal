import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import Fingerprint from '@/components/Fingerprint';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import PrintButton from './PrintButton';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Certificate ${(await params).id} | TrustMesh` };
}

export default async function CertificatePage({ params }: Props) {
  const { id } = await params;
  const certificate = await prisma.certificate.findFirst({ where: { certificateId: id } });

  if (!certificate) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto max-w-5xl px-5 py-16">
          <h1 className="text-4xl font-extrabold tracking-tight">Certificate not found</h1>
          <p className="mt-4 text-lg text-muted">There is no certificate with the ID <strong className="text-ink [overflow-wrap:anywhere]">{id}</strong>. Check the link and try again.</p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="btn mt-6">Check an image</a>
        </main>
        <SiteFooter />
      </>
    );
  }

  const registered = certificate.createdAt.toLocaleDateString('en-IN', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Kolkata',
  });
  const fields = [
    ['Registered by', certificate.creatorName],
    ['Registered on', registered],
    ['Description', certificate.description],
    ['Location', certificate.location],
    ['Date taken', certificate.dateTaken],
  ].filter(([, value]) => value);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-10 print:p-0">
        <article className="border-2 border-teal bg-white p-1.5">
          <div className="border border-teal p-6 sm:p-10">
            <p className="text-lg font-extrabold text-teal">TrustMesh</p>
            <div className="mt-6 grid gap-8 sm:grid-cols-[1fr_11rem]">
              <div className="min-w-0">
                <h1 className="text-3xl font-bold tracking-tight break-words sm:text-4xl">{certificate.title || certificate.fileName}</h1>
                <p className="mt-2 text-muted">Image registration certificate</p>
                <dl className="mt-8 space-y-4">
                  {fields.map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-sm text-muted">{label}</dt>
                      <dd className="font-semibold break-words">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <figure className="w-44">
                <Fingerprint hash={certificate.imageHash} className="w-full [print-color-adjust:exact]" />
                <figcaption className="mt-2 text-sm text-muted">Image fingerprint<br />{certificate.imageHash}</figcaption>
              </figure>
            </div>
            <div className="mt-10 border-t border-line pt-5">
              <p className="text-xl font-bold">{certificate.certificateId}</p>
              <p className="mt-2 max-w-prose text-sm text-muted">
                When it was registered, this image passed the AI check and matched no other image in TrustMesh. This does not prove who made it.
              </p>
            </div>
          </div>
        </article>
        <div className="no-print mt-6 flex flex-wrap gap-3">
          <PrintButton />
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="btn-plain">Check an image</a>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
