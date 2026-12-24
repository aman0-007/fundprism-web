import type { Metadata } from "next";
import Link from "next/link";
import { Journey, type Stage } from "@/components/sections/about/Journey";
import { PrismAnswers } from "@/components/sections/landing/PrismAnswers";
import { METHOD_COUNT } from "@/config/methods";
import { FUND_TABS } from "@/config/navigation";
import { API_REPO_URL, REPO_URL, pageMeta } from "@/config/site";
import { CATEGORIES } from "@/config/universe";
import { getFund, getFunds, getMarket } from "@/lib/data/load";
import { day } from "@/lib/format";

export const metadata: Metadata = pageMeta({
  title: "About FundPrism",
  description: "What FundPrism is, how a fund’s price becomes a chart, who makes it, and what it does not do.",
  path: "/about/",
});

const DOES = [
  "Compares a fund only with others of its own kind",
  "Shows the dates and the sum behind a figure",
  "Says so when a figure is missing or an estimate",
  "Treats every fund house the same way",
];
const DOES_NOT = [
  "Tell you which fund to buy or sell",
  "Take money, or place orders for you",
  "Ask you to sign up",
  "Show adverts or links that earn a commission",
];

const linkClass = "font-semibold text-brand underline underline-offset-4 hover:text-brand-dark";
const sectionClass = "mx-auto max-w-7xl px-4 sm:px-6";

export default function AboutPage() {
  const funds = getFunds();
  const listed = funds.filter((f) => getFund(f.id).portfolio).length;
  const stages: Stage[] = [
    { name: "Published", title: "It starts with public figures", text: "AMFI, the association of India’s mutual funds, publishes the price of every fund each working day. Fund sizes and yearly costs come from AMFI too. What each fund owns comes out once a month.", figure: day(getMarket().asOf), about: "latest day with prices" },
    { name: "Checked", title: "Gaps stay gaps", text: "A sudden jump in a price is held back until it is confirmed. A list of holdings that does not add up is left out, and the page says so. Nothing is filled in with a guess.", figure: `${listed} of ${funds.length}`, about: "funds with a full list of what they own" },
    { name: "Worked out", title: "The same sums for every fund", text: "Returns, ranks and risk are calculated from those prices, over the same dates and against the same kind of fund.", figure: String(METHOD_COUNT), about: "measures, each with its formula on the Methods page" },
    { name: "Shown", title: "Then it is put in plain words", text: "Every chart opens with a sentence saying what it shows. Select a figure to see where it came from. The site is rebuilt every day, so the figures stay current.", figure: String(FUND_TABS.length), about: `views of each fund, in ${CATEGORIES.length} categories` },
  ];
  return (
    <>
      <div className="border-b border-line bg-paper">
        <div className={`${sectionClass} grid grid-cols-[minmax(0,1fr)] items-center gap-x-14 gap-y-8 pt-7 pb-10 sm:pt-14 sm:pb-16 lg:grid-cols-[5fr_6fr]`}>
          <div>
            <h1 className="text-3xl sm:text-5xl">A fund is more than its return</h1>
            <p className="mt-4 max-w-[48ch] text-muted sm:mt-6 sm:text-lg">
              Most pages about a fund lead with one big number. It does not say how the fund got there, how far it fell on
              the way, or how others like it did.
            </p>
            <p className="mt-4 max-w-[48ch] text-muted sm:text-lg">
              FundPrism is a free website that splits that number apart, the way a prism splits light, so you can see what
              it is made of.
            </p>
          </div>
          <PrismAnswers />
        </div>
      </div>

      <section className={`${sectionClass} py-14 sm:py-20`}>
        <h2 className="text-3xl sm:text-4xl">From a price to a chart</h2>
        <p className="mt-3 mb-8 max-w-prose text-lg text-muted">Select a stage to see what happens there.</p>
        <Journey stages={stages} />
      </section>

      <div className="border-y border-line bg-paper">
        <section className={`${sectionClass} grid gap-x-14 gap-y-10 py-14 sm:py-20 md:grid-cols-2`}>
          {([["What it does", DOES, "bg-[var(--q1)]"], ["What it does not do", DOES_NOT, "bg-[var(--q4)]"]] as const).map(([title, lines, mark]) => (
            <div key={title}>
              <h2 className="text-2xl sm:text-3xl">{title}</h2>
              <ul className="mt-5 border-t border-line">
                {lines.map((l) => (
                  <li key={l} className="flex items-baseline gap-3.5 border-b border-line py-3.5"><span aria-hidden="true" className={`size-2.5 shrink-0 rotate-45 rounded-[2px] ${mark}`} />{l}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </div>

      <section className={`${sectionClass} grid gap-x-12 gap-y-6 pt-14 sm:pt-20 lg:grid-cols-[1fr_2.1fr]`}>
        <h2 className="text-3xl sm:text-4xl">Who makes it</h2>
        <div className="max-w-prose space-y-4 sm:text-lg">
          <p>FundPrism is designed, built and run by one developer, <a href="https://github.com/aman0-007" className={linkClass}>aman0-007</a>. It is not a fund house, a broker or a registered adviser, and it is not part of AMFI or SEBI.</p>
          <p>The code can be read by anyone: <a href={REPO_URL} className={linkClass}>this website</a> and <a href={API_REPO_URL} className={linkClass}>the data service behind it</a>.</p>
          <p>Seen a figure that looks wrong? <Link href="/contact/" className={linkClass}>Tell us about it</Link>. Corrections are the most useful messages we get.</p>
        </div>
      </section>
    </>
  );
}
