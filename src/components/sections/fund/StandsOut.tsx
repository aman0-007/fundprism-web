import { LogoMark } from "@/components/layout/Logo";
import type { OverviewData } from "@/lib/data/overview";
import type { CategoryView } from "@/lib/data/views";
import { captureReview, costReview, drawdownReview, riskReturnReview, rollingReview } from "@/lib/reviews/overview";

/** The first sentence of the fund's main Prism reviews, together: the fund in plain words. */
export function StandsOut({ data: d, category }: { data: OverviewData; category: CategoryView }) {
  const span = d.rolling["36"] ? 36 : 12;
  const rolling = d.rolling[span];
  const points: [string, string][] = [["Return and risk", riskReturnReview(category, d.meta.id)[0]]];
  if (rolling) points.push(["Holding it", rollingReview(rolling, span)[0]]);
  points.push(["Falls", drawdownReview(d.drawdown, d.benchmarkDrawdown.series, d.benchmarkName)[0]]);
  if (d.capture) points.push(["Against its index", captureReview(d.capture, 36)[0]]);
  if (d.meta.ter !== null && d.ter.dates.length) points.push(["Cost", costReview(d.meta, d.ter, category)[0]]);
  return (
    <section className="card p-5 sm:p-6 xl:col-span-2">
      <h2 className="flex items-center gap-2.5 text-[1.1875rem]"><LogoMark className="h-[1.125rem] w-auto" />What stands out</h2>
      <dl className="mt-3 grid gap-x-10 gap-y-3 md:grid-cols-2 md:gap-y-4">
        {points.map(([name, text]) => <div key={name}><dt className="font-semibold">{name}</dt><dd className="mt-0.5 text-muted">{text}</dd></div>)}
      </dl>
    </section>
  );
}
