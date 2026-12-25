/**
 * Downloads everything the site shows from the FundPrism API and writes it to
 * data/, where the build reads it. Run with `npm run data`.
 *
 * Percentages arrive as 12.5 and are stored as fractions (0.125), except the
 * expense ratio, which stays in % a year.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CATEGORIES, EXAMPLE_FUND, INDEXES } from "@/config/universe";
import { RISK_LEVELS, type RiskLevel } from "@/config/riskometer";
import { lastMonths, periodReturn } from "@/lib/calculations/returns";
import { drawdown, stdev } from "@/lib/calculations/risk";
import { clean, onCalendar, tradingDays, type Price } from "@/lib/data/align";
import { companyName, fundName, slug } from "@/lib/names";
import type { AssetGroup, CapSize, Category, FactorExposure, FundData, FundMeta, Holding, Industry, Market, Portfolio, Security } from "@/types";

const API = (process.env.FUNDPRISM_API ?? "https://api.fundprism.sai9.tech").replace(/\/$/, "");
const OUT = path.join(process.cwd(), "data");
/** Direct plans, the only ones shown, began on 1 January 2013. */
const FIRST_DAY = "2013-01-01";
/** Requests in flight at once. The API runs on a small server. */
const PARALLEL = 6;
/** Trading days a fund needs before it is shown: about six months. */
const MIN_DAYS = 125;
/** A fund whose latest price is older than this has closed or merged. */
const STALE_DAYS = 10;

/** Quarters of industry history: back to 2013. */
const QUARTERS = 56;

/* Response shapes: only the fields used here. */
type Maybe<T> = T | null;
interface ScreenerItem { scheme_code: number; parent_fund_id: string; scheme_name: string; amc_name: string; ter_pct: Maybe<number>; ret_1y: Maybe<number>; ret_3y: Maybe<number>; ret_5y: Maybe<number>; std_dev_3y: Maybe<number>; max_drawdown: Maybe<number>; is_passive: boolean }
interface Profile { riskometer: Maybe<string>; launch_date: Maybe<string>; investor_fit: { lock_in_years: Maybe<number>; min_sip_amount: Maybe<number> }; costs: { ter_pct: Maybe<number>; exit_load_text: Maybe<string> } }
interface HoldingItem { as_of_date: string; isin: string; security_name: string; asset_class: string; sector: Maybe<string>; market_cap_class: Maybe<string>; weight_pct: number }
interface AumPoint { period_end: string; aaum_cr: Maybe<number>; fund_aaum_cr: Maybe<number>; fund_net_flow_est_cr: Maybe<number> }
interface FactsPoint { as_of_date: string; ter_pct: Maybe<number>; category_median_ter_pct: Maybe<number> }
interface FactorAnswer { latest: Maybe<{ as_of_date: string; window_months: number; alpha_annual_pct: Maybe<number>; r_squared: Maybe<number>; exposures: Record<string, { beta: number; t_stat: Maybe<number> }> }> }
interface IndustryAnswer { groups: { name: string; points: { period_end: string; aaum_cr: number; net_flow_est_cr: Maybe<number>; market_change_cr: Maybe<number> }[] }[] }

let requests = 0;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** "fetch failed" alone does not say why; the cause does. */
const reason = (e: unknown) => {
  const { message, cause } = e as Error & { cause?: { code?: string; message?: string } };
  return cause ? `${message} (${cause.code ?? cause.message})` : message;
};

/** Fetches JSON, trying again when the server is busy. A missing page gives null. */
async function get<T>(url: string, tries = 5): Promise<T | null> {
  for (let attempt = 1; ; attempt++) {
    try {
      requests++;
      const r = await fetch(API + url, { signal: AbortSignal.timeout(60_000) });
      if (r.status === 404) return null;
      if (r.ok) return (await r.json()) as T;
      if (r.status < 500 && r.status !== 429) throw Object.assign(new Error(`${r.status} for ${url}`), { final: true });
      throw new Error(`${r.status} for ${url}`);
    } catch (e) {
      if ((e as { final?: boolean }).final || attempt === tries) throw new Error(`${url} failed: ${reason(e)}`);
      if (attempt > 2) console.log(`${url}: ${reason(e)}, trying again`);
      await wait(1000 * 2 ** Math.min(attempt, 5));
    }
  }
}
async function need<T>(url: string): Promise<T> {
  const answer = await get<T>(url);
  if (answer === null) throw new Error(`${url} was not found`);
  return answer;
}

/** Runs `work` over a list, a few at a time, keeping the order. */
async function each<A, B>(list: A[], work: (item: A) => Promise<B>): Promise<B[]> {
  const out: B[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    while (next < list.length) {
      const i = next++;
      out[i] = await work(list[i]);
    }
  }));
  return out;
}

const round = (v: number, dp: number) => Number(v.toFixed(dp));
const fraction = (pct: number) => round(pct / 100, 6);
const query = (o: Record<string, string | number>) => new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)])).toString();
const notes: string[] = [];

/** Companies and other securities, numbered in the order they are first seen. */
const securities: Security[] = [];
const numbers = new Map<string, number>();
const CAPS: Record<string, CapSize> = { LARGE: "large", MID: "mid", SMALL: "small" };
function securityNumber(h: Pick<HoldingItem, "isin" | "security_name" | "sector" | "market_cap_class"> & { asset_class?: string }): number {
  if (!numbers.has(h.isin)) {
    numbers.set(h.isin, securities.length);
    // Foreign shares are filed under either class; an Indian ISIN decides.
    const kind = (h.asset_class ?? "EQUITY") === "EQUITY" && h.isin.startsWith("INE") ? "equity" : "other";
    securities.push({ name: companyName(h.security_name), kind, cap: CAPS[h.market_cap_class ?? ""] ?? null, sector: h.sector && h.sector !== "UNCLASSIFIED" ? h.sector : null });
  }
  return numbers.get(h.isin)!;
}

const byWeight = (weights: Map<number, number>): Holding[] => [...weights].map(([i, w]): Holding => [i, round(w, 6)]).sort((a, b) => b[1] - a[1]);

/** A list outside this range misses holdings or has wrong weights. The backend uses the same rule. */
const COMPLETE = [0.95, 1.05];

function portfolioOf(items: HoldingItem[] | null): Pick<FundData, "portfolio" | "incomplete"> {
  if (!items?.length) return { portfolio: null, incomplete: null };
  const total = items.reduce((t, h) => t + h.weight_pct, 0) / 100;
  if (total < COMPLETE[0] || total > COMPLETE[1]) return { portfolio: null, incomplete: round(total, 4) };
  const weights = new Map<number, number>();
  let debt = 0;
  let cash = 0;
  for (const h of items) {
    if (h.asset_class === "DEBT") debt += h.weight_pct;
    else if (h.asset_class === "CASH") cash += h.weight_pct;
    else if (h.weight_pct > 0) {
      const n = securityNumber(h);
      weights.set(n, (weights.get(n) ?? 0) + h.weight_pct / 100);
    }
  }
  return { portfolio: weights.size ? { asOf: items[0].as_of_date, holdings: byWeight(weights), debt: fraction(debt), cash: fraction(cash) } : null, incomplete: null };
}

function factorsOf(a: FactorAnswer | null): FactorExposure | null {
  const x = a?.latest;
  if (!x || x.alpha_annual_pct === null || x.r_squared === null) return null;
  return {
    asOf: x.as_of_date, months: x.window_months, explained: fraction(x.r_squared), alpha: fraction(x.alpha_annual_pct),
    factors: Object.entries(x.exposures).map(([id, e]) => ({ id, beta: e.beta, t: e.t_stat ?? 0 })),
  };
}

const levelOf = (text: string | null): RiskLevel | null => RISK_LEVELS.find((l) => l.name.toLowerCase() === text?.trim().toLowerCase())?.name ?? null;

interface Listed { item: ScreenerItem; category: Category }
/** Every direct, growth plan in the chosen categories, once per fund. */
async function listFunds(): Promise<Listed[]> {
  const found = await each(CATEGORIES, async (category) => {
    const items: ScreenerItem[] = [];
    for (;;) {
      const page = await need<{ total: number; items: ScreenerItem[] }>(`/api/v1/screener?${query({ sebi_category: category.sebi, plan_type: "DIRECT", option_type: "GROWTH", sort_by: "aum_cr", limit: 250, offset: items.length })}`);
      items.push(...page.items);
      if (!page.items.length || items.length >= page.total) break;
    }
    if (!items.length) throw new Error(`The API lists no funds in ${category.sebi}`);
    return items.filter((item) => !item.is_passive).map((item) => ({ item, category }));
  });
  const seen = new Set<string>();
  return found.flat().filter(({ item }) => !seen.has(item.parent_fund_id) && seen.add(item.parent_fund_id));
}

function groupsOf(answer: IndustryAnswer, quarters: string[]): AssetGroup[] {
  return answer.groups
    .map((g) => {
      const points = new Map(g.points.map((p) => [p.period_end, p]));
      const known = (pick: (p: (typeof g.points)[number]) => Maybe<number>) => quarters.map((q) => {
        const p = points.get(q);
        const value = p && pick(p);
        return value === null || value === undefined ? null : Math.round(value);
      });
      return { name: calmHouse(g.name), aum: known((p) => p.aaum_cr).map((v) => v ?? 0), flow: known((p) => p.net_flow_est_cr), market: known((p) => p.market_change_cr) };
    })
    .filter((g) => g.aum.some((v) => v > 0));
}
/** "ASK MUTUAL FUND" becomes "ASK Mutual Fund". */
const calmHouse = (name: string) => name.replace(/mutual fund/i, "Mutual Fund").trim();

async function industry(): Promise<Industry> {
  const ask = (q: Record<string, string>) => need<IndustryAnswer>(`/api/v1/industry/aum-history?${query({ ...q, quarters: QUARTERS })}`);
  const [categories, all, ...inside] = await each(
    [{ group_by: "category" }, { group_by: "amc" }, ...CATEGORIES.map((c) => ({ group_by: "amc", sebi_category: c.sebi }))],
    ask,
  );
  const quarters = [...new Set(all.groups.flatMap((g) => g.points.map((p) => p.period_end)))].sort();
  return {
    quarters,
    categories: groupsOf(categories, quarters),
    houses: { all: groupsOf(all, quarters), ...Object.fromEntries(CATEGORIES.map((c, i) => [c.id, groupsOf(inside[i], quarters)])) },
  };
}

function write(file: string, value: unknown) {
  const target = path.join(OUT, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(value));
}

const daysApart = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;

async function main() {
  console.log(`Reading ${API}`);
  // More patient here, in case the server is restarting: about five minutes.
  const health = await get<{ status: string }>("/health", 4);
  console.log(`API status: ${health?.status ?? "unknown"}`);

  const listed = await listFunds();
  console.log(`${listed.length} funds listed`);
  const raw = await each(listed, async ({ item }) => {
    const { prices, cutAt } = clean((await need<{ points: { date: string; nav: number }[] }>(`/api/v1/funds/${item.scheme_code}/nav?period=MAX`)).points.map((p): Price => [p.date, p.nav]));
    if (cutAt) notes.push(`${item.scheme_name}: prices before ${cutAt} dropped after a break`);
    return prices;
  });

  const indexList = await need<{ benchmark_id: number; code: string }[]>("/api/v1/benchmarks");
  const indexes = await each(INDEXES, async ({ code, name }) => {
    const id = indexList.find((b) => b.code === code)?.benchmark_id;
    if (id === undefined) throw new Error(`The API has no index ${code}`);
    const series = await need<{ points: { date: string; value: number }[] }>(`/api/v1/benchmarks/${id}/series?period=MAX`);
    const { prices, cutAt } = clean(series.points.map((p): Price => [p.date, p.value]));
    if (cutAt) notes.push(`${name}: prices before ${cutAt} dropped after a break`);
    const parts = await get<{ constituents: { isin: string; security_name: string | null; sector: string | null; market_cap_class: string | null; weight_pct: number }[] }>(`/api/v1/benchmarks/${id}/constituents`);
    return { code, name, prices, parts: parts?.constituents ?? [] };
  });

  const dates = tradingDays(raw, FIRST_DAY);
  const asOf = dates.at(-1);
  if (!asOf) throw new Error("No prices were returned");
  for (const { name, prices } of indexes) if (daysApart(prices.at(-1)![0], asOf) > STALE_DAYS) throw new Error(`${name} stops on ${prices.at(-1)![0]}, but funds run to ${asOf}`);

  const kept = listed.flatMap((x, i) => {
    const prices = raw[i];
    if (!prices.length || daysApart(prices.at(-1)![0], asOf) > STALE_DAYS) return notes.push(`${x.item.scheme_name}: left out, no recent price`), [];
    const line = onCalendar(prices, dates);
    if (line.values.length < MIN_DAYS) return notes.push(`${x.item.scheme_name}: left out, under six months old`), [];
    return [{ ...x, ...line, pricedTo: prices.at(-1)![0] }];
  });

  const ids = new Set<string>([EXAMPLE_FUND.id]);
  const idOf = (code: number, name: string) => {
    if (code === EXAMPLE_FUND.code) return EXAMPLE_FUND.id;
    const base = slug(name) || String(code);
    const id = ids.has(base) ? `${base}-${code}` : base;
    ids.add(id);
    return id;
  };

  const funds = await each(kept, async ({ item, category, startIndex, values, pricedTo }): Promise<FundData> => {
    const of = `/api/v1/funds/${item.scheme_code}`;
    const profile = await get<Profile>(`${of}/profile`);
    const assets = await get<{ points: AumPoint[] }>(`${of}/aum-history`);
    const facts = await get<{ points: FactsPoint[] }>(`${of}/facts/history`);
    const holdings = await get<HoldingItem[]>(`${of}/holdings`);
    const factors = await get<FactorAnswer>(`${of}/factor-exposure`);
    const quarters = (assets?.points ?? []).flatMap((p) => {
      const aum = p.fund_aaum_cr ?? p.aaum_cr;
      return aum ? [{ end: p.period_end, aum, flow: p.fund_net_flow_est_cr }] : [];
    });
    const costs = (facts?.points ?? []).filter((p) => p.ter_pct !== null);
    const name = fundName(item.scheme_name);
    const meta: FundMeta = {
      id: idOf(item.scheme_code, name), code: item.scheme_code, name, amcName: item.amc_name, category: category.id, since: dates[startIndex], pricedTo,
      aum: quarters.at(-1)?.aum ?? null, ter: profile?.costs.ter_pct ?? item.ter_pct, riskometer: levelOf(profile?.riskometer ?? null),
      exitLoad: profile?.costs.exit_load_text ?? null, minSip: profile?.investor_fit.min_sip_amount ?? null, lockIn: profile?.investor_fit.lock_in_years ?? null,
    };
    return {
      meta, startIndex, nav: values, quarters,
      ter: { dates: costs.map((p) => p.as_of_date), fund: costs.map((p) => p.ter_pct!), median: costs.map((p) => p.category_median_ter_pct) },
      ...portfolioOf(holdings), factors: factorsOf(factors),
    };
  });
  funds.sort((a, b) => a.meta.name.localeCompare(b.meta.name));
  if (!funds.some((f) => f.meta.id === EXAMPLE_FUND.id)) throw new Error(`The example fund (${EXAMPLE_FUND.code}) is missing; choose another in src/config/universe.ts`);
  for (const c of CATEGORIES) if (funds.filter((f) => f.meta.category === c.id).length < 2) throw new Error(`Fewer than two funds left in ${c.name}`);

  const market: Market = {
    asOf, dates,
    benchmarks: Object.fromEntries(indexes.map((b) => [b.code, onCalendar(b.prices, dates)])),
    constituents: Object.fromEntries(indexes.filter((b) => b.parts.length).map((b) => {
      const weights = new Map<number, number>();
      for (const p of b.parts) weights.set(securityNumber({ ...p, security_name: p.security_name ?? p.isin }), p.weight_pct / 100);
      return [b.code, byWeight(weights)];
    })),
    securities,
    events: (await need<{ scenarios: { name: string; start_date: string; end_date: string }[] }>(`/api/v1/categories/${encodeURIComponent(CATEGORIES[0].sebi)}/stress`)).scenarios
      .filter((s) => s.start_date >= dates[0]).map((s) => ({ name: s.name, from: s.start_date, to: s.end_date })),
  };
  const houses = await industry();

  // Nothing is replaced until every request has worked.
  rmSync(OUT, { recursive: true, force: true });
  write("market.json", market);
  write("funds.json", funds.map((f) => f.meta));
  for (const f of funds) write(`funds/${f.meta.id}.json`, f);
  write("industry.json", houses);

  report(funds, market, listed);
  console.log(`${requests} requests`);
}

/** Prints what was found, and how the site's own sums compare with the API's. */
function report(funds: FundData[], market: Market, listed: Listed[]) {
  console.log(`\n${funds.length} funds, ${market.dates.length} trading days, ${market.dates[0]} to ${market.asOf}`);
  for (const c of CATEGORIES) {
    const own = funds.filter((f) => f.meta.category === c.id);
    const have = (pick: (f: FundData) => unknown) => own.filter((f) => pick(f)).length;
    console.log(`  ${c.name}: ${own.length} funds, holdings ${have((f) => f.portfolio)}, assets ${have((f) => f.quarters.length)}, cost ${have((f) => f.meta.ter !== null)}, factors ${have((f) => f.factors)}, riskometer ${have((f) => f.meta.riskometer)}, ${c.benchmarkName} from ${market.dates[market.benchmarks[c.benchmark].startIndex]}`);
  }
  const answers = new Map(listed.map((l) => [l.item.scheme_code, l.item]));
  for (const [key, months] of [["ret_1y", 12], ["ret_3y", 36], ["ret_5y", 60]] as const) {
    const gaps = funds.flatMap((f) => {
      const ours = periodReturn({ dates: market.dates.slice(f.startIndex), values: f.nav }, months)?.value;
      const theirs = answers.get(f.meta.code)![key];
      return ours === undefined || theirs === null ? [] : [{ name: f.meta.name, gap: Math.abs(ours * 100 - theirs) }];
    }).sort((a, b) => b.gap - a.gap);
    if (!gaps.length) continue;
    console.log(`  ${months}-month returns against the API: ${gaps.length} funds, middle gap ${gaps[gaps.length >> 1].gap.toFixed(3)} points, widest ${gaps[0].gap.toFixed(2)} (${gaps[0].name})`);
  }
  // The API works volatility out from daily returns, so the same is done here to compare the prices behind it.
  const daily = (f: FundData) => {
    const { values } = lastMonths({ dates: market.dates.slice(f.startIndex), values: f.nav }, 36);
    return stdev(values.slice(1).map((v, i) => v / values[i] - 1)) * Math.sqrt(252) * 100;
  };
  const fall = (f: FundData) => drawdown({ dates: market.dates.slice(f.startIndex), values: f.nav }).max * 100;
  for (const [label, key, own] of [["Daily volatility over 3 years", "std_dev_3y", daily], ["Deepest fall", "max_drawdown", fall]] as const) {
    const gaps = funds.flatMap((f) => {
      const theirs = answers.get(f.meta.code)![key];
      return theirs === null ? [] : [{ name: f.meta.name, gap: Math.abs(own(f) - theirs) }];
    }).sort((a, b) => b.gap - a.gap);
    if (gaps.length) console.log(`  ${label} against the API: ${gaps.length} funds, middle gap ${gaps[gaps.length >> 1].gap.toFixed(3)} points, ${gaps.filter((g) => g.gap > 0.5).length} over 0.5, widest ${gaps.slice(0, 3).map((g) => `${g.gap.toFixed(2)} (${g.name})`).join(", ")}`);
  }
  const dated = funds.flatMap((f) => f.portfolio?.asOf ?? []);
  const usual = [...new Set(dated)].sort((a, b) => dated.filter((d) => d === b).length - dated.filter((d) => d === a).length)[0];
  const names = (own: FundData[]) => own.map((f) => f.meta.name).join(", ") || "none";
  const list = (what: string, pick: (f: FundData) => boolean) => console.log(`  ${what}: ${names(funds.filter(pick))}`);
  const partial = funds.filter((f) => f.incomplete !== null);
  console.log(`  Holdings shown for ${dated.length} funds, mostly from ${usual}`);
  console.log(`  Holdings hidden for ${partial.length} funds, as they do not add up to 95 to 105%: ${partial.map((f) => `${f.meta.name} ${(f.incomplete! * 100).toFixed(0)}%`).join(", ") || "none"}`);
  list("No holdings at all", (f) => !f.portfolio && f.incomplete === null);
  list("Holdings from another month", (f) => !!f.portfolio && f.portfolio.asOf !== usual);
  console.log(`  Index weights: ${INDEXES.map((x) => `${x.name} ${market.constituents[x.code] ? `${(market.constituents[x.code].reduce((t, [, w]) => t + w, 0) * 100).toFixed(1)}%` : "none"}`).join(", ")}`);
  list("Assets older than the latest quarter", (f) => f.quarters.at(-1)?.end !== funds.map((x) => x.quarters.at(-1)?.end ?? "").sort().at(-1));
  if (notes.length) console.log(`\nNotes\n  ${notes.join("\n  ")}`);
}

main().catch((e) => {
  console.error(`\n${(e as Error).message}\nNothing was changed. The last published site stays as it is.`);
  process.exit(1);
});
