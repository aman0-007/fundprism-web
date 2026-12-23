import type { Metadata } from "next";
import Link from "next/link";
import { CategoryGrowth } from "@/components/sections/landing/CategoryGrowth";
import { Hero } from "@/components/sections/landing/Hero";
import { PrismSection } from "@/components/sections/landing/PrismSection";
import { TRY_PERIODS } from "@/components/sections/landing/periods";
import { TryIt } from "@/components/sections/landing/TryIt";
import { BoardPreview, BridgePreview, FallPreview, LinePreview, OverlapPreview } from "@/components/sections/landing/previews";
import { JsonLd } from "@/components/ui/JsonLd";
import { METHOD_COUNT } from "@/config/methods";
import { fundHref } from "@/config/navigation";
import { SITE_URL, pageMeta } from "@/config/site";
import { SIZE_COLORS } from "@/config/theme";
import { CATEGORIES, EXAMPLE_FUND, categoryById } from "@/config/universe";
import { overlap } from "@/lib/calculations/compare";
import { sip } from "@/lib/calculations/performance";
import { PERIODS, rollingReturns } from "@/lib/calculations/returns";
import { drawdown } from "@/lib/calculations/risk";
import { askExamples } from "@/lib/data/examples";
import { overviewData } from "@/lib/data/overview";
import { captureReview } from "@/lib/reviews/overview";
import { benchmarkSeries, fundsIn, getFund, getFunds, getMarket, navSeries } from "@/lib/data/load";
import { driverPeriod } from "@/lib/data/tabs/drivers";
import { categoryView, medianRolling, type Cells } from "@/lib/data/views";
import { day } from "@/lib/format";
import type { CategoryId, Series } from "@/types";

const HOME = pageMeta({
  title: "FundPrism: free mutual fund analysis for India",
  description: "Free charts for about 300 Indian equity mutual funds, with no login. See how a fund ranks, how it behaved in bad markets and what drove its return.",
  path: "/",
});
export const metadata: Metadata = { ...HOME, title: { absolute: "FundPrism: free mutual fund analysis for India" } };
/** Tells search engines the site's name, which is often typed as two words. */
const WEBSITE = { "@context": "https://schema.org", "@type": "WebSite", name: "FundPrism", alternateName: ["Fund Prism", "fundprism.sai9.tech"], url: `${SITE_URL}/` };

const EXAMPLE = EXAMPLE_FUND.id;
/** The indexes for large, mid-sized and small companies. */
const SIZES: CategoryId[] = ["large-cap", "mid-cap", "small-cap"];

/** The largest flexi cap funds, which visitors are most likely to know. */
const familiar = (count: number) => [...categoryView("flexi-cap").rows].filter((r) => r.cells["3Y"]).sort((a, b) => (b.fund.aum ?? 0) - (a.fund.aum ?? 0)).slice(0, count);

const weekly = (s: Series): Series => {
  const keep = (_: unknown, i: number) => (s.dates.length - 1 - i) % 5 === 0;
  return { dates: s.dates.filter(keep), values: s.values.filter(keep) };
};
/** Every nth value counted back from the last, for the small still pictures. */
const every = (x: number[], n: number) => x.filter((_, i) => (x.length - 1 - i) % n === 0);

function questions() {
  const nav = navSeries(EXAMPLE);
  const board = familiar(5).map((r) => PERIODS.map((p) => r.cells[p.id]?.quartile ?? null));
  const rolling = rollingReturns(nav, 36, 5);
  const medians = medianRolling("flexi-cap", 36, 5);
  const byDate = new Map(medians.dates.map((d, i) => [d, medians.values[i]]));
  const a = driverPeriod(EXAMPLE, 36)!;
  const plan = sip(nav, 120, 10_000)!.path;
  const holdings = familiar(20).flatMap((r) => getFund(r.fund.id).portfolio ?? []).slice(0, 3).map((p) => p.holdings);
  return [
    { title: "Is this fund any good?", text: "Its rank against similar funds, from one month to ten years.", link: "Rank funds", href: "/explore/", picture: <BoardPreview rows={board} /> },
    { title: "Steady, or one lucky year?", text: "Every three-year stretch it has had, not just the latest one.", link: "Rolling returns", href: fundHref(EXAMPLE, "overview"), picture: <LinePreview label="Rolling three-year returns of a fund and its category median" main={every(rolling.values, 8)} other={every(rolling.dates.map((d) => byDate.get(d)!), 8)} /> },
    { title: "How bad can it get?", text: "Its deepest falls, how long they lasted and the size of a bad month.", link: "Risk", href: fundHref(EXAMPLE, "risk"), picture: <FallPreview values={every(drawdown(nav).series.values, 14)} /> },
    { title: "Why did it beat or trail its index?", text: "The gap split into market risk and what the manager did.", link: "Return drivers", href: fundHref(EXAMPLE, "drivers"), picture: <BridgePreview index={a.index} parts={[a.marketRisk, a.alpha]} fund={a.fund} /> },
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

const COVERED = `Ten kinds of share fund: ${CATEGORIES.map((c) => c.name.replace(" (tax saver)", "")).join(", ")}. Funds under six months old are left out. Bond, hybrid, index and sector funds are not covered yet, except on the Industry page.`;

const FAQ = [
  ["What is FundPrism?", "A free website for studying mutual funds. It ranks them, measures their risk and explains where their returns came from, using charts instead of factsheets."],
  ["Are these real funds?", "Yes. They are the direct plans of Indian equity mutual funds, with prices, assets and costs published by AMFI. The site is rebuilt every day with the latest figures."],
  ["Which funds are covered?", COVERED],
  ["Do I need to know finance?", "No. Each chart says in one line what it means, and the Methods page explains every term. If you already know the terms, the formulas are there too."],
  ["What do the colours mean?", "Blue means ahead of similar funds, red means behind. The strongest shades are the top and bottom quarters. Labels such as Q1 always appear too, so you never have to rely on colour."],
  ["Do I need an account?", "No. There is no login and no payment. Everything on the site is open."],
];

const sectionClass = "mx-auto max-w-7xl px-4 sm:px-6";

export default function Home() {
  const lines = SIZES.map((id, i) => ({ name: categoryById(id).benchmarkName, color: SIZE_COLORS[i], series: weekly(benchmarkSeries(id)) }));
  const { benchmarkName, periods, rows } = categoryView("flexi-cap");
  // Only the four periods shown, to keep the page light.
  const peers = { benchmarkName, periods, rows: rows.map(({ fund, cells }) => ({ fund, cells: Object.fromEntries(TRY_PERIODS.map((p) => [p, cells[p]])) as Cells })) };
  const { meta, capture } = overviewData(EXAMPLE);
  const asks = askExamples();
  const counts = [
    [String(getFunds().length), `share funds in ${CATEGORIES.length} categories`, `funds in ${CATEGORIES.length} categories`],
    [String(PERIODS.length), "periods, from one month to ten years", "periods, up to ten years"],
    [String(METHOD_COUNT), "measures, each explained in plain words", "measures, all explained"],
  ];

  return (
    <>
      <JsonLd data={WEBSITE} />
      <Hero asOf={day(getMarket().asOf)} count={getFunds().length} />
      <div className="border-b border-line bg-paper">
        <dl className={`${sectionClass} pb-8 sm:pb-14`}>
          <div className="grid grid-cols-3 gap-x-4 border-t border-line pt-5 sm:gap-x-10 sm:pt-8">
            {counts.map(([n, text, short]) => (
              <div key={text} className="flex gap-x-3 max-sm:flex-col sm:items-baseline">
                <dt className="order-2 text-muted max-sm:text-sm max-sm:leading-snug"><span className="sm:hidden">{short}</span><span className="max-sm:hidden">{text}</span></dt>
                <dd className="display text-2xl sm:text-3xl font-semibold">{n}</dd>
              </div>
            ))}
          </div>
        </dl>
      </div>

      <section className={`${sectionClass} py-14 sm:py-20`}>
        <h2 className="text-3xl sm:text-4xl">Start with a question</h2>
        <p className="mt-3 max-w-prose text-lg text-muted">Six things people want to know about a fund, and where to find the answer.</p>
        <ul className="mt-7 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {questions().map((q) => (
            <li key={q.title}>
              <Link href={q.href} className="card group flex h-full overflow-hidden sm:flex-col transition-colors hover:border-brand">
                <span className="flex shrink-0 flex-col justify-center border-line bg-paper max-sm:w-32 max-sm:border-r max-sm:p-1 sm:border-b sm:p-3">{q.picture}</span>
                <span className="flex min-w-0 flex-1 flex-col px-4 py-3.5 sm:p-5">
                  <span className="font-semibold max-sm:leading-snug sm:text-lg">{q.title}</span>
                  <span className="mt-1 text-muted max-sm:text-sm sm:mb-4">{q.text}</span>
                  <span className="mt-auto font-semibold text-brand max-sm:hidden group-hover:underline group-hover:underline-offset-4">{q.link}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="border-t border-line bg-paper">
        <section className={`${sectionClass} grid grid-cols-[minmax(0,1fr)] items-center gap-12 py-14 sm:py-20 lg:grid-cols-2`}>
          <div>
            <h2 className="text-3xl sm:text-4xl">Every number shows its working</h2>
            <p className="mt-3 max-w-prose text-lg text-muted">You should not have to trust a figure you cannot check. Try it here, with a small piece of the rankings.</p>
            <ol className="mt-8 space-y-6">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="flex gap-4">
                  <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-mist font-semibold text-brand">{i + 1}</span>
                  <div><h3>{title}</h3><p className="text-muted">{text}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <TryIt peers={peers} shown={familiar(5).map((r) => r.fund.id)} />
        </section>
      </div>

      {capture && (
        <PrismSection
          fund={meta.name}
          capture={capture}
          review={captureReview(capture, 36, { view: categoryView(meta.category), id: EXAMPLE }).join(" ")}
          questions={[asks[0], asks[1], asks[3], asks[4]].map((e) => e.questions[0])}
        />
      )}

      <section className={`${sectionClass} grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 py-14 sm:py-20 lg:grid-cols-[1fr_2.1fr]`}>
        {/* Stays in view while the chart beside it scrolls past. */}
        <div className="self-start lg:sticky lg:top-24">
          <h2 className="text-3xl sm:text-4xl">Compare like with like</h2>
          <p className="mt-4 text-lg text-muted">Large and small companies behave very differently.</p>
          <p className="mt-4 text-muted">That is why a small cap fund is never ranked against a large cap fund here. Change the period to see how much the picture depends on when you start.</p>
        </div>
        <CategoryGrowth lines={lines} />
      </section>

      <div className="border-y border-line bg-paper">
        <section className={`${sectionClass} py-14 sm:py-20`}>
          <h2 className="text-3xl sm:text-4xl">What you can rely on</h2>
          <dl className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {PROMISES.map(([k, v]) => <div key={k}><dt className="text-lg font-semibold">{k}</dt><dd className="mt-1 text-muted">{v}</dd></div>)}
          </dl>
          <p className="mt-8"><Link href="/methods/" className="font-semibold text-brand underline underline-offset-4 hover:text-brand-dark">Read the methods</Link></p>
        </section>
      </div>

      <section className={`${sectionClass} grid gap-x-12 gap-y-6 py-14 sm:py-20 lg:grid-cols-[1fr_2.1fr]`}>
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
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[18px] bg-band px-5 py-8 sm:px-10 sm:py-10">
          <div>
            <h2 className="text-2xl sm:text-3xl">Pick a fund and look inside</h2>
            <p className="mt-2 text-muted">Start with the rankings, or run your own numbers in the Fund Lab.</p>
          </div>
          <div className="flex flex-wrap gap-3 text-center max-sm:w-full">
            <Link href="/explore/" className="rounded-card bg-action px-4 py-3 font-semibold whitespace-nowrap max-sm:flex-auto sm:px-5 text-white hover:bg-action-dark">Explore the funds</Link>
            <Link href="/lab/" className="rounded-card border border-field bg-paper px-4 py-3 font-semibold whitespace-nowrap max-sm:flex-auto sm:px-5 hover:border-brand hover:text-brand">Open Fund Lab</Link>
          </div>
        </div>
      </section>
    </>
  );
}
