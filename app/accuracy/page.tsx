import type { Metadata } from 'next';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import model from '@/ai-model/results.json';
import results from '@/benchmark/results.json';

export const metadata: Metadata = {
  title: 'Accuracy | TrustMesh',
  description: 'How often TrustMesh finds edited copies and AI-made images, and how often it is wrong.',
};

const percent = (part: number, total: number) => {
  return `${Number(((part / total) * 100).toFixed(1))}%`;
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

        <section id="ai" className="mt-16">
          <h2 className="text-3xl font-bold tracking-tight">How well our model finds AI images</h2>
          <p className="mt-3 max-w-prose text-muted">
            We trained our own model on {model.trainingImages.toLocaleString('en-IN')} images and tested it on images it had never seen. When it is not sure, TrustMesh asks a second service, Sightengine. A certificate always needs both checks.
          </p>
          <div className="mt-6 overflow-x-auto bg-white p-5 sm:p-8">
            <table className="w-full min-w-xl text-left">
              <thead>
                <tr className="border-b-2 border-ink text-sm">
                  <th scope="col" className="pb-2 font-semibold">Test images</th>
                  <th scope="col" className="pb-2 pl-4 text-right font-semibold">AUC</th>
                  <th scope="col" className="pb-2 pl-4 text-right font-semibold">Real called AI</th>
                  <th scope="col" className="pb-2 pl-4 text-right font-semibold">AI not noticed</th>
                  <th scope="col" className="pb-2 pl-4 text-right font-semibold">Not sure</th>
                </tr>
              </thead>
              <tbody>
                {model.tests.map((test) => (
                  <tr key={test.name} className="border-b border-line">
                    <th scope="row" className="py-2 font-normal">{test.name}</th>
                    <td className="py-2 pl-4 text-right font-semibold tabular-nums">{test.auc.toFixed(2)}</td>
                    <td className="py-2 pl-4 text-right tabular-nums">{percent(test.realCalledAI, 1)}</td>
                    <td className="py-2 pl-4 text-right tabular-nums">{percent(test.aiCalledReal, 1)}</td>
                    <td className="py-2 pl-4 text-right tabular-nums">{percent(test.notSure, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 max-w-prose text-muted">
            These results are for the full model. The website runs a smaller copy of it, which gave the same answer on {percent(model.smallCopy.sameAnswer, 1)} of {model.smallCopy.images} test images.
          </p>
          <p className="mt-4 max-w-prose text-muted">
            An AUC of 1 is perfect, and 0.5 is a guess. These scores are for the model alone, without Sightengine.
          </p>
        </section>

        <section className="mt-12 max-w-prose">
          <h2 className="text-2xl font-bold tracking-tight">How to repeat the tests</h2>
          <p className="mt-3 text-muted">
            The copy test runs the same matching code as this site, on the 500 photos of the public{' '}
            <a href="https://github.com/BIDS/BSDS500" className="font-medium text-teal underline">BSDS500 set</a>. The code is in the{' '}
            <a href="https://github.com/souravg222551/trustmesh-portal/tree/main/benchmark" className="font-medium text-teal underline">benchmark folder</a>. The model and its tests are in the{' '}
            <a href="https://github.com/souravg222551/trustmesh-portal/tree/main/ai-model" className="font-medium text-teal underline">ai-model folder</a>.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
