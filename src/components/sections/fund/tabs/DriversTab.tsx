"use client";

import { useState } from "react";
import { ChartCard } from "@/components/charts/ChartCard";
import { WaterfallChart } from "@/components/charts/WaterfallChart";
import { useEvidence } from "@/components/evidence/EvidenceProvider";
import { Segmented } from "@/components/ui/Segmented";
import { FACTORS } from "@/config/factors";
import { COLORS } from "@/config/theme";
import type { DriverPeriod, DriversData } from "@/lib/data/tabs/drivers";
import type { Evidence } from "@/lib/evidence";
import { bridgeReview, styleReview } from "@/lib/reviews/holdings";
import { day, monthYear, num, pct, points } from "@/lib/format";
import type { FactorExposure } from "@/types";
import type { TabProps } from "../FundView";
import { Facts, NotShown, TabGrid, two, whole, wide } from "./shared";

export function DriversTab({ data }: TabProps<DriversData>) {
  return (
    <TabGrid>
      <Bridge data={data} />
      <Style data={data} />
    </TabGrid>
  );
}

const PERIODS = [{ id: "12", name: "1Y" }, { id: "36", name: "3Y" }, { id: "60", name: "5Y" }];
const gap2 = (v: number) => points(v, 2);

/** Walks from the index's return to the fund's. */
function Bridge({ data }: { data: DriversData }) {
  const show = useEvidence();
  const [span, setSpan] = useState(data.periods["36"] ? "36" : "12");
  const p = data.periods[span];
  if (!p) {
    return (
      <ChartCard className={wide} title="Why it beat or trailed its index" method="drivers" reading="The gap between the fund and its index, split in two.">
        <NotShown>Not shown: the fund and {data.benchmarkName} need a year of history in common.</NotShown>
      </ChartCard>
    );
  }
  const gap = p.fund - p.index;
  const larger = Math.abs(p.alpha) >= Math.abs(p.marketRisk) ? "what the manager chose and charged" : `taking ${p.beta < 1 ? "less" : "more"} market risk than the index`;
  const steps = [
    { name: data.benchmarkName, value: p.index, total: true },
    { name: `${p.beta < 1 ? "Less" : "More"} market risk`, value: p.marketRisk },
    { name: "Everything else (alpha)", value: p.alpha },
    { name: "Fund", value: p.fund, total: true },
  ];
  return (
    <>
      <ChartCard
        className={wide}
        title="Why it beat or trailed its index" method="drivers"
        reading={`The fund returned ${pct(p.fund)} a year, ${points(Math.abs(gap)).replace("+", "")} ${gap >= 0 ? "more" : "less"} than its index. Most of that gap came from ${larger}.`}
        controls={<Segmented label="Period" options={PERIODS.map((o) => ({ ...o, disabled: !data.periods[o.id] }))} value={span} onChange={setSpan} />}
        table={{ head: ["Step", "A year"], rows: steps.map((s) => [s.name, s.total ? two(s.value) : gap2(s.value)]) }}
        review={() => bridgeReview(p)}
        note={`${p.months} full months, ${monthYear(p.from)} to ${monthYear(p.to)}. Select a bar to see the sum.`}
      >
        <WaterfallChart steps={steps} format={pct} stepFormat={points} axisFormat={whole} onSelect={(i) => show(stepEvidence(data, p, i))} label="Steps from the index return to the fund return" />
      </ChartCard>
      <Facts
        items={[
          { label: "Beta", value: num(p.beta), note: `Moves ${num(p.beta)}% when the index moves 1%`, evidence: () => stepEvidence(data, p, 1) },
          { label: "From market risk", value: points(p.marketRisk), note: "A year", evidence: () => stepEvidence(data, p, 1) },
          { label: "Alpha", value: points(p.alpha), note: "A year, after costs", evidence: () => stepEvidence(data, p, 2) },
          { label: "Yearly cost", value: data.meta.ter === null ? "Not available" : `${num(data.meta.ter)}%`, note: "Already taken out of alpha" },
        ]}
      />
    </>
  );
}

function stepEvidence(data: DriversData, p: DriverPeriod, step: number): Evidence {
  const base = { title: data.meta.name, method: "drivers", facts: [["Fund return a year", two(p.fund)], [`${data.benchmarkName}, a year`, two(p.index)], ["Beta", num(p.beta, 3)], ["Risk-free rate", two(p.riskFree)], ["Based on", `${p.months} monthly returns, ${monthYear(p.from)} to ${monthYear(p.to)}`]] as Evidence["facts"] };
  const parts = `${two(p.index)} ${gap2(p.marketRisk).replace(" pts", "%")} ${gap2(p.alpha).replace(" pts", "%")}`;
  if (step === 1) {
    return { ...base, measure: "Gap from market risk", value: gap2(p.marketRisk), working: [
      { formula: "Market risk part = (beta − 1) × (index return − risk-free rate)", filled: `(${num(p.beta, 3)} − 1) × (${two(p.index)} − ${two(p.riskFree)}) = ${gap2(p.marketRisk)}` },
      { formula: "What it means", filled: p.beta < 1 ? "The fund moved less than its index. That costs return when the market does well and helps when it does badly." : "The fund moved more than its index. That adds return when the market does well and hurts when it does badly." },
    ] };
  }
  if (step === 2) {
    return { ...base, measure: "Gap from everything else (alpha)", value: gap2(p.alpha), working: [
      { formula: "Alpha = fund return − index return − market risk part", filled: `${two(p.fund)} − ${two(p.index)} − (${gap2(p.marketRisk)}) = ${gap2(p.alpha)}` },
      { formula: "What it holds", filled: "Stock picks, sectors, style, cash and costs together. Over a short period much of it is luck." },
    ] };
  }
  return { ...base, measure: step ? "Fund return a year" : "Index return a year", title: step ? data.meta.name : data.benchmarkName, value: two(step ? p.fund : p.index), working: [{ formula: "Index + market risk + alpha = fund", filled: `${parts} = ${two(p.fund)}` }] };
}

/** A t-value under 2 means the tilt could easily be chance. */
const CLEAR = 2;

function Style({ data }: { data: DriversData }) {
  const f = data.factors;
  if (!f) {
    return (
      <ChartCard className={wide} title="Which kinds of company it leans towards" method="factors" reading="Measured from three years of monthly returns.">
        <NotShown>Not shown: this needs three years of history.</NotShown>
      </ChartCard>
    );
  }
  return <StyleChart data={data} f={f} />;
}

function StyleChart({ data, f }: { data: DriversData; f: FactorExposure }) {
  const rows = FACTORS.flatMap((x) => {
    const e = f.factors.find((y) => y.id === x.id);
    return e ? [{ ...x, ...e, clear: Math.abs(e.t) >= CLEAR }] : [];
  });
  const clear = rows.filter((r) => r.clear);
  const top = Math.max(0.3, ...rows.map((r) => Math.abs(r.beta)));
  const market = f.factors.find((x) => x.id === "MKT_RF");
  return (
    <ChartCard
      className={wide}
      title="Which kinds of company it leans towards" method="factors"
      reading={clear.length ? `Clear lean: ${clear.map((r) => (r.beta > 0 ? r.more : r.less)).join(", ")}.` : "No clear lean. Its returns look much like the market’s, without a strong style."}
      table={{ head: ["Trait", "Lean", "t-value", "Clear?"], rows: rows.map((r) => [r.name, num(r.beta), num(r.t, 1), r.clear ? "Yes" : "Could be chance"]) }}
      review={() => styleReview(f, rows)}
      note={`${f.months} months to ${day(f.asOf)}. The market and these traits explain ${pct(f.explained, 0)} of the fund’s monthly moves${market ? `; its market beta here is ${num(market.beta)}` : ""}.`}
    >
      <ul className="space-y-4 py-2 text-sm">
        {rows.map((r) => (
          <li key={r.id} className="grid items-center gap-x-5 gap-y-1.5 sm:grid-cols-[13rem_1fr_10.5rem]">
            <span><span className="block font-semibold">{r.name}</span><span className="text-muted">{r.beta >= 0 ? r.more : r.less}</span></span>
            <span aria-hidden="true" className="relative h-5 rounded-[4px] bg-mist">
              <span className="absolute inset-y-0 rounded-[4px]" style={{ left: r.beta < 0 ? `${50 - (Math.abs(r.beta) / top) * 50}%` : "50%", width: `${(Math.abs(r.beta) / top) * 50}%`, background: r.beta < 0 ? COLORS.below : COLORS.fund, opacity: r.clear ? 1 : 0.35 }} />
              <span className="absolute -inset-y-1 left-1/2 border-l-2 border-[var(--c-guide)]" />
            </span>
            <span className="sm:text-right"><span className="font-semibold">{num(r.beta)}</span> <span className="text-muted">{r.clear ? "Clear" : "Could be chance"}</span></span>
          </li>
        ))}
      </ul>
    </ChartCard>
  );
}
