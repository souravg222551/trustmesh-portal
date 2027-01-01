import Link from 'next/link';
import Fingerprint from '@/components/Fingerprint';
import ImageChecker from '@/components/ImageChecker';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

// Real results from lib/dhash.ts for the three pictures in public/example.
const EXAMPLES = [
  { src: '/example/coffee.jpg', alt: 'A cup of coffee on a wooden table', hash: 'f3e96933160f0b36', title: 'Registered image', text: 'This fingerprint is saved.' },
  { src: '/example/coffee-rotated.jpg', alt: 'The same picture, turned on its side', hash: '3036fe7a5adc7b1d', title: 'Same image, turned and compressed', text: 'Match. Turned back, only 1 of 64 squares is different.' },
  { src: '/example/rocket.jpg', alt: 'A rocket launch', hash: 'c0c0c0d0909090d1', title: 'A different image', text: 'No match. Even the closest position has 34 different squares.' },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto grid max-w-5xl gap-8 px-5 py-10 md:grid-cols-2 md:gap-12 md:py-16">
          <div>
            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-balance sm:text-5xl">Check an image before you trust it</h1>
            <p className="mt-5 max-w-prose text-lg text-muted">
              See if an image looks AI-generated and if someone has already registered it. If it is yours and it is new, register it and get a public certificate.
            </p>
            <p className="mt-4 max-w-prose text-lg text-muted">You can check an image without an account.</p>
          </div>
          <ImageChecker />
        </section>

        <section id="how" className="border-y border-line bg-white">
          <div className="mx-auto max-w-5xl px-5 py-12">
            <h2 className="text-3xl font-bold tracking-tight">How it finds a copy</h2>
            <p className="mt-3 max-w-prose text-muted">
              TrustMesh shrinks each image to a few grey dots and records where it gets lighter or darker. That gives a pattern of 64 squares, like a fingerprint. It compares all 8 turned and mirrored positions.
            </p>
            <div className="mt-8 grid gap-8 md:grid-cols-3">
              {EXAMPLES.map((example) => (
                <div key={example.src}>
                  <div className="grid grid-cols-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={example.src} alt={example.alt} className="aspect-square w-full object-cover" />
                    <Fingerprint hash={example.hash} className="aspect-square w-full" />
                  </div>
                  <h3 className="mt-3 font-bold">{example.title}</h3>
                  <p className="text-muted">{example.text}</p>
                </div>
              ))}
            </div>
            <div className="mt-10 max-w-prose border-t border-line pt-6">
              <h3 className="font-bold">What it cannot do</h3>
              <p className="mt-1 text-muted">
                Large crops and tilted copies can be missed, and sometimes two different images match by mistake. AI detection can also be wrong. A certificate shows who registered an image first here. It does not prove who made it.
              </p>
              <Link href="/accuracy" className="mt-3 inline-block font-medium text-teal underline">See the accuracy test</Link>
            </div>
          </div>
        </section>

        <section id="extension" className="mx-auto grid max-w-5xl gap-8 px-5 py-12 md:grid-cols-2 md:gap-12">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Check images on any website</h2>
            <p className="mt-3 max-w-prose text-muted">
              The Chrome extension labels up to 10 images on your screen. It sends them to TrustMesh only when you press the button.
            </p>
            <a href="/trustmesh-extension.zip" download className="btn mt-5">Download the extension</a>
          </div>
          <ol className="list-decimal space-y-3 pl-5 marker:font-bold marker:text-teal">
            <li>Unzip the file you downloaded.</li>
            <li>Open <code className="bg-white px-1.5 py-0.5">chrome://extensions</code> and turn on Developer mode.</li>
            <li>Select “Load unpacked” and choose the unzipped folder.</li>
            <li>Open a website, click the TrustMesh icon and check its images.</li>
          </ol>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
