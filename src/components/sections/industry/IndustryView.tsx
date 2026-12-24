"use client";

import { useMemo, useState } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart } from "@/components/charts/LineChart";
import { EvidenceButton, useEvidence } from "@/components/evidence/EvidenceProvider";
import { Facts } from "@/components/sections/fund/tabs/shared";
import { Loading } from "@/components/ui/Loading";
import { Segmented } from "@/components/ui/Segmented";
import { COLORS, FAMILY_COLOR } from "@/config/theme";
import { CATEGORIES } from "@/config/universe";
import { FAMILIES, YEAR, assetChange, houseShares, inFamily, sumAssets, type Family, type HouseShare } from "@/lib/calculations/industry";
import { FILES, useFiles } from "@/lib/data/client";
import { flowEvidence, shareChangeEvidence, shareEvidence, topThreeEvidence } from "@/lib/evidence/industry";
import { compactCrore, crore, given, num, pct, quarter, signedCrore } from "@/lib/format";
import type { AssetGroup, CategoryId } from "@/types";

type Scope = "all" | CategoryId;
const bps = (v: number) => {
  const n = Math.round(v * 10_000);
  return n === 0 ? "No change" : `${n > 0 ? "+" : "−"}${Math.abs(n)} bps`;
};
const house = (name: string) => name.replace(/ Mutual Fund$/, "");
/** Fund houses listed before the reader asks for the rest. */
const FIRST = 15;

export function IndustryView({ quarters }: { quarters: string[] }) {
  const [scope, setScope] = useState<Scope>("all");
  const houses = useFiles<AssetGroup[]>([FILES.industry(scope)]);
  const categories = useFiles<AssetGroup[]>([FILES.industry("categories")]);
  const scopeName = scope === "all" ? "all funds" : `${CATEGORIES.find((c) => c.id === scope)!.name} funds`;
  return (
    <>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Segmented label="Category" options={[{ id: "all" as Scope, name: "All funds" }, ...CATEGORIES]} value={scope} onChange={setScope} />
        <p className="text-sm text-muted">Applies to everything about fund houses.</p>
      </div>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-2">
        {houses.status === "ready" ? <Houses key={scope} groups={houses.data[0]} quarters={quarters} scope={scopeName} /> : <div className="xl:col-span-2"><Loading files={houses} what="the fund houses" shape={{ cards: ["half", "half", "wide"] }} /></div>}
        {categories.status === "ready" ? (
          <>
            <FamilySizes categories={categories.data[0]} quarters={quarters} />
            <CategoryFlows categories={categories.data[0]} quarters={quarters} />
          </>
        ) : (
          <div className="xl:col-span-2"><Loading files={categories} what="the categories" shape={{ cards: ["wide", "wide"] }} /></div>
        )}
      </div>
    </>
  );
}

interface HouseProps {
  groups: AssetGroup[];
  quarters: string[];
  scope: string;
}

function Houses({ groups, quarters, scope }: HouseProps) {
  const houses = useMemo(() => houseShares(groups), [groups]);
  const change = assetChange(groups);
  const top3 = houses.slice(0, 3);
  const explain = (measure: string, show: "flow" | "closing" | "growth") => () => flowEvidence({ title: `All fund houses, ${scope}`, measure, groups, quarters, back: YEAR, show });
  return (
    <>
      <Facts
        items={[
          { label: "Assets managed", value: crore(change.closing), note: `${houses.length} fund houses`, evidence: explain("Assets managed", "closing") },
          { label: "Change in a year", value: pct(change.closing / change.opening - 1), note: signedCrore(change.closing - change.opening), evidence: explain("Change in a year", "growth") },
          { label: "From investors", value: given(change.flow, signedCrore), note: given(change.market, (v) => `Market: ${signedCrore(v)}`), evidence: explain("From investors in a year", "flow") },
          { label: "Held by the top three", value: pct(top3.reduce((s, h) => s + h.share, 0), 0), note: top3.map((h) => house(h.name)).join(", "), evidence: () => topThreeEvidence(houses, scope) },
        ]}
      />
      <Shares houses={houses} groups={groups} quarters={quarters} scope={scope} />
      <HouseFlows houses={houses} groups={groups} quarters={quarters} />
    </>
  );
}

function Shares({ houses, groups, quarters, scope }: HouseProps & { houses: HouseShare[] }) {
  const [chosen, setChosen] = useState(houses[0].name);
  const [all, setAll] = useState(false);
  const own = houses.find((h) => h.name === chosen)!;
  const max = houses[0].share;
  const gainer = [...houses].sort((a, b) => b.change - a.change)[0];
  const lines = useMemo(() => {
    const total = sumAssets(groups);
    const aum = groups.find((g) => g.name === chosen)!.aum;
    const first = Math.max(0, aum.findIndex((v) => v > 0));
    return [{ name: chosen, color: COLORS.fund, width: 2.5, series: { dates: quarters.slice(first), values: aum.slice(first).map((v, i) => v / total[first + i]) } }];
  }, [groups, chosen, quarters]);
  const { dates, values } = lines[0].series;
  return (
    <>
      <ChartCard
        title="Market share of each fund house" method="share"
        reading={`${gainer.name} gained most in a year (${bps(gainer.change)}). Select a name to see its history, or a figure to see where it came from. 100 bps is one percentage point.`}
        table={{ head: ["Fund house", "Average assets", "Share", "Change in a year"], rows: houses.map((h) => [h.name, crore(h.aum), pct(h.share, 2), bps(h.change)]) }}
      >
        <ol className="text-sm">
          {houses.slice(0, all ? undefined : FIRST).map((h, i) => (
            <li key={h.name}>
              <div className={`grid min-h-11 grid-cols-[1fr_3rem_4.25rem] items-center gap-2 rounded-[4px] px-1 text-right sm:grid-cols-[1fr_3rem_4.75rem] ${h.name === chosen ? "bg-mist font-bold" : "hover:bg-mist"}`}>
                <button
                  type="button"
                  aria-pressed={h.name === chosen}
                  onClick={() => setChosen(h.name)}
                  className="grid min-h-11 grid-cols-[1.25rem_5.5rem_1fr] items-center gap-2 text-left sm:grid-cols-[1.25rem_9.5rem_1fr]"
                >
                  <span className="text-muted">{i + 1}</span>
                  <span title={h.name} className="truncate underline underline-offset-4">{house(h.name)}</span>
                  <span aria-hidden="true" className="h-3.5"><span className="block h-full rounded-[4px]" style={{ width: `${(h.share / max) * 100}%`, background: h.name === chosen ? COLORS.fund : COLORS.quiet }} /></span>
                </button>
                <EvidenceButton className="min-h-11" label={`${h.name}, share ${pct(h.share)}`} evidence={() => shareEvidence(houses, h.name, scope)}>{pct(h.share)}</EvidenceButton>
                <EvidenceButton className="min-h-11 text-xs" label={`${h.name}, change in a year ${bps(h.change)}`} evidence={() => shareChangeEvidence(houses, h.name, scope, quarters)}>{bps(h.change)}</EvidenceButton>
              </div>
            </li>
          ))}
        </ol>
        {houses.length > FIRST && (
          <button type="button" onClick={() => setAll(!all)} className="mt-3 min-h-10 self-start rounded-card border border-line px-4 text-sm font-medium hover:border-brand hover:text-brand">{all ? `Show the largest ${FIRST}` : `Show all ${houses.length}`}</button>
        )}
      </ChartCard>
      <ChartCard
        title={`${own.name} over time`} method="share"
        reading={`Its share of ${scope} was ${pct(values[0])} in ${quarter(dates[0])} and is ${pct(values.at(-1)!)} now. It manages ${crore(own.aum)}.`}
        table={{ head: ["Quarter", "Share"], rows: dates.map((d, i) => [quarter(d), pct(values[i], 2)]).reverse() }}
        note="Share of average assets in each quarter."
      >
        <LineChart lines={lines} format={(x) => pct(x, 2)} axisFormat={(x) => pct(x)} min={0} height={400} label={`Market share of ${own.name} by quarter`} />
      </ChartCard>
    </>
  );
}

function HouseFlows({ houses, groups, quarters }: Omit<HouseProps, "scope"> & { houses: HouseShare[] }) {
  const show = useEvidence();
  const known = houses.filter((h): h is HouseShare & { flow: number } => h.flow !== null).sort((a, b) => b.flow - a.flow);
  if (!known.length) return null;
  // Both ends of a long list; the ones in the middle barely moved.
  const rows = known.length > 14 ? [...known.slice(0, 9), ...known.slice(-5)] : known;
  const losing = known.filter((r) => r.flow < 0).length;
  return (
    <ChartCard
      className="xl:col-span-2"
      title="Where investors moved their money, by fund house" method="flows"
      reading={`${known[0].name} took in the most over a year, about ${crore(known[0].flow)}. ${losing ? `Investors took out more than they put in at ${losing} of ${known.length} fund houses.` : "Every fund house took in more than it paid out."}`}
      table={{ head: ["Fund house", "Net flow in a year", "As a share of assets"], rows: known.map((r) => [r.name, signedCrore(r.flow), pct(r.flow / r.aum)]) }}
      note={`₹ crore, estimated. ${rows.length < known.length ? "The nine largest inflows and the five weakest; “View data” lists every fund house. " : ""}Select a bar for the detail.`}
    >
      <BarChart
        horizontal
        showValues
        categories={rows.map((r) => house(r.name))}
        series={[{ name: "Net flow", color: COLORS.fund, negativeColor: COLORS.below, values: rows.map((r) => r.flow) }]}
        format={compactCrore}
        height={60 + rows.length * 32}
        onSelect={(i) => show(flowEvidence({ title: rows[i].name, measure: "Net flow in a year", groups: groups.filter((g) => g.name === rows[i].name), quarters, back: YEAR, show: "flow" }))}
        label="Net flow over a year by fund house"
      />
    </ChartCard>
  );
}

interface CategoryProps {
  categories: AssetGroup[];
  quarters: string[];
}

function FamilySizes({ categories, quarters }: CategoryProps) {
  const lines = useMemo(() => FAMILIES.map((f) => ({ name: f, color: FAMILY_COLOR[f], stack: "size", width: 0, series: { dates: quarters, values: sumAssets(inFamily(categories, f)) } })).filter((l) => l.series.values.length), [categories, quarters]);
  const now = lines.map((l) => ({ name: l.name, first: l.series.values[0], last: l.series.values.at(-1)! })).sort((a, b) => b.last - a.last);
  const total = now.reduce((s, n) => s + n.last, 0);
  const before = now.reduce((s, n) => s + n.first, 0);
  return (
    <ChartCard
      className="xl:col-span-2"
      title="Size of the whole industry" method="flows"
      reading={`Mutual funds manage ${crore(total)}, ${num(total / before, 1)} times as much as in ${quarter(quarters[0])}. ${now[0].name} hold the most, ${pct(now[0].last / total, 0)}.`}
      legend={lines}
      table={{ head: ["Quarter", ...lines.map((l) => l.name)], rows: quarters.map((d, i) => [quarter(d), ...lines.map((l) => crore(l.series.values[i]))]).reverse() }}
      note="₹ crore, average over each quarter, stacked. 1L is 1 lakh crore."
    >
      <LineChart lines={lines} format={crore} axisFormat={compactCrore} min={0} height={360} label="Assets of each kind of fund by quarter, stacked" />
    </ChartCard>
  );
}

function CategoryFlows({ categories, quarters }: CategoryProps) {
  const show = useEvidence();
  const [family, setFamily] = useState<Family>("Share funds");
  const [span, setSpan] = useState("1");
  const back = Number(span) * YEAR;
  const groups = useMemo(() => inFamily(categories, family).filter((g) => g.aum.at(-1)! > 0), [categories, family]);
  const rows = groups.map((g) => ({ group: g, name: g.name.replace(/ Fund$/, ""), ...assetChange([g], back) })).filter((r) => r.flow !== null).sort((a, b) => b.closing - a.closing);
  const top = [...rows].sort((a, b) => b.flow! - a.flow!)[0];
  const text = span === "1" ? "a year" : `${span} years`;
  return (
    <ChartCard
      className="xl:col-span-2"
      title="Why each category grew" method="flows"
      reading={top ? `${top.name} drew the most new money over ${text}, about ${signedCrore(top.flow!)}. The green bars are market movement, which investors did not cause.` : "No flow estimates are available for this group."}
      controls={
        <div className="flex max-w-full flex-wrap gap-2">
          <Segmented label="Kind of fund" options={FAMILIES.map((f) => ({ id: f, name: f }))} value={family} onChange={setFamily} />
          <Segmented label="Period" options={[{ id: "1", name: "1Y" }, { id: "3", name: "3Y" }, { id: "5", name: "5Y" }]} value={span} onChange={setSpan} />
        </div>
      }
      legend={[{ name: "Investors", color: COLORS.fund }, { name: "Market", color: COLORS.green }]}
      table={{ head: ["Category", "Start", "Investors", "Market", "Not split", "End"], rows: rows.map((r) => [r.name, crore(r.opening), given(r.flow, signedCrore), given(r.market, signedCrore), signedCrore(r.unsplit), crore(r.closing)]) }}
      note="₹ crore, estimated. Growth that cannot be split, such as a fund’s first quarter, is in the data table. Select a category for the detail."
    >
      <BarChart
        horizontal
        categories={rows.map((r) => r.name)}
        series={[{ name: "Investors", color: COLORS.fund, values: rows.map((r) => r.flow) }, { name: "Market", color: COLORS.green, values: rows.map((r) => r.market) }]}
        format={signedCrore}
        axisFormat={compactCrore}
        height={80 + rows.length * 36}
        onSelect={(i) => show(flowEvidence({ title: rows[i].group.name, measure: `Growth over ${text}`, groups: [rows[i].group], quarters, back, show: "growth" }))}
        label={`Change in assets by category over ${text}, split between investors and the market`}
      />
    </ChartCard>
  );
}
