import type { Capture } from "@/lib/calculations/risk";
import { RISK_FREE_RATE } from "@/lib/calculations/risk";
import type { RiskData, RiskMeasures } from "@/lib/data/tabs/risk";
import { day, duration, monthYear, num, pct, points, rupees } from "@/lib/format";
import { after, gap, medianOf, rankedEvidence, two, type Evidence } from ".";

const ROOT12 = Math.sqrt(12);
const nav = (v: number) => num(v, 4);

/** The latest value of one risk measure, set against the category. */
export function measureEvidence(data: RiskData, measure: Exclude<keyof RiskMeasures, "cagr">): Evidence | null {
  const now = data.now;
  if (!now) return null;
  const { id, name } = data.meta;
  const own = now.funds.find((f) => f.id === id)!;
  const index = now.benchmark;
  const span = now.months === 36 ? "last three years" : "last year";
  const funds = now.funds.map((f) => ({ id: f.id, name: f.name, value: f[measure] }));
  const based: [string, string] = ["Based on", `${now.months} monthly returns, ${monthYear(now.from)} to ${monthYear(now.to)}`];
  const rf: [string, string] = ["Risk-free rate", two(RISK_FREE_RATE)];

  switch (measure) {
    case "volatility":
      return rankedEvidence({
        funds, id, measure: `Volatility, ${span}`, format: two, lowerIsBetter: true, index: { name: data.benchmarkName, value: index.volatility },
        working: [{ formula: "Volatility = standard deviation of monthly returns × √12", filled: `${pct(own.volatility / ROOT12, 3)} × ${num(ROOT12, 3)} = ${two(own.volatility)}` }],
        facts: [[data.benchmarkName, two(index.volatility)], ["Ranked", "Calmest fund first"], based], method: "volatility",
      });
    case "sharpe":
      return rankedEvidence({
        funds, id, measure: `Sharpe ratio, ${span}`, format: (v) => num(v), index: { name: data.benchmarkName, value: index.sharpe },
        working: [{ formula: "Sharpe = (return a year − risk-free rate) ÷ volatility", filled: `(${two(own.cagr)} − ${two(RISK_FREE_RATE)}) ÷ ${two(own.volatility)} = ${num(own.sharpe)}` }],
        facts: [[data.benchmarkName, num(index.sharpe)], based], method: "sharpe",
      });
    case "alpha": {
      const expected = own.beta * (index.cagr - RISK_FREE_RATE);
      return rankedEvidence({
        funds, id, measure: `Alpha, ${span}`, format: gap,
        working: [
          { formula: "What its market exposure explains = beta × (index return − risk-free rate)", filled: `${num(own.beta, 3)} × (${two(index.cagr)} − ${two(RISK_FREE_RATE)}) = ${gap(expected)}` },
          { formula: "Alpha = fund return − risk-free rate − that", filled: `${two(own.cagr)} − ${two(RISK_FREE_RATE)} − (${gap(expected)}) = ${gap(own.alpha)}` },
        ],
        facts: [["Fund return a year", two(own.cagr)], [`${data.benchmarkName}, a year`, two(index.cagr)], rf, based], method: "alpha",
      });
    }
    case "beta":
      return {
        measure: `Beta, ${span}`, title: name, value: num(own.beta),
        strip: { heading: "Against other funds in the category", points: funds.map((f) => ({ ...f, own: f.id === id })), index: { name: data.benchmarkName, value: 1 }, format: (v) => num(v), note: "The index is always 1. No quartiles here, because neither a high nor a low beta is better." },
        working: [
          { formula: "Beta = correlation with the index × fund volatility ÷ index volatility", filled: `${num(now.correlation, 3)} × ${two(own.volatility)} ÷ ${two(index.volatility)} = ${num(own.beta)}` },
          { formula: "What it means", filled: `When the index moved 1%, the fund moved about ${num(own.beta)}% the same way.` },
        ],
        facts: [["Category median", num(medianOf(funds.map((f) => f.value)))], based],
        list: everyone(funds, id, (v) => num(v)), method: "beta",
      };
    case "trackingError":
      return {
        measure: `Tracking error, ${span}`, title: name, value: two(own.trackingError),
        strip: { heading: "Against other funds in the category", points: funds.map((f) => ({ ...f, own: f.id === id })), format: two, note: "No quartiles here. A low figure means the fund behaves like its index, which is not good or bad by itself." },
        working: [{ formula: "Tracking error = standard deviation of (fund − index) each month × √12", filled: `${pct(own.trackingError / ROOT12, 3)} × ${num(ROOT12, 3)} = ${two(own.trackingError)}` }],
        facts: [["Category median", two(medianOf(funds.map((f) => f.value)))], ["Compared with", data.benchmarkName], based],
        list: everyone(funds, id, two), method: "tracking",
      };
  }
}

const everyone = (funds: { id: string; name: string; value: number }[], id: string, format: (v: number) => string): Evidence["list"] => ({
  heading: `All ${funds.length} funds, highest first`,
  rows: [...funds].sort((a, b) => b.value - a.value).map((f) => [f.name, format(f.value), f.id === id]),
});

export function fallEvidence(data: RiskData, i: number): Evidence {
  const f = data.falls[i];
  return {
    measure: `Fall ${i + 1} of ${data.falls.length}, deepest first`, title: data.meta.name, value: two(f.depth),
    working: [
      { formula: "Fall = lowest NAV ÷ highest NAV before it − 1", filled: `${nav(f.troughValue)} ÷ ${nav(f.peakValue)} − 1 = ${two(f.depth)}` },
      { formula: "Rise needed to recover = high ÷ low − 1", filled: `${nav(f.peakValue)} ÷ ${nav(f.troughValue)} − 1 = ${two(f.peakValue / f.troughValue - 1)}` },
    ],
    facts: [
      ["High before it", `₹${nav(f.peakValue)} on ${day(f.peak)}`], ["Lowest point", `₹${nav(f.troughValue)} on ${day(f.trough)}`], ["Time falling", `${f.daysDown} days`],
      ["Back to the old high", f.recovered ? day(f.recovered) : "Not yet"], ...(f.daysUp === null ? [] : [["Time recovering", `${f.daysUp} days (${duration(f.daysUp)})`] as [string, string]]),
    ],
    method: "drawdown",
  };
}

export function stressEvidence(data: RiskData, i: number): Evidence {
  const r = data.stress[i];
  const base = { title: data.meta.name, method: "stress" };
  if (r.sensitivity) {
    const [own, index] = r.sensitivity;
    const debt = data.meta.assetClass === "debt";
    return {
      ...base, measure: `${r.name}, an estimate`, value: two(r.fund!),
      working: [
        debt
          ? { formula: "Estimate = −duration × rise in rates", filled: `−${num(own)} × 2.00% = ${two(r.fund!)}` }
          : { formula: "Estimate = beta × market fall", filled: `${num(own, 3)} × ${after(-0.55)} = ${two(r.fund!)}` },
      ],
      facts: [
        debt ? ["Fund duration", `${num(own)} years`] : ["Fund beta", num(own, 3)],
        debt ? ["Index duration", `${num(index)} years`] : ["Assumed index fall", two(-0.55)],
        ["Same estimate for the index", two(r.benchmark)], ["On ₹1,00,000", `${rupees(100_000 * (1 + r.fund!))} left`],
      ],
    };
  }
  const [from, to] = r.detail.split("|");
  if (r.fund === null || !r.navs) {
    return {
      ...base, measure: r.name, value: "Too new", working: [{ formula: "Why there is no figure", filled: `The fund launched on ${day(data.meta.launchDate)}, after this event began.` }],
      facts: [["Event", `${day(from)} to ${day(to)}`], [data.benchmarkName, two(r.benchmark)], ...(r.median === null ? [] : [["Category median", two(r.median)] as [string, string]])],
    };
  }
  return {
    ...rankedEvidence({
      funds: r.peers, id: data.meta.id, measure: `${r.name}: return`, format: two, index: { name: data.benchmarkName, value: r.benchmark },
      working: [{ formula: "Return = end NAV ÷ start NAV − 1", filled: `${nav(r.navs[1])} ÷ ${nav(r.navs[0])} − 1 = ${two(r.fund)}` }],
      facts: [["Distance to median", gap(r.fund - r.median!)], [data.benchmarkName, two(r.benchmark)], ["Distance to index", gap(r.fund - r.benchmark)], ["Start NAV", `₹${nav(r.navs[0])} on ${day(from)}`], ["End NAV", `₹${nav(r.navs[1])} on ${day(to)}`]],
      method: "stress",
    }),
  };
}

export function binEvidence(data: RiskData, i: number): Evidence {
  const { bins, months } = data.histogram;
  const b = bins[i];
  const dp = data.meta.assetClass === "debt" ? 2 : 0;
  // Counted in the same way as the bars: whole multiples of the bar width.
  const width = b.to - b.from;
  const slot = (v: number) => Math.floor(v / width + 1e-9);
  const inside = data.monthly.values.map((value, k) => ({ name: monthYear(data.monthly.dates[k]), value })).filter((m) => slot(m.value) === Math.round(b.from / width));
  return {
    measure: `Months between ${pct(b.from, dp)} and ${pct(b.to, dp)}`, title: data.meta.name, value: `${b.count} month${b.count === 1 ? "" : "s"}`,
    working: [{ formula: "Share of all months = months in this band ÷ months of history", filled: `${b.count} ÷ ${months} = ${pct(b.count / months)}` }],
    facts: [["Months below this band", String(bins.slice(0, i).reduce((s, x) => s + x.count, 0))], ["Months above it", String(bins.slice(i + 1).reduce((s, x) => s + x.count, 0))]],
    list: inside.length ? { heading: inside.length === 1 ? "The month" : `The ${inside.length} months, lowest first`, rows: inside.sort((a, c) => a.value - c.value).map((m) => [m.name, two(m.value)]) } : undefined,
    method: "histogram",
  };
}

export function tailEvidence(data: RiskData, horizon: "day" | "month", level: "p95" | "p99", kind: "var" | "cvar"): Evidence {
  const t = data.tail[horizon];
  const loss = t[level][kind];
  const n = t.beyond[level];
  const share = level === "p95" ? 5 : 1;
  const unit = horizon === "day" ? "daily returns" : "overlapping 21-day returns";
  const other = t[level].var;
  return {
    measure: `${kind === "var" ? "VaR" : "CVaR"} ${100 - share}%, one ${horizon}`, title: data.meta.name, value: loss >= 0 ? two(loss) : `${two(-loss)} gain`,
    working: [
      { formula: `Worst ${share}% of ${t.count.toLocaleString("en-IN")} ${unit}`, filled: `${share}% × ${t.count.toLocaleString("en-IN")} = ${num((share / 100) * t.count, 1)}, rounded to ${n} returns` },
      kind === "var"
        ? { formula: "VaR = the mildest return in that worst group", filled: `Number ${n} from the bottom: a return of ${two(-loss)}` }
        : { formula: "CVaR = the average of that whole group", filled: `Average of ${n} returns = ${two(-loss)}` },
    ],
    facts: [["On ₹1,00,000", loss >= 0 ? `${rupees(loss * 100_000)} lost` : `${rupees(-loss * 100_000)} gained`], ...(kind === "cvar" ? [["VaR, where the group starts", two(-other) ] as [string, string]] : []), ["Single worst", two(t.worst[0].value)]],
    list: { heading: `The ${t.worst.length} worst`, rows: t.worst.map((w) => [horizon === "day" ? day(w.to) : `${day(w.from)} to ${day(w.to)}`, two(w.value)]) },
    method: "var",
  };
}

export function captureEvidence(name: string, c: Capture, side: "up" | "down", months: number): Evidence {
  const [fund, index] = c.pace[side];
  const count = side === "up" ? c.upMonths : c.downMonths;
  const word = side === "up" ? "rose" : "fell";
  return {
    measure: `Share of the months when the index ${word}`, title: name, value: pct(c[side]),
    working: [
      { formula: `Capture = fund’s yearly pace ÷ index’s yearly pace, in those ${count} months only`, filled: `${two(fund)} ÷ ${two(index)} = ${pct(c[side])}` },
      { formula: "What it means", filled: `For every 1% the index ${word}, the fund ${word} about ${num(c[side])}%.` },
    ],
    facts: [["Months the index " + word, `${count} of ${months}`], [`The other side (${side === "up" ? "falls" : "rises"})`, pct(side === "up" ? c.down : c.up)], ["Up minus down", points(c.up - c.down)]],
    method: "capture",
  };
}
