import type { AttributionData, AttributionPeriod, ContributorRow } from "@/lib/data/tabs/attribution";
import { day, monthYear, num, pct } from "@/lib/format";
import { after, gap, two, type Evidence } from ".";

export type BridgeStep = "index" | "allocation" | "selection" | "interaction" | "residual" | "fund";

const WHY = {
  allocation: "(fund weight − index weight) × (group’s return in the index − index return)",
  selection: "index weight × (fund’s return in the group − index’s return in the group)",
  interaction: "(fund weight − index weight) × (fund’s return in the group − index’s return in the group)",
};

/** One bar of the walk from the index return to the fund return. */
export function bridgeEvidence(data: AttributionData, p: AttributionPeriod, step: BridgeStep, name: string): Evidence {
  const r = p.result;
  const span = `${day(p.from)} to ${day(data.asOf)}`;
  if (step === "index" || step === "fund") {
    const [start, end] = step === "index" ? p.index : p.nav;
    const value = step === "index" ? r.benchmark : r.fund;
    const unit = step === "index" ? "level" : "NAV";
    return {
      measure: "Total return", title: step === "index" ? data.benchmarkName : data.meta.name, value: two(value),
      working: [{ formula: `Return = end ${unit} ÷ start ${unit} − 1`, filled: `${num(end, 4)} ÷ ${num(start, 4)} − 1 = ${two(value)}` }],
      facts: [["Period", span], ["Over", "The whole period, not yearly"], [step === "index" ? data.meta.name : data.benchmarkName, two(step === "index" ? r.fund : r.benchmark)], ["Fund minus index", gap(r.fund - r.benchmark)]],
      method: "attribution",
    };
  }
  if (step === "residual") {
    return {
      measure: name, title: data.meta.name, value: gap(r.residual),
      working: [
        { formula: "Gap to explain = fund return − index return", filled: `${two(r.fund)} − ${after(r.benchmark)} = ${gap(r.fund - r.benchmark)}` },
        { formula: "Less what the holdings explain (weights, selection, both together)", filled: `${gap(r.fund - r.benchmark)} − (${gap(r.allocation)}) − (${gap(r.selection)}) − (${gap(r.interaction)}) = ${gap(r.residual)}` },
      ],
      facts: [["Average yearly cost", `${num(p.averageTer)}%`], ["Average cash held", pct(p.averageCash)], ["Period", span]],
      method: "residual",
    };
  }
  const groups = [...r.sectors].sort((a, b) => b[step] - a[step]);
  const up = groups.filter((g) => g[step] > 0).reduce((s, g) => s + g[step], 0);
  return {
    measure: name, title: data.meta.name, value: gap(r[step]),
    working: [
      { formula: "Each month, for every group", filled: WHY[step] },
      { formula: "Groups that helped + groups that hurt", filled: `${gap(up)} + (${gap(r[step] - up)}) = ${gap(r[step])}` },
    ],
    facts: [["Helped most", `${groups[0].sector}, ${gap(groups[0][step])}`], ["Hurt most", `${groups.at(-1)!.sector}, ${gap(groups.at(-1)![step])}`], ["Months linked", String(p.months)], ["Period", span]],
    list: { heading: `All ${groups.length} groups`, rows: groups.map((g) => [g.sector, gap(g[step])]) },
    method: "attribution",
  };
}

/** One group's effect, with its biggest month worked out in full. */
export function sectorEvidence(data: AttributionData, p: AttributionPeriod, sector: string): Evidence {
  const at = p.result.sectors.findIndex((s) => s.sector === sector);
  const s = p.result.sectors[at];
  const k = s.biggest;
  const picks = s.selection + s.interaction;
  const held = (k.fundWeight - k.benchmarkWeight) * (k.benchmarkReturn - k.market);
  const month = monthYear(p.biggestMonths[at]);
  return {
    measure: `${sector}, ${p.months / 12} year${p.months > 12 ? "s" : ""}`, title: data.meta.name, value: gap(s.allocation + picks),
    working: [
      { formula: "Total = from how much it held + from what it picked", filled: `${gap(s.allocation)} + (${gap(picks)}) = ${gap(s.allocation + picks)}` },
      { formula: `Largest month, ${month}: from how much it held`, filled: `(${two(k.fundWeight)} − ${two(k.benchmarkWeight)}) × (${two(k.benchmarkReturn)} − ${after(k.market)}) = ${gap(held)}` },
      { formula: `Largest month, ${month}: from what it picked`, filled: `${two(k.fundWeight)} × (${two(k.fundReturn)} − ${after(k.benchmarkReturn)}) = ${gap(k.effect - held)}` },
    ],
    facts: [
      ["Fund’s average weight", two(s.fundWeight)], ["Index’s average weight", two(s.benchmarkWeight)], ["Held more or less", gap(s.fundWeight - s.benchmarkWeight)],
      [`Group’s return in the fund, ${month}`, two(k.fundReturn)], [`Group’s return in the index, ${month}`, two(k.benchmarkReturn)], [`Whole index, ${month}`, two(k.market)],
    ],
    method: "attribution",
  };
}

export function contributionEvidence(data: AttributionData, p: AttributionPeriod, row: ContributorRow): Evidence {
  const b = row.biggest;
  return {
    measure: "Part of the fund’s return", title: row.name, value: gap(row.value),
    working: [
      { formula: "Each month: fund’s value so far × weight × the holding’s return", filled: `Added over the ${row.monthsHeld} month${row.monthsHeld === 1 ? "" : "s"} it was held = ${gap(row.value)}` },
      { formula: `Its largest month, ${monthYear(b.month)}`, filled: `${num(b.growth, 4)} × ${two(b.weight)} × ${after(b.ownReturn)} = ${gap(b.value)}` },
    ],
    facts: [
      ["Held by", data.meta.name], ["Sector", row.sector], ["Months held", `${row.monthsHeld} of ${p.months}`], ["Average weight", two(row.averageWeight)],
      ["Its own return, whole period", two(row.ownReturn)], ["Fund’s total return", two(p.result.fund)],
    ],
    method: "contribution",
  };
}
