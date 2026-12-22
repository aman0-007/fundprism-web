/**
 * Creates all sample data in public/data.
 *
 * Only prices are invented. Fund NAVs follow from their monthly holdings, and
 * AUM follows from NAV growth and flows, so every chart agrees with the others.
 * The seed is fixed: running this again gives exactly the same files.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import type { RiskLevel } from "../src/config/riskometer";
import { AMCS, CATEGORIES } from "../src/config/universe";
import { indexOnOrBefore, monthEndIndexes } from "../src/lib/calculations/dates";
import type { CategoryId, FundData, FundMeta, Holding, Market, MonthRecord, Security } from "../src/types";

const START = "2016-11-30";
const AS_OF = "2026-11-30";
const OUT = "public/data";

// ── Random numbers ────────────────────────────────────────────────────────
let state = 20261130;
function rand(): number {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (a: number, b: number) => a + (b - a) * rand();
const pick = <T,>(x: readonly T[]): T => x[Math.floor(rand() * x.length)];
const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
const round = (x: number, dp: number) => Number(x.toFixed(dp));
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

// ── Calendar ──────────────────────────────────────────────────────────────
const HOLIDAYS = new Set(["01-26", "05-01", "08-15", "10-02", "12-25"]);
const dates: string[] = [];
for (let t = Date.parse(START); t <= Date.parse(AS_OF); t += 86_400_000) {
  const d = new Date(t);
  const iso = d.toISOString().slice(0, 10);
  if (d.getUTCDay() % 6 !== 0 && !HOLIDAYS.has(iso.slice(5))) dates.push(iso);
}
const DAYS = dates.length;
const ends = monthEndIndexes(dates); // ends[0] is the start date itself
const MONTHS = ends.length - 1;

// ── Market shape: total log move spread evenly over each stretch ──────────
const EPISODES: [string, string, number][] = [
  ["2018-09-03", "2018-10-26", -0.13],
  ["2020-02-20", "2020-03-23", -0.42],
  ["2020-03-24", "2020-12-31", 0.5],
  ["2021-01-01", "2021-10-18", 0.18],
  ["2022-01-18", "2022-06-17", -0.17],
  ["2023-04-03", "2023-12-29", 0.13],
  ["2024-10-01", "2025-03-04", -0.16],
];
const drift = new Array<number>(DAYS).fill(0.098 / 250);
for (const [a, b, move] of EPISODES) {
  const days = dates.flatMap((d, i) => (d >= a && d <= b ? [i] : []));
  for (const i of days) drift[i] += move / days.length;
}
const stress = dates.map((d) => (d >= "2020-02-20" && d <= "2020-05-29" ? 2.2 : 1));

/** Random daily noise whose average over each quarter is mostly removed, so it adds wiggle but not trend. */
function noise(sd: number, keep: number): number[] {
  const x = dates.map((_, i) => normal() * sd * stress[i]);
  for (let a = 0; a < DAYS; a += 62) {
    const part = x.slice(a, a + 62);
    const avg = part.reduce((p, q) => p + q, 0) / part.length;
    for (let i = a; i < a + part.length; i++) x[i] -= avg * (1 - keep);
  }
  return x;
}
const marketNoise = noise(0.0082, 0.3);
const market = drift.map((m, i) => m + marketNoise[i]);

// ── Equity securities ─────────────────────────────────────────────────────
const SECTORS: [name: string, beta: number, suffixes: string[], weight: number][] = [
  ["Financials", 1.12, ["Bank", "Finance", "Capital"], 3],
  ["Technology", 0.85, ["Infotech", "Systems", "Digital"], 1.6],
  ["Healthcare", 0.68, ["Pharma", "Lifesciences", "Hospitals"], 0.9],
  ["Consumer goods", 0.66, ["Foods", "Consumer", "Home Care"], 1.2],
  ["Automobiles", 1.1, ["Motors", "Auto Parts", "Tyres"], 0.9],
  ["Energy", 0.98, ["Petroleum", "Gas", "Energy"], 1.3],
  ["Industrials", 1.15, ["Engineering", "Infra", "Logistics"], 0.9],
  ["Materials", 1.2, ["Steel", "Cement", "Chemicals"], 0.8],
  ["Telecom", 0.85, ["Telecom", "Networks", "Towers"], 0.5],
  ["Utilities", 0.8, ["Power", "Grid", "Water"], 0.5],
];
const STEMS = [
  "Aarna", "Advik", "Bhuvan", "Charu", "Dhruva", "Eshana", "Falgun", "Girija", "Harit", "Ishan",
  "Jivika", "Kairav", "Lavanya", "Mihir", "Navya", "Ojasvi", "Prisha", "Rudra", "Suhana", "Tanvi",
  "Udaya", "Vihaan", "Yamini", "Zoravar", "Anvika", "Bodhi", "Chirag", "Devika", "Ekansh", "Garima",
];
const CAPS = ["large", "mid", "small"] as const;
const CAP = {
  large: { beta: 0.97, extra: 0, noise: 0.0095 },
  mid: { beta: 1.06, extra: 0.022, noise: 0.0125 },
  small: { beta: 1.16, extra: 0.034, noise: 0.015 },
};

const securities: Security[] = [];
const prices: number[][] = []; // prices[security][day]
const stockQuality: number[] = []; // how good each company really is; skilled managers sense it
const size: number[] = []; // starting weight inside its own cap group
const sectorDaily = SECTORS.map(([, beta]) => {
  const own = noise(0.0062, 0.55);
  return market.map((m, i) => beta * m + (1 - beta) * 0.0004 + own[i]);
});
const capDaily = CAPS.map((c) => noise(c === "large" ? 0 : 0.0035, 0.5).map((x) => x + CAP[c].extra / 250));

const used = new Set<string>();
function uniqueName(n: number, suffix: string): string {
  while (used.has(`${STEMS[n % STEMS.length]} ${suffix}`)) n++;
  const name = `${STEMS[n % STEMS.length]} ${suffix}`;
  used.add(name);
  return name;
}

CAPS.forEach((cap, c) => {
  SECTORS.forEach(([sector, , suffixes, weight], s) => {
    for (let k = 0; k < 3; k++) {
      const n = c * 7 + s * 3 + k;
      const style = pick(["value", "blend", "growth"] as const);
      const pe = style === "value" ? between(9, 17) : style === "blend" ? between(18, 30) : between(32, 62);
      securities.push({
        name: uniqueName(n * 7 + c * 11, suffixes[k]),
        assetClass: "equity", sector, cap, style,
        pe: round(pe, 1), pb: round(pe / between(5.5, 9), 1),
      });
      size.push(weight * between(0.5, 1.6));
      const quality = normal();
      stockQuality.push(quality);
      const alpha = quality * 0.035;
      const own = noise(CAP[cap].noise, 0.6);
      let p = 100;
      prices.push(market.map((_, i) => {
        if (i) p *= Math.exp(CAP[cap].beta * sectorDaily[s][i] + capDaily[c][i] + alpha / 250 + own[i]);
        return p;
      }));
    }
  });
});
const EQUITIES = securities.length;

// ── Bonds ─────────────────────────────────────────────────────────────────
const YIELD_PATH: [string, number][] = [
  ["2016-11-30", 6.6], ["2018-09-28", 8.0], ["2020-07-31", 5.3], ["2021-09-30", 5.4],
  ["2022-06-30", 7.3], ["2023-10-31", 7.5], ["2025-06-30", 6.5], ["2026-11-30", 6.8],
];
const pathAt = (iso: string) => {
  const j = Math.max(1, YIELD_PATH.findIndex(([d]) => d >= iso));
  const [d0, y0] = YIELD_PATH[j - 1];
  const [d1, y1] = YIELD_PATH[j];
  return y0 + ((Date.parse(iso) - Date.parse(d0)) / (Date.parse(d1) - Date.parse(d0))) * (y1 - y0);
};
let wobble = 0;
const rate = dates.map((d) => pathAt(d) + (wobble = 0.97 * wobble + normal() * 0.028));
const creditSpread = dates.map((d) => (d >= "2020-03-02" && d <= "2020-09-30" ? 0.5 : 0));

const ISSUERS: [sector: string, rating: NonNullable<Security["rating"]>, spread: number, names: string[]][] = [
  ["Government", "Sovereign", 0, ["Government Bond 2027", "Government Bond 2029", "Government Bond 2031", "Government Bond 2034"]],
  ["Public sector", "AAA", 0.45, ["National Rail Bonds", "Rural Power Bonds", "Highway Authority Bonds", "State Grid Bonds", "Port Trust Bonds", "Housing Mission Bonds"]],
  ["Banks", "AAA", 0.55, ["Aarna Bank Bonds", "Ishan Bank Bonds", "Rudra Bank Bonds", "Tanvi Bank Bonds"]],
  ["Finance companies", "AAA", 0.8, ["Mihir Finance Bonds", "Navya Housing Bonds", "Garima Capital Bonds", "Chirag Leasing Bonds"]],
  ["Companies", "AA+", 1.05, ["Dhruva Steel Bonds", "Harit Energy Bonds", "Udaya Infra Bonds", "Kairav Cement Bonds"]],
  ["Lower rated companies", "AA", 1.6, ["Bodhi Realty Bonds", "Falgun Textiles Bonds", "Zoravar Roads Bonds"]],
];
ISSUERS.forEach(([sector, rating, spread, names]) => {
  names.forEach((name, k) => {
    const duration = sector === "Government" ? [1.4, 2.8, 4.6, 6.7][k] : round(between(0.8, 5.2), 1);
    const own = spread + between(-0.12, 0.12);
    let gap = 0;
    let p = 100;
    const y = dates.map((_, i) => {
      gap = 0.985 * gap + normal() * 0.007 * (1 + spread);
      return rate[i] + 0.08 * (duration - 3) + own + creditSpread[i] * spread + gap;
    });
    prices.push(y.map((yi, i) => {
      if (i) p *= 1 + yi / 100 / 252 - duration * ((yi - y[i - 1]) / 100);
      return p;
    }));
    securities.push({ name, assetClass: "debt", sector, rating, duration, yield: round(y[DAYS - 1], 2) });
    size.push(rating === "AA" ? 0.5 : 1);
  });
});

const securityReturns = prices.map((p) =>
  Array.from({ length: MONTHS }, (_, m) => p[ends[m + 1]] / p[ends[m]] - 1),
);

// ── Benchmarks: cap-weighted, rebalanced monthly ──────────────────────────
const CAP_MIX: Record<CategoryId, Record<string, number>> = {
  "large-cap": { large: 1 },
  "flexi-cap": { large: 0.7, mid: 0.19, small: 0.11 },
  "small-cap": { small: 1 },
  "corporate-bond": { debt: 1 },
};
const groupOf = (i: number) => securities[i].cap ?? "debt";
const all = securities.map((_, i) => i);

function capWeights(mix: Record<string, number>, month: number): Holding[] {
  const out: Holding[] = [];
  for (const [group, share] of Object.entries(mix)) {
    const ids = all.filter((i) => groupOf(i) === group);
    const raw = ids.map((i) => size[i] * (group === "debt" ? 1 : (prices[i][ends[month]] / 100) ** 0.6));
    const total = raw.reduce((a, b) => a + b, 0);
    ids.forEach((i, k) => out.push([i, (share * raw[k]) / total]));
  }
  return out;
}

/** Portfolio value through one month, from 1 at the start, held without trading. */
function monthPath(holdings: Holding[], month: number, cash: number, yearlyCost: number): number[] {
  const a = ends[month];
  const path: number[] = [];
  for (let d = a + 1; d <= ends[month + 1]; d++) {
    let v = cash * (1 + (rate[a] / 100 - 0.004) * ((d - a) / 252));
    for (const [i, w] of holdings) v += w * (prices[i][d] / prices[i][a]);
    path.push(v * (1 - yearlyCost / 100) ** ((d - a) / 252));
  }
  return path;
}

const benchmarks = {} as Market["benchmarks"];
const benchmarkWeights = {} as Market["benchmarkWeights"];
for (const { id } of CATEGORIES) {
  const values = [1000];
  benchmarkWeights[id] = [];
  for (let m = 0; m < MONTHS; m++) {
    const w = capWeights(CAP_MIX[id], m).map(([i, x]): Holding => [i, round(x, 5)]);
    benchmarkWeights[id].push(w);
    const base = values[values.length - 1];
    const slack = 1 - w.reduce((s, [, x]) => s + x, 0);
    values.push(...monthPath(w, m, slack, 0).map((v) => base * v));
  }
  benchmarks[id] = values.map((v) => round(v, 3));
}

// ── Funds ─────────────────────────────────────────────────────────────────
const FUND_MIX: Record<CategoryId, Record<string, number>> = {
  "large-cap": { large: 0.86, mid: 0.14 },
  "flexi-cap": { large: 0.62, mid: 0.23, small: 0.15 },
  "small-cap": { small: 0.76, mid: 0.24 },
  "corporate-bond": { debt: 1 },
};
const MANAGERS = [
  "Asha Menon", "Rohan Kulkarni", "Neha Bansal", "Vikram Iyer", "Priyanka Das", "Arjun Sethi",
  "Kavita Rao", "Siddharth Joshi", "Meera Pillai", "Nikhil Ghosh", "Ananya Shah", "Farhan Qureshi",
  "Leela Nair", "Tarun Mathur", "Ritu Saxena", "Gaurav Hegde",
];
const LATE_START: Record<string, string> = {
  "teesta-flexi-cap": "2019-06-28",
  "chambal-small-cap": "2020-12-31",
  "vindhya-large-cap": "2017-12-29",
  "palash-small-cap": "2024-05-31",
  "konkan-corporate-bond": "2021-08-31",
};

/** Scales weights to add up to `sum` with no single holding above `limit`. */
function capAt(holdings: Holding[], limit: number, sum: number): Holding[] {
  let out = holdings;
  for (let k = 0; k < 25; k++) {
    const total = out.reduce((s, [, w]) => s + w, 0);
    out = out.map(([i, w]) => [i, Math.min(limit, (w / total) * sum)]);
  }
  return out;
}

/**
 * A simple stand-in for SEBI's scoring: more low-rated bonds and longer
 * durations mean a higher level. Share funds are always Very High.
 */
function bondRisk(holdings: Holding[]): RiskLevel {
  const lowRated = holdings.reduce((s, [i, w]) => s + (securities[i].rating === "AA" ? w : 0), 0);
  const duration = holdings.reduce((s, [i, w]) => s + w * securities[i].duration!, 0);
  const score = lowRated * 10 + duration / 3;
  return score < 1.5 ? "Low to Moderate" : score < 2.6 ? "Moderate" : "Moderately High";
}

function buildFund(amc: (typeof AMCS)[number], category: (typeof CATEGORIES)[number]): FundData {
  const id = `${amc.id}-${category.id}`;
  const debt = category.assetClass === "debt";
  const first = LATE_START[id] ? ends.indexOf(indexOnOrBefore(dates, LATE_START[id])) : 0;

  // What kind of investor this fund is
  const skill = debt ? 0 : normal() * 0.42 + 0.3;
  const boldness = debt ? between(0.35, 0.75) : between(0.45, 1);
  const count = debt ? Math.round(between(13, 20)) : Math.round(between(28, 46));
  const styleBias = between(-0.45, 0.45);
  const sectorBias = new Map([...new Set(securities.map((s) => s.sector))].map((s) => [s, normal() * 0.3]));
  const cashLevel = debt ? between(0.02, 0.05) : between(0.02, 0.07);
  const ratingBias = between(-0.6, 0.8);
  const view = securities.map(() => normal());

  let ter = debt ? between(0.28, 0.48) : between(0.62, 1.28);
  let charged = round(ter, 2); // the published cost, revised every six months
  let aum = Math.exp(debt ? between(6.8, 8.9) : between(6.4, 9.2));
  if (first) aum *= 0.3;

  const nav = [round(first ? 10 : between(18, 140), 4)];
  const months: MonthRecord[] = [];
  const trades: number[] = [];
  let drifted = new Map<number, number>();

  for (let m = first; m < MONTHS; m++) {
    for (let i = 0; i < view.length; i++) view[i] = 0.965 * view[i] + normal() * 0.26;
    const mix = { ...FUND_MIX[category.id] };
    const scored = capWeights(mix, m).map(([i, w]) => {
      const s = securities[i];
      const style = s.style === "growth" ? styleBias : s.style === "value" ? -styleBias : 0;
      const credit = s.rating === "AA" ? ratingBias : s.rating === "Sovereign" ? -ratingBias / 2 : 0;
      const score = view[i] + sectorBias.get(s.sector)! + style + credit + skill * (stockQuality[i] ?? 0);
      return [i, w ** 0.88 * Math.exp(boldness * score)] as Holding;
    });
    // Existing holdings get a small preference, as real managers avoid needless trades.
    scored.sort((a, b) => b[1] * (drifted.has(b[0]) ? 1.35 : 1) - a[1] * (drifted.has(a[0]) ? 1.35 : 1));
    const held = scored.slice(0, count);
    const cash = round(clamp(cashLevel + normal() * 0.008, 0.005, 0.12), 4);
    const total = held.reduce((s, [, w]) => s + w, 0);
    let target = capAt(held.map(([i, w]) => [i, w / total]), 0.09, 1 - cash);
    // Move only part of the way from last month's weights to the new target.
    if (drifted.size) {
      const goal = new Map(target);
      const merged = [...new Set([...goal.keys(), ...drifted.keys()])]
        .map((i): Holding => [i, 0.86 * (drifted.get(i) ?? 0) + 0.14 * (goal.get(i) ?? 0)])
        .filter(([i, w]) => goal.has(i) || w > 0.004);
      target = capAt(merged, 0.098, 1 - cash);
    }
    const holdings = target.map(([i, w]): Holding => [i, round(w, 5)]).filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]);
    if (drifted.size) {
      const now = new Map(holdings);
      trades.push([...new Set([...now.keys(), ...drifted.keys()])]
        .reduce((s, i) => s + Math.abs((now.get(i) ?? 0) - (drifted.get(i) ?? 0)), 0) / 2);
    }

    const cashWeight = 1 - holdings.reduce((s, [, w]) => s + w, 0);
    const base = nav[nav.length - 1];
    nav.push(...monthPath(holdings, m, cashWeight, charged).map((v) => round(base * v, 4)));
    const growth = nav[nav.length - 1] / base;
    const gross = holdings.map(([i, w]) => [i, w * (1 + securityReturns[i][m])] as Holding);
    const end = cashWeight + gross.reduce((s, [, w]) => s + w, 0);
    drifted = new Map(gross.map(([i, w]) => [i, w / end]));

    const back = Math.min(12, months.length + 1);
    const day = nav.length - 1;
    const from = ends[m + 1 - back] - ends[first];
    const b = benchmarks[category.id];
    const ahead = nav[day] / nav[from] - b[ends[m + 1]] / b[ends[m + 1 - back]];
    const flowRate = clamp((debt ? 0.003 : 0.005) + ahead * (debt ? 0.5 : 0.09) + normal() * 0.011, -0.05, 0.07);
    const netFlow = round(aum * flowRate, 1);
    aum = round(aum * growth + netFlow, 1);
    // Larger funds have to charge less, so costs drift down as assets grow.
    const floor = debt ? 0.24 : 0.52;
    ter = Math.max(floor, ter - 0.0022 * (ter - floor) * Math.log10(Math.max(10, aum)) + normal() * 0.0035);
    const paid = charged;
    if (m % 6 === 5) charged = round(ter, 2);
    months.push({
      month: dates[ends[m + 1]], aum, netFlow, ter: paid,
      turnover: round((trades.slice(-12).reduce((s, x) => s + x, 0) * 12 * 100) / Math.max(1, Math.min(12, trades.length)), 1),
      cash: round(cashWeight, 5), holdings,
    });
  }

  const launchDate = first ? dates[ends[first]] : `${Math.floor(between(2006, 2014))}-${String(Math.floor(between(1, 13))).padStart(2, "0")}-${String(Math.floor(between(1, 28))).padStart(2, "0")}`;
  const since = new Date(Date.parse(AS_OF) - between(0.4, 9.5) * 365.25 * 86_400_000).toISOString().slice(0, 10);
  const latest = months[months.length - 1];
  const meta: FundMeta = {
    id, name: `${amc.name} ${category.name} Fund`, amcId: amc.id, amcName: `${amc.name} Mutual Fund`,
    category: category.id, assetClass: category.assetClass, launchDate,
    manager: pick(MANAGERS), managerSince: since < launchDate ? launchDate : since,
    aum: latest.aum, ter: latest.ter,
    riskometer: debt ? bondRisk(latest.holdings) : "Very High",
    exitLoad: debt ? "Nil" : "1% if sold within 1 year",
    minSip: pick([100, 500, 1000]),
  };
  return { meta, startIndex: ends[first], nav, months };
}

// ── Write files ───────────────────────────────────────────────────────────
rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/funds`, { recursive: true });
const write = (file: string, data: unknown) => writeFileSync(`${OUT}/${file}`, JSON.stringify(data));

const funds = CATEGORIES.flatMap((c) => AMCS.map((a) => buildFund(a, c)));
const marketFile: Market = {
  asOf: AS_OF, dates, monthEnds: ends.slice(1).map((i) => dates[i]), benchmarks, securities,
  securityReturns: securityReturns.map((r) => r.map((x) => round(x, 6))),
  benchmarkWeights,
};
write("market.json", marketFile);
write("funds.json", funds.map((f) => f.meta));
for (const f of funds) write(`funds/${f.meta.id}.json`, f);

// Smaller copies for the Fund Lab, which loads them in the browser on demand.
mkdirSync(`${OUT}/lab`, { recursive: true });
write("lab/market.json", { dates, benchmarks });
for (const f of funds) {
  const holdings = f.months[f.months.length - 1].holdings;
  const duration = f.meta.assetClass === "debt" ? round(holdings.reduce((s, [i, w]) => s + w * securities[i].duration!, 0), 2) : null;
  write(`lab/${f.meta.id}.json`, { startIndex: f.startIndex, nav: f.nav, duration });
}

const unique = new Set(securities.map((s) => s.name)).size;
if (unique !== securities.length) throw new Error("Two securities share a name");
console.log(`${funds.length} funds, ${securities.length} securities, ${dates.length} days, as of ${AS_OF}`);
