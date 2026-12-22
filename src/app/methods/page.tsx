import type { Metadata } from "next";
import { MethodList } from "@/components/sections/methods/MethodList";
import { METHOD_COUNT } from "@/config/methods";
import { getFunds, getMarket } from "@/lib/data/load";
import { day } from "@/lib/format";

export const metadata: Metadata = {
  title: "Methods",
  description: "The formula and a plain explanation for every measure on FundPrism, and how the sample data was made.",
};

export default function MethodsPage() {
  const market = getMarket();
  const companies = market.securities.filter((s) => s.assetClass === "equity").length;
  const rules = [
    ["Like with like", "A fund is ranked only against funds in its own category, over the same dates, using direct plans."],
    ["Missing is never zero", "When there is not enough history, the page says so. The fund is left out of the ranking and out of the count."],
    ["Estimates are labelled", "Anything modelled, such as a stress test, is marked as an estimate and kept apart from history."],
  ];
  const data = [
    ["What is invented", `Prices of ${companies} companies and ${market.securities.length - companies} bonds, from ${day(market.dates[0])} to ${day(market.asOf)}. Names of funds, people and companies are made up.`],
    ["What is calculated", `Everything else. The NAVs of the ${getFunds().length} funds follow from their monthly holdings minus costs. Assets follow from NAV growth plus flows. So every chart agrees with the others.`],
    ["What looks familiar", "The market falls in early 2020 and in 2022, as real markets did, but the size and dates are not copied from any index."],
    ["What is simplified", "Funds trade once a month. There are no dividends, taxes or exit charges. Company size, style and P/E stay fixed over time."],
  ];
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <h1 className="text-4xl sm:text-5xl">How every number is worked out</h1>
      <p className="mt-4 max-w-prose text-lg text-muted">{METHOD_COUNT} measures, each with a plain explanation, its formula and what to watch out for.</p>
      <dl className="mt-8 grid gap-x-10 gap-y-5 border-y border-line py-6 md:grid-cols-3">
        {rules.map(([k, v]) => <div key={k}><dt className="font-semibold">{k}</dt><dd className="mt-1 text-muted">{v}</dd></div>)}
      </dl>
      <MethodList />
      <section id="data" className="mt-16">
        <h2 className="text-3xl">Where the data comes from</h2>
        <dl className="mt-4 border-t border-line">
          {data.map(([k, v]) => <div key={k} className="grid gap-1 border-b border-line py-4 md:grid-cols-[14rem_1fr]"><dt className="font-semibold">{k}</dt><dd className="max-w-prose">{v}</dd></div>)}
        </dl>
      </section>
    </div>
  );
}
