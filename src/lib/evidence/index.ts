import { rankPeers, type Quartile } from "@/lib/calculations/peers";
import { PERIODS, type PeriodId } from "@/lib/calculations/returns";
import type { PeerReturns } from "@/lib/data/views";
import { day, num, pct, points } from "@/lib/format";

export interface StripPoint {
  name: string;
  value: number;
  quartile?: Quartile;
  /** The figure being explained. */
  own?: boolean;
}

/** Everything the panel shows about one figure. */
export interface Evidence {
  /** What was measured, such as "1Y return". */
  measure: string;
  /** Whose figure it is. */
  title: string;
  value: string;
  place?: { rank: number; count: number; quartile: Quartile };
  strip?: { heading: string; points: StripPoint[]; index?: { name: string; value: number }; format: (v: number) => string; note: string };
  /** The arithmetic, with real numbers in it. */
  working: { formula: string; filled: string }[];
  facts: [label: string, value: string][];
  list?: { heading: string; rows: [name: string, value: string, own?: boolean][] };
  /** Id on the Methods page. */
  method: string;
  fundId?: string;
}

export const two = (v: number) => pct(v, 2);
export const gap = (v: number) => points(v, 2);
/** Brackets a negative number, for use after an operator. */
export const after = (v: number) => (v < 0 && two(v) !== two(0) ? `(${two(v)})` : two(v));
const PEER_NOTE = "Bands show the quartiles. Dots are the funds ranked; the large dot is this one.";

interface Ranked {
  id: string;
  name: string;
  value: number;
  rank: number;
  quartile: Quartile;
}
/** Parts that every ranked figure shares. */
function amongPeers(peers: Ranked[], id: string, format: (v: number) => string, index?: { name: string; value: number }) {
  const own = peers.find((p) => p.id === id)!;
  const place = { rank: own.rank, count: peers.length, quartile: own.quartile };
  return {
    own,
    place,
    strip: { heading: "Where it sits among its peers", points: peers.map((p) => ({ name: p.name, value: p.value, quartile: p.quartile, own: p.id === id })), index, format, note: PEER_NOTE },
    list: { heading: `All ${peers.length} funds, best first`, rows: [...peers].sort((a, b) => a.rank - b.rank).map((p): [string, string, boolean] => [`${p.rank}. ${p.name}`, format(p.value), p.id === id]) },
    ranking: { formula: "Quartile = rank ÷ funds ranked × 4, rounded up", filled: `${own.rank} ÷ ${peers.length} × 4 = ${num((own.rank / peers.length) * 4)}, so Q${own.quartile}` },
  };
}

export function returnEvidence(data: PeerReturns, id: string, period: PeriodId): Evidence | null {
  const fund = data.funds.find((f) => f.id === id);
  const cell = fund?.cells[period];
  if (!fund || !cell) return null;
  const peers = data.funds.flatMap((f): Ranked[] => (f.cells[period] ? [{ id: f.id, name: f.name, value: f.cells[period]!.value, rank: f.cells[period]!.rank, quartile: f.cells[period]!.quartile }] : []));
  const info = data.periods[period];
  const months = PERIODS.find((p) => p.id === period)!.months;
  const years = months / 12;
  const p = amongPeers(peers, id, two, { name: data.benchmarkName, value: info.benchmark });
  const ratio = `${num(cell.endNav, 4)} ÷ ${num(cell.startNav, 4)}`;
  const left = data.funds.length - peers.length;
  return {
    measure: `${period} return`, title: fund.name, value: two(cell.value), place: p.place, strip: p.strip, list: p.list,
    working: [
      years > 1
        ? { formula: "Return a year = (end NAV ÷ start NAV) ^ (1 ÷ years) − 1", filled: `(${ratio}) ^ (1 ÷ ${years}) − 1 = ${two(cell.value)}` }
        : { formula: "Return = end NAV ÷ start NAV − 1", filled: `${ratio} − 1 = ${two(cell.value)}` },
      p.ranking,
    ],
    facts: [
      ["Category median", two(cell.value - cell.gapToMedian)],
      ["Distance to median", gap(cell.gapToMedian)],
      [data.benchmarkName, two(info.benchmark)],
      ["Distance to index", gap(cell.value - info.benchmark)],
      ["Start NAV", `₹${num(cell.startNav, 4)} on ${day(info.from)}`],
      ["End NAV", `₹${num(cell.endNav, 4)} on ${day(info.to)}`],
      ...(left ? [["Left out", `${left} fund${left > 1 ? "s" : ""} without enough history`] as [string, string]] : []),
    ],
    method: "return", fundId: id,
  };
}

export interface YearSource {
  benchmarkName: string;
  label: string;
  info: { from: string; to: string; benchmark: number };
  peers: { id: string; name: string; cell: { value: number; rank: number; quartile: Quartile; startNav: number; endNav: number } }[];
}
export function yearEvidence(s: YearSource, id: string): Evidence {
  const p = amongPeers(s.peers.map(({ id, name, cell }) => ({ id, name, value: cell.value, rank: cell.rank, quartile: cell.quartile })), id, two, { name: s.benchmarkName, value: s.info.benchmark });
  const { cell } = s.peers.find((x) => x.id === id)!;
  const middle = medianOf(s.peers.map((x) => x.cell.value));
  return {
    measure: `Return in ${s.label}`, title: p.own.name, value: two(cell.value), place: p.place, strip: p.strip, list: p.list,
    working: [{ formula: "Return = end NAV ÷ start NAV − 1", filled: `${num(cell.endNav, 4)} ÷ ${num(cell.startNav, 4)} − 1 = ${two(cell.value)}` }, p.ranking],
    facts: [
      ["Category median", two(middle)], ["Distance to median", gap(cell.value - middle)],
      [s.benchmarkName, two(s.info.benchmark)], ["Distance to index", gap(cell.value - s.info.benchmark)],
      ["Start NAV", `₹${num(cell.startNav, 4)} on ${day(s.info.from)}`], ["End NAV", `₹${num(cell.endNav, 4)} on ${day(s.info.to)}`],
    ],
    method: "calendar", fundId: id,
  };
}

export const medianOf = (x: number[]) => {
  const s = [...x].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
};

/** A figure where the whole category is known but has not been ranked yet. */
export function rankedEvidence(o: {
  funds: { id: string; name: string; value: number }[];
  id: string;
  measure: string;
  format: (v: number) => string;
  /** True when a smaller figure is better, as with cost. */
  lowerIsBetter?: boolean;
  index?: { name: string; value: number };
  working: Evidence["working"];
  facts: Evidence["facts"];
  method: string;
}): Evidence {
  const ranks = rankPeers(o.funds.map((f) => (o.lowerIsBetter ? -f.value : f.value)));
  const p = amongPeers(o.funds.map((f, i) => ({ ...f, rank: ranks[i]!.rank, quartile: ranks[i]!.quartile })), o.id, o.format, o.index);
  return {
    measure: o.measure, title: p.own.name, value: o.format(p.own.value), place: p.place, strip: p.strip, list: p.list,
    working: [...o.working, p.ranking],
    facts: [["Category median", o.format(medianOf(o.funds.map((f) => f.value)))], ...o.facts],
    method: o.method, fundId: o.id,
  };
}
