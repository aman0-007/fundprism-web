import Link from "next/link";
import { CategoryGrowth } from "@/components/sections/landing/CategoryGrowth";
import { PrismHero, type PrismFund } from "@/components/sections/landing/PrismHero";
import { PAGES } from "@/config/navigation";
import { CATEGORY_COLOR } from "@/config/theme";
import { CATEGORIES } from "@/config/universe";
import { benchmarkSeries, getFunds, getMarket } from "@/lib/data/load";
import { fundAttribution } from "@/lib/data/views";
import { day } from "@/lib/format";
import type { Series } from "@/types";

const weekly = (s: Series): Series => {
  const keep = (_: unknown, i: number) => (s.dates.length - 1 - i) % 5 === 0;
  return { dates: s.dates.filter(keep), values: s.values.filter(keep) };
};

export default function Home() {
  const funds = getFunds().map((f): PrismFund => {
    const a = fundAttribution(f.id, 12)!;
    return {
      id: f.id, name: f.name, category: f.category, assetClass: f.assetClass,
      total: a.fund, market: a.benchmark, sectors: a.allocation,
      picks: a.selection + a.interaction, costs: a.residual,
    };
  });
  const lines = CATEGORIES.map((c) => ({ name: c.name, color: CATEGORY_COLOR[c.id], series: weekly(benchmarkSeries(c.id)) }));

  return (
    <>
      <PrismHero funds={funds} initialId="satpura-flexi-cap" period={`One year to ${day(getMarket().asOf)}`} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <section className="grid gap-8 pt-16 lg:grid-cols-[1fr_2.2fr] lg:gap-12">
          <div>
            <h2 className="text-3xl">Compare like with like</h2>
            <p className="mt-4 max-w-prose text-muted">
              A small cap fund that beats a bond fund has not done anything clever. The categories themselves behave
              this differently, so FundPrism only ranks a fund against others in the same one.
            </p>
            <p className="mt-4 max-w-prose text-muted">Switch the period to see how much the picture depends on when you start.</p>
          </div>
          <CategoryGrowth lines={lines} />
        </section>

        <section className="pt-20">
          <h2 className="text-3xl">Where to go next</h2>
          <ul className="mt-6 border-t border-line">
            {PAGES.map((p) => (
              <li key={p.href} className="border-b border-line">
                <Link href={p.href} className="grid gap-1 py-5 hover:bg-mist sm:grid-cols-[14rem_1fr] sm:items-baseline sm:gap-6 sm:px-3">
                  <span className="wide text-xl font-semibold text-brand underline underline-offset-4">{p.name}</span>
                  <span>{p.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
