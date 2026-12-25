"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { CaptureChart, type CapturePoint } from "@/components/charts/CaptureChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart } from "@/components/charts/LineChart";
import { MatrixHeatmap } from "@/components/charts/MatrixHeatmap";
import { EvidenceButton, useEvidence } from "@/components/evidence/EvidenceProvider";
import { FundPicker } from "@/components/search/FundPicker";
import { CopyLink } from "@/components/ui/CopyLink";
import { Loading } from "@/components/ui/Loading";
import { QuarterTag } from "@/components/ui/Quarter";
import { Segmented } from "@/components/ui/Segmented";
import { fundHref } from "@/config/navigation";
import { SLOTS } from "@/config/theme";
import { categoryById } from "@/config/universe";
import { correlation, overlap } from "@/lib/calculations/compare";
import { PERIODS, growthOf, lastMonths } from "@/lib/calculations/returns";
import { FILES, useFiles, type MarketFile, type NavFile } from "@/lib/data/client";
import type { CompareFund } from "@/lib/data/compare";
import type { CategoryView } from "@/lib/data/views";
import { returnEvidence, type Evidence } from "@/lib/evidence";
import { crore, day, given, num, pct, points, rupees } from "@/lib/format";
import type { CategoryId, FundMeta } from "@/types";

/** A chosen fund and the colour slot it keeps for as long as it is on the page. */
export interface Picked {
  fund: CompareFund;
  slot: number;
}

type Listed = Pick<FundMeta, "id" | "name" | "category">;
type Categories = Partial<Record<CategoryId, CategoryView>>;
const short = (f: CompareFund) => f.meta.name.replace(/ Fund$/, "");

export function CompareView({ funds, start }: { funds: Listed[]; start: string[] }) {
  const [ids, setIds] = useState<(string | null)[]>(() => [0, 1, 2, 3].map((i) => start[i] ?? null));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("f")?.split(",").slice(0, 4) ?? [];
    const known = asked.map((id) => (funds.some((f) => f.id === id) ? id : null)).map((id, i, all) => (all.indexOf(id) === i ? id : null));
    if (known.some(Boolean)) setIds([0, 1, 2, 3].map((i) => known[i] ?? null));
    setReady(true);
  }, [funds]);
  useEffect(() => {
    if (ready) window.history.replaceState(null, "", `?f=${ids.map((i) => i ?? "").join(",").replace(/,+$/, "")}`);
  }, [ids, ready]);

  // Nothing is loaded until the address has been read, so a shared link does not fetch the starting funds first.
  const chosen = useMemo(() => (ready ? ids.flatMap((id, slot) => (id ? [{ id, slot }] : [])) : []), [ids, ready]);
  const put = (slot: number, id: string | null) => setIds((x) => x.map((v, i) => (i === slot ? id : v)));

  return (
    <>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ids.map((id, slot) => (
          <div key={slot} className="relative border-t-4 pt-3" style={{ borderColor: id ? SLOTS[slot] : "var(--color-line)" }}>
            <FundPicker
              label={`Fund ${slot + 1}`}
              name={funds.find((f) => f.id === id)?.name ?? null}
              placeholder="Add a fund"
              current={id}
              taken={ids.filter((x) => x !== null)}
              onPick={(next) => put(slot, next)}
            />
            {id && <button type="button" onClick={() => put(slot, null)} aria-label={`Remove fund ${slot + 1}`} className="min-h-9 text-sm max-sm:absolute max-sm:top-1 max-sm:right-0 sm:mt-1 font-medium text-muted underline underline-offset-4 hover:text-brand">Remove</button>}
          </div>
        ))}
      </div>
      <div className="mt-4"><CopyLink /></div>

      {ready && chosen.length < 2 ? (
        <p className="mt-8 card p-8 text-lg">Choose at least two funds above to compare them.</p>
      ) : (
        <div className="mt-8"><Comparison funds={funds} chosen={chosen} /></div>
      )}
    </>
  );
}

/** Every comparison chart for two to four funds. Keep `chosen` the same object between renders. */
export function Comparison({ funds, chosen }: { funds: Listed[]; chosen: { id: string; slot: number }[] }) {
  const groups = useMemo(() => [...new Set(chosen.map((c) => funds.find((f) => f.id === c.id)!.category))], [chosen, funds]);
  const files = useFiles<unknown>([...chosen.map((c) => FILES.fund(c.id, "compare")), ...groups.map(FILES.category)]);
  const loaded = useMemo(() => {
    if (files.status !== "ready") return null;
    const picked = chosen.map((c, i): Picked => ({ slot: c.slot, fund: files.data[i] as CompareFund }));
    return { picked, categories: Object.fromEntries(groups.map((g, i) => [g, files.data[chosen.length + i]])) as Categories };
  }, [files.status === "ready" && files.data, chosen, groups]);
  if (files.status !== "ready" || !loaded) return <Loading files={files.status === "ready" ? { status: "loading" } : files} what="the chosen funds" shape={{ cards: ["wide", "wide", "wide"] }} />;
  return (
    <div className="arrive-cards grid grid-cols-[minmax(0,1fr)] gap-5">
      <Growth picked={loaded.picked} />
      <Summary {...loaded} />
      <Years picked={loaded.picked} />
      <Correlation picked={loaded.picked} />
      <Overlap picked={loaded.picked} />
      <Captures {...loaded} />
    </div>
  );
}

const legendOf = (picked: Picked[]) => picked.map((p) => ({ name: p.fund.meta.name, color: SLOTS[p.slot] }));

function Growth({ picked }: { picked: Picked[] }) {
  const [span, setSpan] = useState("60");
  const files = useFiles<MarketFile | NavFile>([FILES.market, ...picked.map((p) => FILES.fund(p.fund.meta.id, "nav"))]);
  const view = useMemo(() => {
    if (files.status !== "ready") return null;
    const [market, ...navs] = files.data as [MarketFile, ...NavFile[]];
    const start = Math.max(...navs.map((n) => n.startIndex));
    const dates = market.dates.slice(start);
    return {
      since: dates[0],
      late: start > 0,
      months: Math.floor(dates.length / 21),
      lines: navs.map((n, i) => ({ name: picked[i].fund.meta.name, color: SLOTS[picked[i].slot], series: growthOf(lastMonths({ dates, values: n.nav.slice(start - n.startIndex) }, Number(span))) })),
    };
  }, [files, picked, span]);
  const order = view && [...view.lines].sort((a, b) => b.series.values.at(-1)! - a.series.values.at(-1)!);
  const from = view?.lines[0].series.dates[0];
  return (
    <ChartCard
      title="Growth of ₹10,000 from the same day" method="return"
      reading={order ? `Since ${day(from!)}, ${order[0].name} grew most, to ${rupees(order[0].series.values.at(-1)!)}. ${order.at(-1)!.name} reached ${rupees(order.at(-1)!.series.values.at(-1)!)}.` : "All funds start together, so the lines can be compared fairly."}
      controls={<Segmented label="Period" options={[{ id: "12", name: "1Y" }, { id: "36", name: "3Y" }, { id: "60", name: "5Y" }, { id: "120", name: "10Y" }]} value={span} onChange={setSpan} />}
      legend={view ? view.lines.map((l) => ({ ...l, value: rupees(l.series.values.at(-1)!) })) : legendOf(picked)}
      table={view ? { head: ["Date", ...view.lines.map((l) => l.name)], rows: view.lines[0].series.dates.map((d, i) => [day(d), ...view.lines.map((l) => rupees(l.series.values[i]))]).filter((_, i, all) => (all.length - 1 - i) % 21 === 0).reverse() } : undefined}
      note={view?.late && view.months < Number(span) ? `Starts on ${day(view.since)}, when the newest of these funds launched.` : "After costs, before tax."}
    >
      {view ? (
        <LineChart lines={view.lines} format={rupees} height={400} label="Growth of ₹10,000 for the chosen funds" />
      ) : (
        files.status !== "ready" && <div className="grid min-h-[376px]"><Loading files={files} what="fund prices" tall={false} /></div>
      )}
    </ChartCard>
  );
}

interface Loaded {
  picked: Picked[];
  categories: Categories;
}

function Summary({ picked, categories }: Loaded) {
  const mixed = new Set(picked.map((p) => p.fund.meta.category)).size > 1;
  const facts: [string, (f: CompareFund) => string][] = [
    ["Category", (f) => categoryById(f.meta.category).name],
    ["Volatility, 3Y", (f) => (f.volatility === null ? "Too new" : pct(f.volatility))],
    ["Sharpe ratio, 3Y", (f) => (f.sharpe === null ? "Too new" : num(f.sharpe))],
    ["Yearly cost", (f) => given(f.meta.ter, (v) => `${num(v)}%`)],
    ["Average assets, latest quarter", (f) => given(f.meta.aum, crore)],
    ["Prices since", (f) => day(f.meta.since)],
  ];
  return (
    <section className="card p-5 sm:p-6">
      <h3 className="text-lg">Side by side</h3>
      <p className="mt-1 max-w-prose text-sm text-muted">
        Returns over one year are yearly averages. {mixed ? "These funds are in different categories, so compare the ranks, not only the returns: each is ranked in its own category." : "The coloured label is the fund’s rank in the category."} Select a return to see where it came from.
      </p>
      <div className="relative mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Side by side table, scrolls sideways">
        <table className="w-full min-w-[42rem] text-sm">
          <thead>
            <tr>
              <td className="sticky left-0 z-10 w-28 bg-paper" />
              {picked.map((p) => (
                <th key={p.fund.meta.id} scope="col" className="px-3 pb-3 text-left align-bottom">
                  <span aria-hidden="true" className="mb-2 block h-1 w-10" style={{ background: SLOTS[p.slot] }} />
                  <Link href={fundHref(p.fund.meta.id, "overview")} className="underline underline-offset-4 hover:text-brand">{p.fund.meta.name}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERIODS.map((period) => (
              <tr key={period.id} className="border-t border-line">
                <th scope="row" className="sticky left-0 z-10 bg-paper py-2 text-left font-semibold">{period.id} return</th>
                {picked.map(({ fund }) => {
                  const c = fund.cells[period.id];
                  return (
                    <td key={fund.meta.id} className="px-3 py-2 whitespace-nowrap">
                      {c ? <><span className="inline-block w-14 font-semibold"><EvidenceButton label={`${fund.meta.name}, ${period.id} return ${pct(c.value)}`} evidence={() => returnEvidence(categories[fund.meta.category]!, fund.meta.id, period.id)}>{pct(c.value)}</EvidenceButton></span><QuarterTag quarter={c.quartile}>{c.rank} of {c.count}</QuarterTag></> : <span className="text-muted">Too new</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
            {facts.map(([name, value]) => (
              <tr key={name} className="border-t border-line">
                <th scope="row" className="sticky left-0 z-10 bg-paper py-2 pr-2 text-left font-semibold">{name}</th>
                {picked.map(({ fund }) => <td key={fund.meta.id} className="px-3 py-2">{value(fund)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Years({ picked }: { picked: Picked[] }) {
  const years = [...new Set(picked.flatMap((p) => p.fund.years.map((y) => y.year)))].sort();
  const partial = picked.flatMap((p) => p.fund.years.slice(-1)).at(0);
  const value = (f: CompareFund, y: number) => f.years.find((x) => x.year === y)?.value ?? null;
  const name = (y: number) => (partial?.partial && y === partial.year ? `${y} so far` : String(y));
  const worst = picked.filter((p) => p.fund.years.length).map((p) => ({ name: p.fund.meta.name, low: Math.min(...p.fund.years.map((y) => y.value)) })).sort((a, b) => b.low - a.low)[0];
  if (!worst) return null;
  return (
    <ChartCard
      title="Return in each calendar year"
      reading={`${worst.name} had the mildest worst year, at ${pct(worst.low)}.`}
      legend={legendOf(picked)}
      table={{ head: ["Year", ...picked.map((p) => p.fund.meta.name)], rows: years.map((y) => [name(y), ...picked.map((p) => { const v = value(p.fund, y); return v === null ? "Not running" : pct(v); })]).reverse() }}
      note="A missing bar means the fund has no prices from before that year began."
    >
      <BarChart
        categories={years.map(String)}
        heading={(i) => name(years[i])}
        series={picked.map((p) => ({ name: short(p.fund), color: SLOTS[p.slot], values: years.map((y) => value(p.fund, y)) }))}
        format={pct}
        axisFormat={(v) => pct(v, 0)}
        height={340}
        label="Calendar-year returns of the chosen funds"
      />
    </ChartCard>
  );
}

/** Every pair once, as { a, b, value }, highest first. */
function pairs(funds: CompareFund[], values: number[][]) {
  return funds.flatMap((a, i) => funds.slice(i + 1).map((b, k) => ({ a: short(a), b: short(b), value: values[i][i + 1 + k] }))).sort((x, y) => y.value - x.value);
}
const pairTable = (list: ReturnType<typeof pairs>, name: string, format: (v: number) => string) => ({ head: ["Pair", name], rows: list.map((p) => [`${p.a} and ${p.b}`, format(p.value)]) });

/** Explains why two funds have the correlation shown. */
function correlationEvidence(a: CompareFund, b: CompareFund, value: number, months: number): Evidence {
  const x = a.monthly.slice(-months);
  const y = b.monthly.slice(-months);
  const together = x.filter((v, i) => v > 0 === y[i] > 0).length;
  const gaps = x.map((v, i) => Math.abs(v - y[i]));
  return {
    measure: "Correlation", title: `${short(a)} and ${short(b)}`, value: num(value),
    working: [
      { formula: "Covariance of monthly returns ÷ (one fund’s standard deviation × the other’s)", filled: `From ${months} pairs of monthly returns = ${num(value)}` },
      { formula: "What it means", filled: value > 0.8 ? "They rise and fall almost together, so holding both spreads little risk." : value > 0.4 ? "They often move the same way." : value > -0.2 ? "They have little link, so holding both spreads risk." : "They tend to move in opposite ways." },
    ],
    facts: [["Months in the same direction", `${together} of ${months}`], ["Average monthly gap", points(gaps.reduce((s, g) => s + g, 0) / months, 2).replace("+", "")], ["Widest monthly gap", points(Math.max(...gaps), 2).replace("+", "")]],
    method: "correlation",
  };
}

/** Holdings that both funds own, the largest shared weight first. */
function sharedHoldings(a: CompareFund, b: CompareFund) {
  const other = new Map(b.portfolio!.holdings);
  return a.portfolio!.holdings
    .flatMap(([i, w], k) => (other.has(i) ? [{ name: a.portfolio!.names[k], a: w, b: other.get(i)!, min: Math.min(w, other.get(i)!) }] : []))
    .sort((x, y) => y.min - x.min);
}

/** Lists the shared holdings that add up to an overlap. */
function overlapEvidence(a: CompareFund, b: CompareFund, value: number): Evidence {
  const shared = sharedHoldings(a, b);
  const top = shared[0];
  return {
    measure: "Shared holdings", title: `${short(a)} and ${short(b)}`, value: pct(value),
    working: [
      { formula: "Add up the smaller weight of every holding both funds own", filled: shared.length ? `${shared.slice(0, 3).map((s) => pct(s.min)).join(" + ")}${shared.length > 3 ? ` + ${shared.length - 3} more` : ""} = ${pct(value)}` : "No holding appears in both funds, so the total is 0%." },
      ...(top ? [{ formula: `Largest: ${top.name}`, filled: `${pct(top.a)} and ${pct(top.b)}, so ${pct(top.min)} counts` }] : []),
    ],
    facts: [["Holdings in both", String(shared.length)], [`Held by ${short(a)}`, String(a.portfolio!.holdings.length)], [`Held by ${short(b)}`, String(b.portfolio!.holdings.length)]],
    list: shared.length ? { heading: `All ${shared.length} shared holdings`, rows: shared.map((s): [string, string] => [s.name, `${pct(s.a)} and ${pct(s.b)}`]) } : undefined,
    method: "overlap",
  };
}

function Correlation({ picked }: { picked: Picked[] }) {
  const show = useEvidence();
  const funds = useMemo(() => picked.map((p) => p.fund), [picked]);
  const { values, months } = useMemo(() => {
    const months = Math.min(36, ...funds.map((f) => f.monthly.length));
    return { months, values: funds.map((a) => funds.map((b) => correlation(a.monthly.slice(-months), b.monthly.slice(-months)))) };
  }, [funds]);
  const list = pairs(funds, values);
  const [top, low] = [list[0], list[list.length - 1]];
  return (
    <ChartCard
      title="Do they move together?" method="correlation"
      reading={`Correlation of monthly returns. 1 means they always move together; near 0 means no link. ${low.value < 0.5 ? `${low.a} and ${low.b} spread risk best, at ${num(low.value)}.` : `Every pair is at least ${num(low.value)}, so holding all of them spreads little risk.`}`}
      table={pairTable(list, "Correlation", (v) => num(v))}
      note={`Select a cell for the detail. Last ${months} months. Closest pair: ${top.a} and ${top.b}, ${num(top.value)}.`}
    >
      <MatrixHeatmap names={funds.map(short)} values={values} format={(v) => num(v)} max={1} label="Correlation table" onSelect={(r, c) => show(correlationEvidence(funds[r], funds[c], values[r][c], months))} />
    </ChartCard>
  );
}

function Overlap({ picked }: { picked: Picked[] }) {
  const show = useEvidence();
  const funds = useMemo(() => picked.flatMap((p) => (p.fund.portfolio ? [p.fund] : [])), [picked]);
  const without = picked.filter((p) => !p.fund.portfolio).map((p) => p.fund.meta.name);
  const values = useMemo(() => funds.map((a) => funds.map((b) => overlap(a.portfolio!.holdings, b.portfolio!.holdings))), [funds]);
  if (funds.length < 2) {
    return (
      <ChartCard title="Do they own the same things?" method="overlap" reading="The share of the portfolio two funds have in common.">
        <p className="border-y border-line py-8">Not shown: this needs the holdings of at least two of these funds, and we do not have complete lists for them yet.</p>
      </ChartCard>
    );
  }
  const list = pairs(funds, values);
  const top = list[0];
  const [a, b] = [funds.find((f) => short(f) === top.a)!, funds.find((f) => short(f) === top.b)!];
  const shared = sharedHoldings(a, b).slice(0, 5);
  return (
    <ChartCard
      title="Do they own the same things?" method="overlap"
      reading={top.value > 0.005 ? `Share of the portfolio two funds have in common. ${top.a} and ${top.b} overlap most, at ${pct(top.value, 0)}.` : "None of these funds hold anything in common."}
      table={pairTable(list, "Shared holdings", (v) => pct(v))}
      note={`Select a cell to see what is shared. Holdings on ${day(funds[0].portfolio!.asOf)}. Adds up the smaller weight of every shared holding.${without.length ? ` Not included, as we have no complete list of their holdings: ${without.join(", ")}.` : ""}`}
    >
      <MatrixHeatmap names={funds.map(short)} values={values} format={(v) => pct(v, 0)} max={0.8} label="Overlap table" onSelect={(r, c) => show(overlapEvidence(funds[r], funds[c], values[r][c]))} />
      {shared.length > 0 && (
        <div className="mt-5 max-w-2xl">
          <h4 className="text-sm font-semibold">Largest shared holdings of the closest pair</h4>
          <table className="mt-2 w-full text-sm">
            <thead><tr className="text-left text-muted"><th scope="col" className="py-1 font-normal">Holding</th><th scope="col" className="py-1 text-right font-normal">{top.a}</th><th scope="col" className="py-1 text-right font-normal">{top.b}</th></tr></thead>
            <tbody>{shared.map((s) => <tr key={s.name} className="border-t border-line"><th scope="row" className="py-1.5 text-left font-medium">{s.name}</th><td className="py-1.5 text-right">{pct(s.a)}</td><td className="py-1.5 text-right">{pct(s.b)}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </ChartCard>
  );
}

function Captures({ picked, categories }: Loaded) {
  const usable = picked.filter((p) => p.fund.capture);
  const points = useMemo((): CapturePoint[] => {
    const color = new Map(picked.map((p) => [p.fund.meta.id, SLOTS[p.slot]]));
    return Object.values(categories).flatMap((c) => c.captures.map((f) => ({ ...f, color: color.get(f.id) })));
  }, [picked, categories]);
  const left = picked.filter((p) => !p.fund.capture).map((p) => p.fund.meta.name);
  const best = [...usable].sort((a, b) => b.fund.capture!.up / b.fund.capture!.down - a.fund.capture!.up / a.fund.capture!.down)[0];
  return (
    <ChartCard
      title="Who joined the rises and dodged the falls?" method="capture"
      reading={best ? `Top left is best. ${best.fund.meta.name} has the best balance here: ${pct(best.fund.capture!.up, 0)} of the rises and ${pct(best.fund.capture!.down, 0)} of the falls.` : "Share of the index’s rising and falling months each fund took part in."}
      legend={best ? legendOf(usable) : undefined}
      table={points.length ? { head: ["Fund", "Share of rises", "Share of falls"], rows: [...points].sort((a, b) => b.up / b.down - a.up / a.down).map((p) => [p.name, pct(p.up), pct(p.down)]) } : undefined}
      note={`Last 36 months, each fund against its own index. Grey dots are category peers.${left.length ? ` Not shown: ${left.join(", ")}, because the fund and its index have too short a history in common.` : ""}`}
    >
      {points.length ? <CaptureChart points={points} /> : <p className="border-y border-line py-8">Not shown: these funds and their indexes have under three years of history in common.</p>}
    </ChartCard>
  );
}
