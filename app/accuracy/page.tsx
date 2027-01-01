import type { Metadata } from 'next';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import results from '@/benchmark/results.json';

export const metadata: Metadata = {
  title: 'Accuracy | TrustMesh',
  description: 'How often TrustMesh finds edited copies of an image, measured on 500 photos.',
};

const percent = (part: number, total: number) => {
  const value = (part / total) * 100;
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
};

export default function AccuracyPage() {
  const { registered, unregistered, editedCopies, falseMatches, edits } = results;
  const groups = [...new Set(edits.map((edit) => edit.group))];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-5 py-10 md:py-16">
        <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">How often it finds a copy</h1>
        <p className="mt-5 max-w-prose text-lg text-muted">
          We registered {registered} photos, edited each one in {edits.length} ways, and checked all {editedCopies.toLocaleString('en-IN')} copies. A copy counts as found only if it matches its own original.
        </p>

        <div className="mt-10 bg-white p-5 sm:p-8">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-ink text-sm">
                <th scope="col" className="pb-2 font-semibold">Edit</th>
                <th scope="col" className="pb-2 text-right font-semibold">Found</th>
                <th scope="col" className="pb-2 pl-4 text-right font-semibold">Wrong match</th>
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group}>
                <tr><th scope="rowgroup" colSpan={3} className="pt-6 pb-1 font-bold text-teal">{group}</th></tr>
                {edits.filter((edit) => edit.group === group).map((edit) => (
                  <tr key={edit.name} className="border-b border-line">
                    <th scope="row" className="py-2 font-normal">{edit.name}</th>
                    <td className="py-2 text-right font-semibold tabular-nums">{percent(edit.found, edit.total)}</td>
                    <td className="py-2 pl-4 text-right text-muted tabular-nums">{percent(edit.wrong, edit.total)}</td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>

        <section className="mt-12 max-w-prose">
          <h2 className="text-2xl font-bold tracking-tight">New photos called copies by mistake</h2>
          <p className="mt-3 text-muted">
            We also checked {unregistered} photos that were never registered. {falseMatches} of them ({percent(falseMatches, unregistered)}) matched a registered photo by mistake. This gets more likely as more images are registered.
          </p>
        </section>

        <section className="mt-10 max-w-prose">
          <h2 className="text-2xl font-bold tracking-tight">How to repeat this test</h2>
          <p className="mt-3 text-muted">
            The test runs the same matching code as this site, on the 500 photos of the public{' '}
            <a href="https://github.com/BIDS/BSDS500" className="font-medium text-teal underline">BSDS500 set</a>. The code is in the{' '}
            <a href="https://github.com/souravg222551/trustmesh-portal/tree/main/benchmark" className="font-medium text-teal underline">benchmark folder</a>. It does not test the AI check, which comes from Sightengine.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
