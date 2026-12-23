import { YEAR, assetChange, type AssetChange, type HouseShare } from "@/lib/calculations/industry";
import { crore, given, pct, points, quarter, signedCrore } from "@/lib/format";
import type { AssetGroup } from "@/types";
import { gap, two, type Evidence } from ".";

const growth = (now: number, before: number) => (before ? pct(now / before - 1) : "New");
const at = (quarters: string[], back: number) => quarter(quarters[quarters.length - 1 - back]);
const known = (v: number | null) => given(v, signedCrore, "not known");

const split = (c: AssetChange) => ({
  formula: `Closing assets = opening + investors + market${c.unsplit ? " + part that cannot be split" : ""}`,
  filled: `${crore(c.opening)} + (${known(c.flow)}) + (${known(c.market)})${c.unsplit ? ` + (${signedCrore(c.unsplit)})` : ""} = ${crore(c.closing)}`,
});

/** Net flow quarter by quarter, latest first. */
const byQuarter = (groups: AssetGroup[], quarters: string[], back: number): Evidence["list"] => ({
  heading: `Net flow in each of the ${back} quarters`,
  rows: quarters.slice(-back).map((q, i): [string, string] => {
    const flows = groups.flatMap((g) => g.flow.slice(-back)[i] ?? []);
    return [quarter(q), flows.length ? signedCrore(flows.reduce((a, b) => a + b, 0)) : "Not known"];
  }).reverse(),
});

export function shareEvidence(houses: HouseShare[], name: string, scope: string): Evidence {
  const h = houses.find((x) => x.name === name)!;
  return {
    measure: `Market share, ${scope}`, title: h.name, value: two(h.share),
    strip: { heading: "Against the other fund houses", points: houses.map((x) => ({ name: x.name, value: x.share, own: x.name === name })), format: two, one: "fund house", note: `A taller bar means more fund houses of that size. This one is number ${houses.indexOf(h) + 1} of ${houses.length} by size.` },
    working: [{ formula: "Share = assets of the fund house ÷ assets of every fund house", filled: `${crore(h.aum)} ÷ ${crore(h.all)} = ${two(h.share)}` }],
    facts: [["Equal share would be", two(1 / houses.length)], ["Fund houses counted", String(houses.length)]],
    list: { heading: `All ${houses.length} fund houses`, rows: houses.map((x, i) => [`${i + 1}. ${x.name}`, two(x.share), x.name === name]) },
    method: "share",
  };
}

export function shareChangeEvidence(houses: HouseShare[], name: string, scope: string, quarters: string[]): Evidence {
  const h = houses.find((x) => x.name === name)!;
  const before = h.before / h.allBefore;
  return {
    measure: `Change in market share over a year, ${scope}`, title: h.name, value: gap(h.change),
    strip: { heading: "Against the other fund houses", points: houses.map((x) => ({ name: x.name, value: x.change, own: x.name === name })), format: gap, one: "fund house", note: "A taller bar means more fund houses changed by that much. The changes add up to zero, because one house’s gain is another’s loss." },
    working: [
      { formula: `Share in ${at(quarters, YEAR)}`, filled: `${crore(h.before)} ÷ ${crore(h.allBefore)} = ${two(before)}` },
      { formula: `Share in ${at(quarters, 0)}`, filled: `${crore(h.aum)} ÷ ${crore(h.all)} = ${two(h.share)}` },
      { formula: "Change = share now − share then", filled: `${two(h.share)} − ${two(before)} = ${gap(h.change)}` },
    ],
    facts: [["Its assets grew", growth(h.aum, h.before)], ["All fund houses grew", growth(h.all, h.allBefore)], ["In basis points", `${h.change > 0 ? "+" : "−"}${Math.abs(Math.round(h.change * 10_000))} bps`]],
    method: "share",
  };
}

/** Assets, and why they changed, for one or more groups. */
export function flowEvidence(o: { title: string; measure: string; groups: AssetGroup[]; quarters: string[]; back: number; show: "flow" | "closing" | "growth" }): Evidence {
  const c = assetChange(o.groups, o.back);
  const value = { flow: given(c.flow, signedCrore), closing: crore(c.closing), growth: growth(c.closing, c.opening) }[o.show];
  return {
    measure: o.measure, title: o.title, value,
    working: [
      split(c),
      ...(o.show === "growth" && c.opening ? [{ formula: "Change = closing ÷ opening − 1", filled: `${crore(c.closing)} ÷ ${crore(c.opening)} − 1 = ${growth(c.closing, c.opening)}` }] : []),
    ],
    facts: [
      [`Assets in ${at(o.quarters, o.back)}`, crore(c.opening)], ["Put in less taken out", given(c.flow, signedCrore)], ["Moved by the market", given(c.market, signedCrore)], [`Assets in ${at(o.quarters, 0)}`, crore(c.closing)],
      ...(c.opening && c.flow !== null && c.market !== null ? [["Growth from investors", points(c.flow / c.opening)], ["Growth from the market", points(c.market / c.opening)]] as [string, string][] : []),
    ],
    list: byQuarter(o.groups, o.quarters, o.back), method: "flows",
  };
}

export function topThreeEvidence(houses: HouseShare[], scope: string): Evidence {
  const top = houses.slice(0, 3);
  const sum = top.reduce((s, h) => s + h.share, 0);
  return {
    measure: `Held by the three largest, ${scope}`, title: "Concentration", value: two(sum),
    working: [{ formula: "Add up the three largest shares", filled: `${top.map((h) => two(h.share)).join(" + ")} = ${two(sum)}` }],
    facts: [["If every house were equal", two(3 / houses.length)]],
    list: { heading: `All ${houses.length} fund houses`, rows: houses.map((h, i) => [h.name, two(h.share), i < 3]) },
    method: "share",
  };
}
