"use client";

import { useMemo, useState } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart } from "@/components/charts/LineChart";
import { Facts } from "@/components/sections/fund/tabs/shared";
import { EvidenceButton, useEvidence } from "@/components/evidence/EvidenceProvider";
import { Segmented } from "@/components/ui/Segmented";
import { CATEGORY_COLOR, COLORS } from "@/config/theme";
import { CATEGORIES } from "@/config/universe";
import { assetChange, houseShares, sumMonths, type FundAssets, type HouseShare } from "@/lib/calculations/industry";
import { flowEvidence, shareChangeEvidence, shareEvidence, topThreeEvidence } from "@/lib/evidence/industry";
import { compactCrore, crore, monthYear, num, pct, signedCrore } from "@/lib/format";
import type { CategoryId } from "@/types";

type Scope = "all" | CategoryId;
interface Props {
  funds: FundAssets[];
  dates: string[];
}
const bps = (v: number) => {
  const n = Math.round(v * 10_000);
  return n === 0 ? "No change" : `${n > 0 ? "+" : "−"}${Math.abs(n)} bps`;
};

export function IndustryView({ funds, dates }: Props) {
  const [scope, setScope] = useState<Scope>("all");
  const shown = useMemo(() => (scope === "all" ? funds : funds.filter((f) => f.category === scope)), [funds, scope]);
  const houses = useMemo(() => houseShares(shown), [shown]);
  const change = assetChange(shown, 12);
  const top3 = houses.slice(0, 3).reduce((s, h) => s + h.share, 0);
  const scopeName = scope === "all" ? "all categories" : CATEGORIES.find((c) => c.id === scope)!.name;
  const total = (measure: string, show: "flow" | "closing" | "growth") => () => flowEvidence({ title: scope === "all" ? "All fund houses" : `${scopeName} funds`, measure, funds: shown, dates, back: 12, show });
  return (
    <>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Segmented label="Category" options={[{ id: "all", name: "All categories" }, ...CATEGORIES] as { id: Scope; name: string }[]} value={scope} onChange={setScope} />
        <p className="text-sm text-muted">Applies to everything about fund houses.</p>
      </div>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-2">
        <Facts
          items={[
            { label: "Assets managed", value: crore(change.closing), note: `${shown.length} funds`, evidence: total("Assets managed", "closing") },
            { label: "Change in 12 months", value: pct(change.closing / change.opening - 1), note: signedCrore(change.closing - change.opening), evidence: total("Change in 12 months", "growth") },
            { label: "From investors", value: signedCrore(change.flow), note: `Market: ${signedCrore(change.market)}`, evidence: total("From investors, 12 months", "flow") },
            { label: "Held by the top three", value: pct(top3, 0), note: houses.slice(0, 3).map((h) => h.name.split(" ")[0]).join(", "), evidence: () => topThreeEvidence(houses, scopeName) },
          ]}
        />
        <Shares key={scope} houses={houses} funds={shown} dates={dates} scope={scopeName} />
        <HouseFlows houses={houses} funds={shown} dates={dates} />
        <CategorySizes funds={funds} dates={dates} />
        <CategoryFlows funds={funds} dates={dates} />
      </div>
    </>
  );
}

function Shares({ houses, funds, dates, scope }: { houses: HouseShare[]; funds: FundAssets[]; dates: string[]; scope: string }) {
  const [chosen, setChosen] = useState(houses[0].amcId);
  const house = houses.find((h) => h.amcId === chosen)!;
  const max = houses[0].share;
  const gainer = [...houses].sort((a, b) => b.change - a.change)[0];
  const lines = useMemo(() => {
    const all = sumMonths(funds, "aum");
    const own = sumMonths(funds.filter((f) => f.amcId === chosen), "aum");
    return [{ name: house.name, color: COLORS.fund, width: 2.5, series: { dates, values: own.map((v, i) => v / all[i]) } }];
  }, [funds, chosen, dates, house]);
  const v = lines[0].series.values;
  return (
    <>
      <ChartCard
        title="Market share of each fund house" method="share"
        reading={`${gainer.name} gained most in 12 months (${bps(gainer.change)}). Select a name to see its history, or a figure to see where it came from. 100 bps is one percentage point.`}
        table={{ head: ["Fund house", "Assets", "Share", "12M change"], rows: houses.map((h) => [h.name, crore(h.aum), pct(h.share, 2), bps(h.change)]) }}
      >
        <ol className="text-sm">
          {houses.map((h, i) => (
            <li key={h.amcId}>
              <div className={`grid min-h-11 grid-cols-[1fr_3rem_4.25rem] items-center text-right gap-2 rounded-[4px] px-1 sm:grid-cols-[1fr_3rem_4.75rem] ${h.amcId === chosen ? "bg-mist font-bold" : "hover:bg-mist"}`}>
              <button
                type="button"
                aria-pressed={h.amcId === chosen}
                onClick={() => setChosen(h.amcId)}
                className="grid min-h-11 grid-cols-[1.25rem_4.75rem_1fr] items-center gap-2 text-left sm:grid-cols-[1.25rem_8.5rem_1fr]"
              >
                <span className="text-muted">{i + 1}</span>
                <span className="truncate underline underline-offset-4">{h.name.replace(" Mutual Fund", "")}</span>
                <span aria-hidden="true" className="h-3.5"><span className="block h-full rounded-r-[3px]" style={{ width: `${(h.share / max) * 100}%`, background: h.amcId === chosen ? COLORS.fund : "#a9b5c6" }} /></span>
              </button>
              <EvidenceButton className="min-h-11" label={`${h.name}, share ${pct(h.share)}`} evidence={() => shareEvidence(houses, funds, h.amcId, scope)}>{pct(h.share)}</EvidenceButton>
              <EvidenceButton className="min-h-11 text-xs" label={`${h.name}, 12-month change ${bps(h.change)}`} evidence={() => shareChangeEvidence(houses, h.amcId, scope, dates)}>{bps(h.change)}</EvidenceButton>
              </div>
            </li>
          ))}
        </ol>
      </ChartCard>
      <ChartCard
        title={`${house.name} over ten years`}
        reading={`Share was ${pct(v[0])} in ${monthYear(dates[0])} and is ${pct(v.at(-1)!)} now. It manages ${crore(house.aum)}.`}
        table={{ head: ["Month", "Share"], rows: dates.map((d, i) => [monthYear(d), pct(v[i], 2)]).reverse() }}
        note="Share of the assets of the 12 sample fund houses."
      >
        <LineChart lines={lines} format={(x) => pct(x, 2)} axisFormat={(x) => pct(x)} min={0} height={400} label={`Market share of ${house.name} by month`} />
      </ChartCard>
    </>
  );
}

function HouseFlows({ houses, funds, dates }: { houses: HouseShare[]; funds: FundAssets[]; dates: string[] }) {
  const show = useEvidence();
  const rows = [...houses].sort((a, b) => b.flow - a.flow);
  const losing = rows.filter((r) => r.flow < 0).length;
  return (
    <ChartCard
      className="xl:col-span-2"
      title="Where investors moved their money, by fund house" method="flows"
      reading={`${rows[0].name} took in the most over 12 months, ${crore(rows[0].flow)}. ${losing ? `Investors took out more than they put in at ${losing} of ${rows.length} fund houses.` : "Every fund house took in more than it paid out."}`}
      table={{ head: ["Fund house", "Net flow, 12M", "As a share of assets"], rows: rows.map((r) => [r.name, signedCrore(r.flow), pct(r.flow / r.aum)]) }}
      note="₹ crore. Purchases minus withdrawals over 12 months. Select a bar for the detail."
    >
      <BarChart
        horizontal
        showValues
        categories={rows.map((r) => r.name.replace(" Mutual Fund", ""))}
        series={[{ name: "Net flow", color: COLORS.fund, negativeColor: COLORS.median, values: rows.map((r) => r.flow) }]}
        format={compactCrore}
        height={440}
        onSelect={(i) => show(flowEvidence({ title: rows[i].name, measure: "Net flow, 12 months", funds: funds.filter((f) => f.amcId === rows[i].amcId), dates, back: 12, show: "flow" }))}
        label="Twelve-month net flow by fund house"
      />
    </ChartCard>
  );
}

function CategorySizes({ funds, dates }: Props) {
  const lines = useMemo(() => CATEGORIES.map((c) => ({ name: c.name, color: CATEGORY_COLOR[c.id], stack: "size", width: 0, series: { dates, values: sumMonths(funds.filter((f) => f.category === c.id), "aum") } })), [funds, dates]);
  const now = lines.map((l) => ({ name: l.name, first: l.series.values[0], last: l.series.values.at(-1)! })).sort((a, b) => b.last - a.last);
  const total = now.reduce((s, n) => s + n.last, 0);
  const fastest = [...now].sort((a, b) => b.last / b.first - a.last / a.first)[0];
  return (
    <ChartCard
      className="xl:col-span-2"
      title="Size of each category"
      reading={`${now[0].name} is largest, with ${pct(now[0].last / total, 0)} of assets. ${fastest.name} grew fastest, to ${num(fastest.last / fastest.first, 1)} times its size ten years ago.`}
      legend={lines}
      table={{ head: ["Month", ...lines.map((l) => l.name)], rows: dates.map((d, i) => [monthYear(d), ...lines.map((l) => crore(l.series.values[i]))]).reverse() }}
      note="₹ crore, stacked. 1L is 1 lakh crore."
    >
      <LineChart lines={lines} format={crore} axisFormat={compactCrore} min={0} height={360} label="Assets in each category by month, stacked" />
    </ChartCard>
  );
}

function CategoryFlows({ funds, dates }: Props) {
  const show = useEvidence();
  const [span, setSpan] = useState("12");
  const back = Number(span);
  const rows = CATEGORIES.map((c) => ({ name: c.name, ...assetChange(funds.filter((f) => f.category === c.id), back) }));
  const top = [...rows].sort((a, b) => b.flow - a.flow)[0];
  const text = back === 12 ? "12 months" : `${back / 12} years`;
  return (
    <ChartCard
      className="xl:col-span-2"
      title="Why each category grew" method="flows"
      reading={`${top.name} drew the most new money over ${text}, ${signedCrore(top.flow)}. The green bars are market movement, which investors did not cause.`}
      controls={<Segmented label="Period" options={[{ id: "12", name: "1Y" }, { id: "36", name: "3Y" }, { id: "60", name: "5Y" }]} value={span} onChange={setSpan} />}
      legend={[{ name: "Investors", color: COLORS.fund }, { name: "Market", color: COLORS.green }]}
      table={{ head: ["Category", "Start", "Investors", "Market", "End"], rows: rows.map((r) => [r.name, crore(r.opening), signedCrore(r.flow), signedCrore(r.market), crore(r.closing)]) }}
      note="₹ crore. A fund that launched in the period counts as money from investors. Select a category for the detail."
    >
      <BarChart
        categories={rows.map((r) => r.name)}
        series={[{ name: "Investors", color: COLORS.fund, values: rows.map((r) => r.flow) }, { name: "Market", color: COLORS.green, values: rows.map((r) => r.market) }]}
        format={signedCrore}
        axisFormat={compactCrore}
        height={320}
        onSelect={(i) => show(flowEvidence({ title: `${CATEGORIES[i].name} funds`, measure: `Growth over ${text}`, funds: funds.filter((f) => f.category === CATEGORIES[i].id), dates, back, show: "growth" }))}
        label={`Change in assets by category over ${text}, split between investors and the market`}
      />
    </ChartCard>
  );
}
