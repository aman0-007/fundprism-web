import Link from "next/link";
import { CategoryGrowth } from "@/components/sections/landing/CategoryGrowth";
import { PrismHero, type PrismFund } from "@/components/sections/landing/PrismHero";
import { TryIt } from "@/components/sections/landing/TryIt";
import { BoardPreview, BridgePreview, FallPreview, LinePreview, OverlapPreview } from "@/components/sections/landing/previews";
import { METHOD_COUNT } from "@/config/methods";
import { CATEGORY_COLOR } from "@/config/theme";
import { CATEGORIES } from "@/config/universe";
import { overlap } from "@/lib/calculations/compare";
import { sip } from "@/lib/calculations/performance";
import { PERIODS, rollingReturns } from "@/lib/calculations/returns";
import { drawdown } from "@/lib/calculations/risk";
import { benchmarkSeries, getFund, getFunds, getMarket, navSeries } from "@/lib/data/load";
import { categoryView, fundAttribution, medianRolling, peerReturns } from "@/lib/data/views";
import { day } from "@/lib/format";
import type { Series } from "@/types";

const EXAMPLE = "satpura-flexi-cap";
const OVERLAP = [EXAMPLE, "deccan-flexi-cap", "konkan-small-cap"];

const weekly = (s: Series): Series => {
  const keep = (_: unknown, i: number) => (s.dates.length - 1 - i) % 5 === 0;
  return { dates: s.dates.filter(keep), values: s.values.filter(keep) };
};
/** Every nth value counted back from the last, for the small still pictures. */
const every = (x: number[], n: number) => x.filter((_, i) => (x.length - 1 - i) % n === 0);

function questions() {
  const nav = navSeries(EXAMPLE);
  const board = categoryView("flexi-cap").rows.slice(0, 5).map((r) => PERIODS.map((p) => r.cells[p.id]?.quartile ?? null));
  const rolling = rollingReturns(nav, 36, 5);
  const medians = medianRolling("flexi-cap", 36, 5);
  const byDate = new Map(medians.dates.map((d, i) => [d, medians.values[i]]));
  const a = fundAttribution(EXAMPLE, 36)!;
  const plan = sip(nav, 120, 10_000)!.path;
  const holdings = OVERLAP.map((id) => getFund(id).months.at(-1)!.holdings);
  return [
    { title: "Is this fund any good?", text: "Its rank against similar funds, from one month to ten years.", link: "Rank funds", href: "/explore/", picture: <BoardPreview rows={board} /> },
    { title: "Steady, or one lucky year?", text: "Every three-year stretch it has had, not just the latest one.", link: "Rolling returns", href: `/funds/${EXAMPLE}/`, picture: <LinePreview label="Rolling three-year returns of a fund and its category median" main={every(rolling.values, 8)} other={every(rolling.dates.map((d) => byDate.get(d)!), 8)} /> },
    { title: "How bad can it get?", text: "Its deepest falls, how long they lasted and the size of a bad month.", link: "Risk", href: `/funds/${EXAMPLE}/risk/`, picture: <FallPreview values={every(drawdown(nav).series.values, 14)} /> },
    { title: "Why did it beat its index?", text: "The gap split into sectors, stock picks and costs.", link: "Attribution", href: `/funds/${EXAMPLE}/attribution/`, picture: <BridgePreview index={a.benchmark} parts={[a.allocation, a.selection, a.interaction, a.residual]} fund={a.fund} /> },
    { title: "What would my SIP be worth?", text: "Put in your own amount and dates, and see every step.", link: "Fund Lab", href: "/lab/?calc=sip", picture: <LinePreview label="Value of a monthly investment against the money paid in" main={every(plan.value, 2)} other={every(plan.invested, 2)} /> },
    { title: "Do my funds own the same things?", text: "Up to four funds side by side, with what they share.", link: "Compare", href: "/compare/", picture: <OverlapPreview values={holdings.map((x) => holdings.map((y) => overlap(x, y)))} /> },
  ];
}

const STEPS = [
  ["Pick a fund or a category", "Start from the rankings, or go straight to one fund."],
  ["Read the line above the chart", "Every chart opens with a sentence saying what it shows."],
  ["Select a number", "A panel opens with the dates, the peers and the sum behind it."],
];

const PROMISES = [
  ["Like with like", "A fund is ranked only against funds in its own category, over the same dates."],
  ["Gaps are shown", "If a fund is too new for a figure, the page says so. It never shows a zero instead."],
  ["The working is visible", `All ${METHOD_COUNT} measures have a formula and a plain explanation.`],
  ["Analysis, not advice", "FundPrism explains what happened. It does not tell you what to buy."],
];

const FAQ = [
  ["What is FundPrism?", "A free website for studying mutual funds. It ranks them, measures their risk and explains where their returns came from, using charts instead of factsheets."],
  ["Are these real funds?", "No. Every fund, fund house, company and price is invented, so nothing here says anything about a real investment. The calculations are real and work the same way on real data."],
  ["Do I need to know finance?", "No. Each chart says in one line what it means, and the Methods page explains every term. If you already know the terms, the formulas are there too."],
  ["What do the colours mean?", "Blue means ahead of similar funds, red means behind. The darkest shades are the top and bottom quarters. Labels such as Q1 always appear too, so you never have to rely on colour."],
  ["Do I need an account?", "No. There is no login and no payment. Everything on the site is open."],
];

const sectionClass = "mx-auto max-w-7xl px-4 sm:px-6";

export default function Home() {
  const market = getMarket();
  const all = getFunds();
  const funds = all.map((f): PrismFund => {
    const a = fundAttribution(f.id, 12)!;
    return {
      id: f.id, name: f.name, category: f.category, assetClass: f.assetClass,
      total: a.fund, market: a.benchmark, sectors: a.allocation,
      picks: a.selection + a.interaction, costs: a.residual,
    };
  });
  const lines = CATEGORIES.map((c) => ({ name: c.name, color: CATEGORY_COLOR[c.id], series: weekly(benchmarkSeries(c.id)) }));
  const board = [...categoryView("flexi-cap").rows].sort((a, b) => (a.cells["3Y"]?.rank ?? 99) - (b.cells["3Y"]?.rank ?? 99));
  const shown = [0, 1, 4, 7, 10].map((i) => board[i].fund.id);
  const counts = [
    [String(all.length), `sample funds in ${CATEGORIES.length} categories`],
    [String(PERIODS.length), "periods, from one month to ten years"],
    [String(METHOD_COUNT), "measures, each explained in plain words"],
  ];

  return (
    <>
      <PrismHero funds={funds} initialId={EXAMPLE} period={`One year to ${day(market.asOf)}`} />
      <div className="bg-deep text-white">
        <dl className={`${sectionClass} pb-14`}>
          <div className="grid gap-x-10 gap-y-6 border-t border-white/15 pt-8 sm:grid-cols-3">
            {counts.map(([n, text]) => (
              <div key={text} className="flex items-baseline gap-3">
                <dt className="order-2 text-haze">{text}</dt>
                <dd className="display text-3xl font-semibold">{n}</dd>
              </div>
            ))}
          </div>
        </dl>
      </div>

      <section className={`${sectionClass} py-20`}>
        <h2 className="text-3xl sm:text-4xl">Start with a question</h2>
        <p className="mt-3 max-w-prose text-lg text-muted">Six things people want to know about a fund, and where to find the answer.</p>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {questions().map((q) => (
            <li key={q.title}>
              <Link href={q.href} className="card group flex h-full flex-col overflow-hidden transition-colors hover:border-brand">
                <span className="block border-b border-line bg-paper px-3 py-3">{q.picture}</span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="text-lg font-semibold">{q.title}</span>
                  <span className="mt-1 mb-4 text-muted">{q.text}</span>
                  <span className="mt-auto font-semibold text-brand group-hover:underline group-hover:underline-offset-4">{q.link}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="border-y border-line bg-paper">
        <section className={`${sectionClass} grid grid-cols-[minmax(0,1fr)] items-center gap-12 py-20 lg:grid-cols-2`}>
          <div>
            <h2 className="text-3xl sm:text-4xl">Every number shows its working</h2>
            <p className="mt-3 max-w-prose text-lg text-muted">You should not have to trust a figure you cannot check. Try it here, with a small piece of the real rankings.</p>
            <ol className="mt-8 space-y-6">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="flex gap-4">
                  <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-mist font-semibold text-brand">{i + 1}</span>
                  <div><h3>{title}</h3><p className="text-muted">{text}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <TryIt peers={peerReturns("flexi-cap")} shown={shown} />
        </section>
      </div>

      <section className={`${sectionClass} grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 py-20 lg:grid-cols-[1fr_2.1fr] lg:items-center`}>
        <div>
          <h2 className="text-3xl sm:text-4xl">Compare like with like</h2>
          <p className="mt-4 text-lg text-muted">Shares and bonds behave very differently, and so do large and small companies.</p>
          <p className="mt-4 text-muted">That is why a small cap fund is never ranked against a bond fund here. Change the period to see how much the picture depends on when you start.</p>
        </div>
        <CategoryGrowth lines={lines} />
      </section>

      <div className="border-y border-line bg-paper">
        <section className={`${sectionClass} py-20`}>
          <h2 className="text-3xl sm:text-4xl">What you can rely on</h2>
          <dl className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {PROMISES.map(([k, v]) => <div key={k}><dt className="text-lg font-semibold">{k}</dt><dd className="mt-1 text-muted">{v}</dd></div>)}
          </dl>
          <p className="mt-8"><Link href="/methods/" className="font-semibold text-brand underline underline-offset-4 hover:text-brand-dark">Read the methods</Link></p>
        </section>
      </div>

      <section className={`${sectionClass} grid gap-x-12 gap-y-6 py-20 lg:grid-cols-[1fr_2.1fr]`}>
        <h2 className="text-3xl sm:text-4xl">Common questions</h2>
        <div className="card px-5 sm:px-6">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group border-b border-line last:border-0">
              <summary className="flex list-none items-center justify-between gap-4 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {q}<span aria-hidden="true" className="text-2xl leading-none font-normal text-muted transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="max-w-prose pb-5 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={sectionClass}>
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[18px] bg-deep px-6 py-10 text-white sm:px-10">
          <div>
            <h2 className="text-2xl sm:text-3xl">Pick a fund and look inside</h2>
            <p className="mt-2 text-haze">Start with the rankings, or run your own numbers in the Fund Lab.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/explore/" className="rounded-card bg-brand-bright px-5 py-3 font-semibold hover:bg-brand">Explore the funds</Link>
            <Link href="/lab/" className="rounded-card border border-white/25 px-5 py-3 font-semibold hover:bg-white/10">Open Fund Lab</Link>
          </div>
        </div>
      </section>
    </>
  );
}
