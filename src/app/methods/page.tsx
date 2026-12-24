import type { Metadata } from "next";
import { MethodList } from "@/components/sections/methods/MethodList";
import { pageMeta } from "@/config/site";
import { METHOD_COUNT } from "@/config/methods";
import { CATEGORIES } from "@/config/universe";
import { getFund, getFunds, getIndustry, getMarket } from "@/lib/data/load";
import { day, quarter } from "@/lib/format";

export const metadata: Metadata = pageMeta({
  title: "How mutual fund measures are worked out",
  description: "The formula and a plain explanation for every measure on FundPrism, and where the data comes from.",
  path: "/methods/",
});

export default function MethodsPage() {
  const market = getMarket();
  const portfolios = getFunds().flatMap((f) => getFund(f.id).portfolio ?? []);
  const holdingsDate = portfolios.map((p) => p.asOf).sort().at(-1);
  const rules = [
    ["Like with like", "A fund is ranked only against funds in its own category, over the same dates, using direct plans."],
    ["Missing is never zero", "When there is not enough history, the page says so. The fund is left out of the ranking and out of the count."],
    ["Estimates are labelled", "Anything modelled, such as a stress test, is marked as an estimate and kept apart from history."],
  ];
  const data = [
    ["Funds", `${getFunds().length} direct plans with the growth option, in ${CATEGORIES.length} categories of share fund. Funds under six months old, and funds that have closed or merged, are left out.`],
    ["Prices", `Daily NAVs published by AMFI, from ${day(market.dates[0])} to ${day(market.asOf)}. Returns, ranks and risk figures are worked out here from those NAVs, with the formulas above.`],
    ["Indexes", `We do not have the official total return files, so each index is measured with an index fund that tracks it. That includes the index fund’s small cost, so the real index did slightly better. Most of these funds began in 2019 or later; charts say so when a comparison starts late. Multi cap funds are compared with the Nifty 500, because the index made for them only has prices from August 2024.`],
    ["Assets and flows", `Average assets of each quarter, published by AMFI, up to ${quarter(getIndustry().quarters.at(-1)!)}. Other sites often show the size on the last day of a month, so theirs can differ. Money coming in and going out is an estimate made from ours.`],
    ["Costs", "Total expense ratios published by AMFI, month by month since December 2023."],
    ["Holdings", `The latest monthly list${holdingsDate ? `, ${day(holdingsDate)}` : ""}, for ${portfolios.length} of the funds. Earlier months are not kept yet, so changes in a portfolio cannot be shown. A list that does not add up to between 95% and 105% is left out.`],
    ["Not available yet", `Fund managers, exit charges, smallest SIP, ${getFunds().some((f) => f.riskometer) ? "" : "official riskometer levels, "}company sectors and valuations. The pages leave these out instead of guessing.`],
    ["Updates", "The site is rebuilt every day. Figures can still contain errors made at the source, so check anything important with the fund house."],
  ];
  return (
    <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 sm:pt-10">
      <h1 className="text-3xl sm:text-[2.625rem]">How every number is worked out</h1>
      <p className="mt-3 max-w-prose text-muted sm:text-lg">{METHOD_COUNT} measures, each with a plain explanation, its formula and what to watch out for.</p>
      <dl className="card mt-8 grid gap-x-10 gap-y-5 p-6 md:grid-cols-3">
        {rules.map(([k, v]) => <div key={k}><dt className="font-semibold">{k}</dt><dd className="mt-1 text-muted">{v}</dd></div>)}
      </dl>
      <MethodList />
      <section id="data" className="mt-16">
        <h2 className="text-2xl">Where the data comes from</h2>
        <dl className="card mt-4 px-6">
          {data.map(([k, v]) => <div key={k} className="grid gap-1 border-b border-line py-4 last:border-0 md:grid-cols-[14rem_1fr]"><dt className="font-semibold">{k}</dt><dd className="max-w-prose">{v}</dd></div>)}
        </dl>
      </section>
    </div>
  );
}
