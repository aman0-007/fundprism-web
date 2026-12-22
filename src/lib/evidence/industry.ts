import { assetChange, sumMonths, type FundAssets, type HouseShare } from "@/lib/calculations/industry";
import { crore, monthYear, pct, points, signedCrore } from "@/lib/format";
import { gap, two, type Evidence } from ".";

type AssetChange = ReturnType<typeof assetChange>;
const growth = (now: number, before: number) => (before ? pct(now / before - 1) : "New");
const start = (dates: string[], back: number) => monthYear(dates[dates.length - 1 - back]);

const split = (c: AssetChange) => ({ formula: "Closing assets = opening + investors + market movement", filled: `${crore(c.opening)} + (${signedCrore(c.flow)}) + (${signedCrore(c.market)}) = ${crore(c.closing)}` });

/** Net flow month by month, latest first. */
const months = (funds: FundAssets[], dates: string[], back: number): Evidence["list"] => {
  const flow = sumMonths(funds, "flow").slice(-back);
  const names = dates.slice(-back);
  return { heading: `Net flow in each of the ${back} months`, rows: flow.map((v, i): [string, string] => [monthYear(names[i]), signedCrore(v)]).reverse() };
};

export function shareEvidence(houses: HouseShare[], funds: FundAssets[], id: string, scope: string): Evidence {
  const h = houses.find((x) => x.amcId === id)!;
  const own = funds.filter((f) => f.amcId === id).map((f) => ({ name: f.name, aum: f.aum.at(-1)! })).sort((a, b) => b.aum - a.aum);
  return {
    measure: `Market share, ${scope}`, title: h.name, value: two(h.share),
    strip: { heading: "Against the other fund houses", points: houses.map((x) => ({ name: x.name, value: x.share, own: x.amcId === id })), format: two, note: `Each dot is a fund house. This one is number ${houses.indexOf(h) + 1} of ${houses.length} by size.` },
    working: [{ formula: "Share = assets of the fund house ÷ assets of every fund house", filled: `${crore(h.aum)} ÷ ${crore(h.all)} = ${two(h.share)}` }],
    facts: [["Equal share would be", two(1 / houses.length)], ["Funds counted", String(own.length)], ["Largest fund", own[0].name]],
    list: { heading: own.length === 1 ? "The fund behind this" : `The ${own.length} funds behind this`, rows: own.map((f) => [f.name, crore(f.aum)]) },
    method: "share",
  };
}

export function shareChangeEvidence(houses: HouseShare[], id: string, scope: string, dates: string[]): Evidence {
  const h = houses.find((x) => x.amcId === id)!;
  const before = h.before / h.allBefore;
  return {
    measure: `Change in market share over 12 months, ${scope}`, title: h.name, value: gap(h.change),
    strip: { heading: "Against the other fund houses", points: houses.map((x) => ({ name: x.name, value: x.change, own: x.amcId === id })), format: gap, note: "Each dot is a fund house. The changes add up to zero, because one house’s gain is another’s loss." },
    working: [
      { formula: `Share in ${start(dates, 12)}`, filled: `${crore(h.before)} ÷ ${crore(h.allBefore)} = ${two(before)}` },
      { formula: `Share in ${start(dates, 0)}`, filled: `${crore(h.aum)} ÷ ${crore(h.all)} = ${two(h.share)}` },
      { formula: "Change = share now − share then", filled: `${two(h.share)} − ${two(before)} = ${gap(h.change)}` },
    ],
    facts: [["Its assets grew", growth(h.aum, h.before)], ["All fund houses grew", growth(h.all, h.allBefore)], ["In basis points", `${h.change > 0 ? "+" : "−"}${Math.abs(Math.round(h.change * 10_000))} bps`]],
    method: "share",
  };
}

/** Assets, and why they changed, for any group of funds. */
export function flowEvidence(o: { title: string; measure: string; funds: FundAssets[]; dates: string[]; back: number; show: "flow" | "market" | "closing" | "growth" }): Evidence {
  const c = assetChange(o.funds, o.back);
  const value = { flow: signedCrore(c.flow), market: signedCrore(c.market), closing: crore(c.closing), growth: growth(c.closing, c.opening) }[o.show];
  return {
    measure: o.measure, title: o.title, value,
    working: [
      split(c),
      ...(o.show === "growth" && c.opening ? [{ formula: "Change = closing ÷ opening − 1", filled: `${crore(c.closing)} ÷ ${crore(c.opening)} − 1 = ${growth(c.closing, c.opening)}` }] : []),
    ],
    facts: [
      [`Assets in ${start(o.dates, o.back)}`, crore(c.opening)], ["Put in less taken out", signedCrore(c.flow)], ["Moved by the market", signedCrore(c.market)], [`Assets in ${start(o.dates, 0)}`, crore(c.closing)],
      ...(c.opening ? [["Growth from investors", points(c.flow / c.opening)], ["Growth from the market", points(c.market / c.opening)]] as [string, string][] : []),
    ],
    list: months(o.funds, o.dates, o.back), method: "flows",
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
