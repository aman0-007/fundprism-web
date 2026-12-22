"use client";

import { useMemo, useState } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { WaterfallChart } from "@/components/charts/WaterfallChart";
import { EvidenceButton, useEvidence } from "@/components/evidence/EvidenceProvider";
import { Segmented } from "@/components/ui/Segmented";
import { COLORS } from "@/config/theme";
import type { AttributionData, AttributionPeriod, ContributorRow } from "@/lib/data/tabs/attribution";
import { bridgeEvidence, contributionEvidence, sectorEvidence, type BridgeStep } from "@/lib/evidence/attribution";
import { day, pct, points } from "@/lib/format";
import { TabGrid, two, wide } from "./shared";

const PERIODS = [
  { id: "12", name: "1Y" },
  { id: "36", name: "3Y" },
  { id: "60", name: "5Y" },
  { id: "120", name: "10Y" },
];

export function AttributionTab({ data }: { data: AttributionData }) {
  const [period, setPeriod] = useState(data.periods["36"] ? "36" : "12");
  const p = data.periods[period]!;
  return (
    <div className="min-w-0">
      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Segmented label="Period" options={PERIODS.map((o) => ({ ...o, disabled: !data.periods[o.id] }))} value={period} onChange={setPeriod} />
        <p className="text-sm text-muted">{day(p.from)} to {day(data.asOf)}. Total returns over the whole period, not yearly.</p>
      </div>
      <TabGrid>
        <Bridge data={data} p={p} />
        <SectorEffects data={data} p={p} />
        <Contributors title="Added most" data={data} p={p} rows={p.best} />
        <Contributors title="Took away most, or added least" data={data} p={p} rows={p.worst} />
      </TabGrid>
    </div>
  );
}

type Props = { data: AttributionData; p: AttributionPeriod };

const STEPS: BridgeStep[] = ["index", "allocation", "selection", "interaction", "residual", "fund"];

function Bridge({ data, p }: Props) {
  const show = useEvidence();
  const r = p.result;
  const debt = data.meta.assetClass === "debt";
  const picks = debt ? "Bond selection" : "Stock selection";
  const steps = useMemo(
    () => [
      { name: "Index", value: r.benchmark, total: true },
      { name: debt ? "Issuer-type weights" : "Sector weights", value: r.allocation },
      { name: picks, value: r.selection },
      { name: "Both together", value: r.interaction },
      { name: "Costs and cash", value: r.residual },
      { name: "Fund", value: r.fund, total: true },
    ],
    [r, debt, picks],
  );
  const parts = steps.slice(1, 5).sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const gap = r.fund - r.benchmark;
  return (
    <ChartCard
      className={wide}
      title="From the index return to the fund return" method="attribution"
      reading={`The fund finished ${points2(Math.abs(gap)).replace("+", "")} ${gap >= 0 ? "ahead of" : "behind"} its index. The largest single reason was ${parts[0].name.toLowerCase()} (${points2(parts[0].value)}).`}
      table={{ head: ["Step", "Value"], rows: steps.map((s) => [s.name, s.total ? two(s.value) : points(s.value, 2)]) }}
      note="Brinson-Fachler method, linked month by month. The parts add up exactly. Select a bar to see where it came from."
    >
      <WaterfallChart steps={steps} format={two} stepFormat={points2} axisFormat={pct} onSelect={(i) => show(bridgeEvidence(data, p, STEPS[i], steps[i].name))} label={`Attribution from index return ${pct(r.benchmark)} to fund return ${pct(r.fund)}`} />
      <dl className="mt-4 grid gap-x-8 gap-y-3 border-t border-line pt-4 text-sm sm:grid-cols-2">
        <Term name={steps[1].name}>Holding more of what did well, or less of what did badly.</Term>
        <Term name={picks}>Picking better or worse {debt ? "bonds" : "companies"} than the index inside each group.</Term>
        <Term name="Both together">Picking well in a group the fund also held more of. Also called interaction.</Term>
        <Term name="Costs and cash">Fees, less interest earned on cash. The holdings alone do not explain it.</Term>
      </dl>
    </ChartCard>
  );
}
const points2 = (v: number) => points(v, 2);

const Term = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div><dt className="font-semibold">{name}</dt><dd className="text-muted">{children}</dd></div>
);

function SectorEffects({ data, p }: Props) {
  const show = useEvidence();
  const debt = data.meta.assetClass === "debt";
  const rows = useMemo(
    () => p.result.sectors.map((s) => ({ ...s, picks: s.selection + s.interaction, total: s.allocation + s.selection + s.interaction })).sort((a, b) => b.total - a.total),
    [p],
  );
  const best = rows[0];
  const worst = rows[rows.length - 1];
  return (
    <ChartCard
      className={wide}
      title={debt ? "Which issuer types helped or hurt" : "Which sectors helped or hurt"} method="attribution"
      reading={`Best: ${best.sector.toLowerCase()} (${points(best.total, 2)}). Worst: ${worst.sector.toLowerCase()} (${points(worst.total, 2)}).`}
      legend={[{ name: "From how much it held", color: COLORS.green }, { name: "From what it picked", color: COLORS.fund }]}
      table={{ head: ["Group", "Weights", "Selection", "Both together", "Total"], rows: rows.map((s) => [s.sector, points2(s.allocation), points2(s.selection), points2(s.interaction), points2(s.total)]) }}
      note="Selection here includes the “both together” effect. Select a group to see where it came from."
    >
      <BarChart
        horizontal
        categories={rows.map((s) => s.sector)}
        series={[
          { name: "From how much it held", color: COLORS.green, values: rows.map((s) => s.allocation) },
          { name: "From what it picked", color: COLORS.fund, values: rows.map((s) => s.picks) },
        ]}
        format={points2}
        axisFormat={debt ? points2 : points}
        height={60 + rows.length * 44}
        onSelect={(i) => show(sectorEvidence(data, p, rows[i].sector))}
        label="Attribution effects by sector"
      />
    </ChartCard>
  );
}

function Contributors({ title, rows, data, p }: Props & { title: string; rows: ContributorRow[] }) {
  const top = Math.max(...rows.map((r) => Math.abs(r.value)));
  return (
    <ChartCard
      title={title}
      method="contribution"
      reading="Points of the fund’s total return that came from each holding."
      table={{ head: ["Holding", "Sector", "Contribution", "Average weight", "Its own return"], rows: rows.map((r) => [r.name, r.sector, points2(r.value), two(r.averageWeight), pct(r.ownReturn)]) }}
      note="Own return covers the whole period, even if it was held for part of it."
    >
      <ol className="space-y-4 py-2 text-sm">
        {rows.map((r) => (
          <li key={r.name}>
            <p className="flex justify-between gap-3"><span className="font-semibold">{r.name}</span><span className="font-semibold"><EvidenceButton label={`${r.name}: ${points2(r.value)}`} evidence={() => contributionEvidence(data, p, r)}>{points2(r.value)}</EvidenceButton></span></p>
            <div className="mt-1 h-3 rounded-[4px] bg-mist"><div className="h-full rounded-[4px]" style={{ width: `${(Math.abs(r.value) / top) * 100}%`, background: r.value < 0 ? COLORS.below : COLORS.fund }} /></div>
            <p className="mt-1 text-xs text-muted">{r.sector}. Average weight {pct(r.averageWeight)}. Itself returned {pct(r.ownReturn)}.</p>
          </li>
        ))}
      </ol>
    </ChartCard>
  );
}
