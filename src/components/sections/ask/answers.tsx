"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { PeerStrip } from "@/components/evidence/PeerStrip";
import { FundPicker } from "@/components/search/FundPicker";
import { Comparison } from "@/components/sections/compare/CompareView";
import { FundView } from "@/components/sections/fund/FundView";
import { PlainTable } from "@/components/ui/PlainTable";
import { QuarterTag } from "@/components/ui/Quarter";
import { chartAnchor } from "@/config/charts";
import { METHOD_GROUPS } from "@/config/methods";
import { FUND_TABS, fundHref } from "@/config/navigation";
import { COLORS } from "@/config/theme";
import { CATEGORIES, categoryById } from "@/config/universe";
import { similarTo } from "@/lib/ask/similar";
import type { AskFile, AskFund, Field, Filter, Intent } from "@/lib/ask/types";
import { applyFilter } from "@/lib/ask/understand";
import { figure, isYear, periodText, yearOf, yearsOf } from "@/lib/ask/years";
import { quartileOf } from "@/lib/calculations/peers";
import { crore, num, pct } from "@/lib/format";
import { list } from "@/lib/reviews/words";
import { Answer, Chips, plain, shortName, type Ask } from "./parts";

type Of<K extends Intent["kind"]> = Extract<Intent, { kind: K }>;
interface Props<K extends Intent["kind"]> {
  intent: Of<K>;
  file: AskFile;
  ask: Ask;
}
const get = (file: AskFile, id: string) => file.funds.find((f) => f.id === id)!;
const FundLink = ({ fund }: { fund: AskFund }) => <Link href={fundHref(fund.id, "overview")} className="tap underline underline-offset-4 hover:text-brand">{fund.name}</Link>;
const button = "inline-flex min-h-11 items-center rounded-card border border-field bg-paper px-4 font-semibold hover:border-brand hover:text-brand";
const compareAll = (funds: AskFund[]) => `Compare ${funds.map((f) => f.name).join(", ")}`;
/** The largest funds of the same category, as something to compare with. */
const largestPeers = (file: AskFile, fund: AskFund, count: number) => file.funds.filter((f) => f.category === fund.category && f.id !== fund.id).sort((a, b) => (b.aum ?? 0) - (a.aum ?? 0)).slice(0, count);

/** What a fund did in one calendar year, in a sentence. */
function yearSentence(fund: AskFund, year: string, file: AskFile) {
  const y = yearOf(fund, year, file);
  if (!y) return `It was not running for all of ${year}, so there is no figure for that year.`;
  const when = periodText(year, file.openYear);
  return `${when.charAt(0).toUpperCase()}${when.slice(1)} it returned ${pct(y.value)}, number ${y.rank} of ${y.count} ${categoryById(fund.category).name} funds. Its deepest fall within the year was ${pct(y.fall)}.`;
}

export function CompareAnswer({ intent, file, ask }: Props<"compare">) {
  const key = intent.ids.join();
  const chosen = useMemo(() => key.split(",").map((id, slot) => ({ id, slot })), [key]);
  const funds = intent.ids.map((id) => get(file, id));
  if (funds.length < 2) {
    return (
      <Answer title={`Compare ${shortName(funds[0].name)} with what?`} lead="Pick a second fund, or start with one of the largest in the same category.">
        <div className="max-w-md"><FundPicker label="Second fund" name={null} taken={intent.ids} onPick={(id) => ask(compareAll([funds[0], get(file, id)]))} /></div>
        <Chips label="Or compare with" ask={ask} items={largestPeers(file, funds[0], 3).map((f) => [shortName(f.name), compareAll([funds[0], f])])} />
      </Answer>
    );
  }
  return (
    <Answer title={`${list(funds.map((f) => shortName(f.name)), 4)}, side by side`}>
      {intent.year && (
        <div className="card p-5 sm:p-6">
          <h3 className="mb-3 text-lg">{`${periodText(intent.year, file.openYear).replace("in ", "")}, the year you asked about`}</h3>
          <PlainTable label={`Figures for ${intent.year}`} head={["Fund", "Return", "Deepest fall"]} rows={funds.map((f) => { const y = f.years[intent.year!]; return [f.name, ...(y ? y.map((v) => pct(v)) : ["Too new", "Too new"])]; })} />
        </div>
      )}
      <Comparison funds={file.funds} chosen={chosen} />
      <Link href={`/compare/?f=${key}`} className={button}>Change the funds on the Compare page</Link>
    </Answer>
  );
}

export function FundAnswer({ intent, file, ask }: Props<"fund">) {
  const fund = get(file, intent.id);
  const tab = FUND_TABS.find((t) => t.id === intent.tab)!;
  const area = useRef<HTMLDivElement>(null);
  const [found, setFound] = useState(false);
  // The charts arrive after their data, so the wanted one is looked for until it is there.
  useEffect(() => {
    if (!intent.chart) return;
    const look = () => {
      const card = area.current?.querySelector(`#${CSS.escape(chartAnchor(intent.chart!))}`);
      if (!card) return;
      watch.disconnect();
      setFound(true);
      card.classList.add("asked-for");
      card.scrollIntoView({ block: "start" });
    };
    const watch = new MutationObserver(look);
    watch.observe(area.current!, { childList: true, subtree: true });
    look();
    return () => watch.disconnect();
  }, [intent.id, intent.chart]);
  const about = intent.chart && found ? `The chart you asked for is outlined below, with the rest of the ${tab.name.toLowerCase()} charts around it.` : intent.tab === "overview" ? undefined : `Here you can see ${tab.about}`;
  const lead = intent.year ? [yearSentence(fund, intent.year, file), about].filter(Boolean).join(" ") : about;
  return (
    <Answer title={`${fund.name}${intent.tab === "overview" ? "" : `: ${tab.name.toLowerCase()}`}`} lead={lead}>
      <div ref={area}><FundView fund={fund.id} category={fund.category} tab={intent.tab} /></div>
      <nav aria-label={`More about ${fund.name}`} className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="text-muted">On the fund’s own page:</span>
        {FUND_TABS.map((t) => <Link key={t.id} href={fundHref(fund.id, t.id)} className="font-medium text-brand underline underline-offset-4 hover:text-brand-dark">{t.name}</Link>)}
      </nav>
      <Chips label="Ask next" ask={ask} items={[[`Funds similar to ${shortName(fund.name)}`, `Funds similar to ${fund.name}`], ...largestPeers(file, fund, 1).map((p): [string, string] => [`Compare with ${shortName(p.name)}`, compareAll([fund, p])])]} />
    </Answer>
  );
}

export function SimilarAnswer({ intent, file, ask }: Props<"similar">) {
  const fund = get(file, intent.id);
  const all = useMemo(() => similarTo(intent.id, file), [intent.id, file]);
  const shown = all.filter((s) => (fund.holds ? s.shared !== null : s.correlation !== null)).slice(0, 10);
  if (!shown.length) return <Answer title={`Nothing to match ${shortName(fund.name)} with yet`} lead="The fund is too new, and we do not have a complete list of what it holds." />;
  const top = shown[0];
  const value = (s: (typeof shown)[number]) => (fund.holds ? s.shared! : s.correlation!);
  const show = fund.holds ? (v: number) => pct(v, 0) : (v: number) => num(v);
  return (
    <Answer title={`Funds most like ${shortName(fund.name)}`} lead={fund.holds ? `${top.fund.name} is the closest: about ${pct(top.shared!, 0)} of the two portfolios is the same.` : `We do not have a complete list of what this fund holds, so these are the funds whose returns moved most closely with it.`}>
      <ChartCard
        title={fund.holds ? "Share of the portfolio in common" : "How closely returns moved together"}
        reading={fund.holds ? "Out of every ₹100 in each fund, how much is in the same companies." : "Correlation of monthly returns. 1 means they always moved together."}
        method={fund.holds ? "overlap" : "correlation"}
        table={{ head: ["Fund", "Category", "Shared holdings", "Correlation"], rows: shown.map((s) => [s.fund.name, categoryById(s.fund.category).name, s.shared === null ? "Not known" : pct(s.shared), s.correlation === null ? "Too new" : num(s.correlation)]) }}
        note="Alike does not mean better or worse. Holding two funds this close adds little variety."
      >
        <BarChart horizontal showValues categories={shown.map((s) => shortName(s.fund.name))} series={[{ name: fund.holds ? "Shared holdings" : "Correlation", color: COLORS.fund, values: shown.map(value) }]} format={show} height={shown.length * 34 + 40} label={`Funds most like ${fund.name}`} onSelect={(i) => ask(compareAll([fund, shown[i].fund]))} />
      </ChartCard>
      <Chips label="Ask next" ask={ask} items={[[`Compare it with the closest ${Math.min(3, shown.length)}`, compareAll([fund, ...shown.slice(0, 3).map((s) => s.fund)])], [`Analyse ${shortName(top.fund.name)}`, `Analyse ${top.fund.name}`]]} />
    </Answer>
  );
}

export function CompanyAnswer({ intent, file, ask }: Props<"company">) {
  const company = file.companies[intent.company];
  const name = plain(company.name);
  const rows = company.by.map(([i, weight]) => ({ fund: file.funds[i], weight }));
  const listed = file.funds.filter((f) => f.holds).length;
  const money = rows.reduce((t, r) => t + (r.fund.aum ?? 0) * r.weight, 0);
  const own = intent.id ? get(file, intent.id) : null;
  const mine = own && rows.findIndex((r) => r.fund.id === own.id);
  const lead = own
    ? !own.holds ? `We do not have a complete list of what ${own.name} holds, so we cannot say. Here is who does own ${name}.`
      : mine! >= 0 ? `Yes. ${own.name} has ${pct(rows[mine!].weight)} of its money in ${name}, number ${mine! + 1} of the ${rows.length} funds that own it.`
      : `No. ${name} is not in the latest list of holdings of ${own.name}.`
    : `${rows.length} of the ${listed} funds with a complete list of holdings own it. ${rows[0].fund.name} has the most of its money in it, ${pct(rows[0].weight)}.`;
  const top = rows.slice(0, 12);
  return (
    <Answer title={`Which funds own ${name}?`} lead={lead}>
      <ChartCard
        title={`Largest positions in ${name}`} method="weights"
        reading={`Share of each fund’s money. Together these ${rows.length} funds have roughly ${crore(money)} in the company.`}
        table={{ head: ["Fund", "Category", "Share of the fund"], rows: rows.map((r) => [r.fund.name, categoryById(r.fund.category).name, pct(r.weight, 2)]) }}
        note={`From each fund’s latest monthly list. ${rows.length > top.length ? `The ${top.length} largest are drawn; “View data” has all ${rows.length}.` : ""} Select a bar to analyse the fund.`}
      >
        <BarChart horizontal showValues categories={top.map((r) => shortName(r.fund.name))} series={[{ name: "Share of the fund", color: COLORS.fund, values: top.map((r) => r.weight) }]} format={(v) => pct(v)} height={top.length * 34 + 40} label={`Funds with the most of their money in ${name}`} onSelect={(i) => ask(`Analyse ${top[i].fund.name}`)} />
      </ChartCard>
      <p className="max-w-prose text-muted">FundPrism covers funds, so it can show who owns a company but not analyse the company itself. It has no share prices or company results.</p>
      <Chips label="Did you mean" ask={ask} items={intent.others.map((i) => [plain(file.companies[i].name), `Who owns ${file.companies[i].name}`])} />
    </Answer>
  );
}

const FIELD_NAME: Record<Field, (period: string, openYear: string | null) => string> = { return: (p, open) => (isYear(p) ? `Return ${periodText(p, open)}` : `${p} return${/^([2-9]|10)Y$/.test(p) ? " a year" : ""}`), fall: (p, open) => `Deepest fall ${periodText(p, open)}`, ter: () => "Yearly cost", aum: () => "Average assets", vol: () => "Volatility, 3Y", sharpe: () => "Sharpe ratio, 3Y" };
const FIELD_FORMAT: Record<Field, (v: number) => string> = { return: (v) => pct(v), fall: (v) => pct(v), ter: (v) => `${num(v)}%`, aum: crore, vol: (v) => pct(v), sharpe: (v) => num(v) };
const ORDER: Record<Field, [low: string, high: string]> = { return: ["lowest return first", "highest return first"], fall: ["smallest fall first", "deepest fall first"], ter: ["cheapest first", "costliest first"], aum: ["smallest first", "largest first"], vol: ["calmest first", "largest swings first"], sharpe: ["lowest Sharpe ratio first", "highest Sharpe ratio first"] };

function describe({ category, house, conditions, sort, period }: Filter, openYear: string | null) {
  // The period is part of the order for a fall, and for the return of one year.
  const withPeriod = sort.field === "fall" || (sort.field === "return" && isYear(period));
  const order = ORDER[sort.field][Number(sort.descending)].replace(/ first$/, withPeriod ? ` ${periodText(period, openYear)} first` : " first");
  const which = `${house ? `${house.replace(/ Mutual Fund$/, "")} ` : ""}${category ? `${categoryById(category).name} ` : ""}funds`;
  const rules = conditions.map((c) => `${FIELD_NAME[c.field](period, openYear).toLowerCase().replace("sharpe", "Sharpe").replace(/^(\d+)([ym]) /, (_, n, u) => `${n}${u.toUpperCase()} `)} ${c.over ? "over" : "under"} ${FIELD_FORMAT[c.field](c.value)}`);
  return `${which.charAt(0).toUpperCase()}${which.slice(1)}${rules.length ? ` with ${rules.join(" and ")}` : ""}, ${order}`;
}

const FIRST_ROWS = 10;
/** Figures that belong to a period, rather than to today. */
const dated = (field: Field) => field === "return" || field === "fall";

export function ListAnswer({ intent: { filter }, file, ask }: Props<"list">) {
  const [all, setAll] = useState(false);
  const found = useMemo(() => applyFilter(file.funds, filter), [file, filter]);
  const { field } = filter.sort;
  const read = (f: AskFund, x: Field) => figure(f, x, filter.period);
  const name = (x: Field) => FIELD_NAME[x](filter.period, file.openYear);
  const title = describe(filter, file.openYear);
  const cell = (f: AskFund, x: Field) => { const v = read(f, x); return v === null ? <span className="text-muted">Too new</span> : FIELD_FORMAT[x](v); };
  const funds = filter.top ? found.slice(0, filter.top) : found;
  const rows = all ? funds : funds.slice(0, FIRST_ROWS);
  if (!funds.length) {
    return (
      <Answer title="No fund fits all of that" lead={`Nothing matches this: ${title}. Try a looser limit.`}>
        {filter.category && <Chips label="Ask next" ask={ask} items={[[`All ${categoryById(filter.category).name} funds`, `All ${categoryById(filter.category).name} funds`]]} />}
      </Answer>
    );
  }
  const columns: Field[] = [...new Set<Field>([field, "return", "ter", "vol", "aum"])];
  const drawn = funds.slice(0, 12);
  return (
    <Answer title={title} lead={`${funds.length} ${funds.length === 1 ? "fund" : "funds"}${filter.top && found.length > funds.length ? ` of ${found.length}` : ""}. ${isYear(filter.period) && dated(field) ? `Funds that did not run for all of ${filter.period} are left out. ` : ""}This is a list by one figure, not a recommendation.`}>
      <ChartCard title={name(field)} anchor="Ask list" reading={funds.length > drawn.length ? `The first ${drawn.length} of ${funds.length}. Select a bar to analyse the fund.` : "Select a bar to analyse the fund."} note={field === "fall" ? "The largest drop from a high to a later low in that time, in per cent. Direct plans, after costs." : "Direct plans, after costs."}>
        <BarChart horizontal showValues categories={drawn.map((f) => shortName(f.name))} series={[{ name: name(field), color: COLORS.fund, negativeColor: COLORS.below, values: drawn.map((f) => read(f, field)) }]} format={FIELD_FORMAT[field]} height={drawn.length * 34 + 40} label={title} onSelect={(i) => ask(`Analyse ${drawn[i].name}`)} />
      </ChartCard>
      <div className="card p-5 sm:p-6">
        <PlainTable wide label="Funds that match" head={["Fund", ...(filter.category ? [] : ["Category"]), ...columns.map(name)]} rows={rows.map((f) => [<FundLink key={f.id} fund={f} />, ...(filter.category ? [] : [categoryById(f.category).name]), ...columns.map((c) => cell(f, c))])} />
        {funds.length > FIRST_ROWS && <button type="button" onClick={() => setAll(!all)} className={`mt-4 ${button}`}>{all ? "Show fewer" : `Show all ${funds.length}`}</button>}
      </div>
      {funds.length > 1 && <Chips label="Ask next" ask={ask} items={[[`Compare the first ${Math.min(4, funds.length)}`, compareAll(funds.slice(0, 4))]]} />}
    </Answer>
  );
}

const METHODS = METHOD_GROUPS.flatMap((g) => g.methods);
/** Measures that Ask Prism can show for one fund beside its category. */
const READ: Record<string, { name: string; read: (f: AskFund) => number | null; format: (v: number) => string; lowIsBetter?: boolean }> = {
  sharpe: { name: "Sharpe ratio, 3Y", read: (f) => f.sharpe, format: (v) => num(v) },
  volatility: { name: "Volatility, 3Y", read: (f) => f.vol, format: (v) => pct(v), lowIsBetter: true },
  cost: { name: "Yearly cost", read: (f) => f.ter, format: (v) => `${num(v)}%`, lowIsBetter: true },
  return: { name: "3Y return a year", read: (f) => f.returns["3Y"]?.value ?? null, format: (v) => pct(v) },
  quartile: { name: "3Y return a year", read: (f) => f.returns["3Y"]?.value ?? null, format: (v) => pct(v) },
  capture: { name: "Share of the index’s falls, 3Y", read: (f) => f.down, format: (v) => pct(v, 0), lowIsBetter: true },
};

export function ExplainAnswer({ intent, file, ask }: Props<"explain">) {
  const method = METHODS.find((m) => m.id === intent.method)!;
  const fund = intent.id ? get(file, intent.id) : null;
  const shown = READ[method.id];
  const value = fund && shown ? shown.read(fund) : null;
  const tab = FUND_TABS.find((t) => method.where.name === `${t.name} tab`);
  const peers = fund && shown ? file.funds.filter((f) => f.category === fund.category && shown.read(f) !== null) : [];
  const ranked = [...peers].sort((a, b) => (shown.lowIsBetter ? 1 : -1) * (shown.read(a)! - shown.read(b)!));
  const rank = ranked.findIndex((f) => f.id === fund?.id) + 1;
  const example = fund ?? get(file, file.funds.reduce((a, b) => ((b.aum ?? 0) > (a.aum ?? 0) ? b : a)).id);
  return (
    <Answer title={fund ? `${method.name} of ${shortName(fund.name)}` : method.name} lead={method.plain}>
      {fund && value !== null && (
        <div className="card p-5 sm:p-6">
          <div className="grid gap-8 md:grid-cols-[1fr_1.4fr] md:items-center">
            <div>
              <p className="text-muted">{shown.name}</p>
              <p className="display text-4xl font-semibold">{shown.format(value)}</p>
              <p className="mt-2 flex items-center gap-2"><QuarterTag quarter={quartileOf(rank, ranked.length)} />Number {rank} of {ranked.length} {categoryById(fund.category).name} funds, {shown.lowIsBetter ? "lowest" : "highest"} first</p>
            </div>
            <PeerStrip strip={{ heading: "", one: "fund", format: shown.format, note: "", points: ranked.map((f, i) => ({ name: f.name, value: shown.read(f)!, own: f.id === fund.id, quartile: quartileOf(i + 1, ranked.length) })) }} />
          </div>
        </div>
      )}
      {fund && shown && value === null && <p className="card p-5">{fund.name} is too new for this figure, or it has not been published.</p>}
      <div className="card p-5 sm:p-6">
        <dl className="grid gap-x-10 gap-y-5 md:grid-cols-2">
          <div><dt className="font-semibold">How it is worked out</dt><dd className="mt-1 text-muted">{method.formula}</dd></div>
          <div><dt className="font-semibold">What to watch for</dt><dd className="mt-1 text-muted">{method.care}</dd></div>
        </dl>
      </div>
      <p className="flex flex-wrap gap-3">
        {fund && tab && <Link href={fundHref(fund.id, tab.id)} className={button}>See it on the {tab.name} tab</Link>}
        <Link href={`/methods/#${method.id}`} className={button}>Open it in Methods</Link>
      </p>
      <Chips label="Ask next" ask={ask} items={[...(fund ? [[`Analyse ${shortName(fund.name)}`, `Analyse ${fund.name}`] as [string, string]] : shown ? [[`${method.name} of ${shortName(example.name)}`, `What is the ${method.id === "cost" ? "expense ratio" : method.id === "return" ? "CAGR" : method.id} of ${example.name}`] as [string, string]] : [])]} />
    </Answer>
  );
}

/** Funds that own every one of several companies. */
export function OwnersAnswer({ intent, file, ask }: Props<"owners">) {
  const companies = intent.companies.map((i) => file.companies[i]);
  const names = companies.map((c) => plain(c.name));
  const all = `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  const rows = useMemo(() => {
    const weights = intent.companies.map((i) => new Map(file.companies[i].by));
    return [...weights[0].keys()]
      .filter((f) => weights.every((w) => w.has(f)) && (!intent.category || file.funds[f].category === intent.category))
      .map((f) => ({ fund: file.funds[f], each: weights.map((w) => w.get(f)!) }))
      .sort((a, b) => b.each.reduce((x, y) => x + y) - a.each.reduce((x, y) => x + y));
  }, [intent, file]);
  const who = `${intent.category ? `${categoryById(intent.category).name} funds` : "funds"} with a complete list of holdings`;
  const listed = file.funds.filter((f) => f.holds && (!intent.category || f.category === intent.category)).length;
  const chips = <Chips label="Look at one company" ask={ask} items={names.map((n, i) => [n, `Which funds own ${companies[i].name}`])} />;
  if (!rows.length) return <Answer title={`No fund owns ${all} together`} lead={`None of the ${listed} ${who} has all of them.`}>{chips}</Answer>;
  const sum = (r: (typeof rows)[number]) => r.each.reduce((x, y) => x + y);
  const top = rows.slice(0, 12);
  return (
    <Answer title={`Funds that own ${all}`} lead={`${rows.length} of the ${listed} ${who} own ${names.length === 2 ? "both" : `all ${names.length}`}. ${rows[0].fund.name} has the most in them together, ${pct(sum(rows[0]))} of its money.`}>
      <ChartCard
        title="Share of each fund in these companies together" method="weights" reading={`${names.join(" plus ")}, added up.`}
        table={{ head: ["Fund", "Category", ...names, "Together"], rows: rows.map((r) => [r.fund.name, categoryById(r.fund.category).name, ...r.each.map((v) => pct(v, 2)), pct(sum(r), 2)]) }}
        note={`From each fund’s latest monthly list. ${rows.length > top.length ? `The ${top.length} largest are drawn; “View data” has all ${rows.length}.` : ""} Select a bar to analyse the fund.`}
      >
        <BarChart horizontal showValues categories={top.map((r) => shortName(r.fund.name))} series={[{ name: "Together", color: COLORS.fund, values: top.map(sum) }]} format={(v) => pct(v)} height={top.length * 34 + 40} label={`Funds with the most of their money in ${all}`} onSelect={(i) => ask(`Analyse ${top[i].fund.name}`)} />
      </ChartCard>
      {chips}
    </Answer>
  );
}

/** Says plainly that something is not covered, and offers what is. */
export function MissingAnswer({ intent: { about, what, house, id }, file, ask }: Props<"missing">) {
  const fund = id ? get(file, id) : null;
  const here = house ? file.funds.filter((f) => f.amcName === house).sort((a, b) => (b.aum ?? 0) - (a.aum ?? 0)) : [];
  const brand = house?.replace(/ Mutual Fund$/, "");
  const houseChips = here.length > 0 && <Chips label={`${brand} funds you can ask about`} ask={ask} items={here.slice(0, 6).map((f) => [shortName(f.name), `Analyse ${f.name}`])} />;
  if (about === "fact") {
    return (
      <Answer title={`Prism does not have the ${what}`} lead={`${fund ? `It is on the fund house’s website, in the factsheet of ${fund.name}.` : "It is on the fund house’s website, in the fund’s factsheet."} FundPrism has prices, risk, holdings, size and yearly cost.`}>
        {fund && <Chips label="It can show you" ask={ask} items={[[`Analyse ${shortName(fund.name)}`, `Analyse ${fund.name}`], ["Its yearly cost", `Expense ratio of ${fund.name}`], ["What it holds", `What does ${fund.name} hold`]]} />}
      </Answer>
    );
  }
  if (about === "year" || about === "span") {
    const years = yearsOf(file.funds);
    const full = years.findLast((y) => y !== file.openYear)!;
    const items: [string, string][] = fund ? [[`${shortName(fund.name)} in ${full}`, `${fund.name} in ${full}`], [`All its returns`, `Performance of ${fund.name}`]] : [[`Flexi Cap funds in ${full}`, `Best flexi cap funds in ${full}`], ["Over three years", "Best flexi cap funds over 3 years"]];
    return (
      <Answer title={about === "year" ? `Prism has no figures for ${what}` : `Prism cannot answer for “${what}”`} lead={`It knows each calendar year from ${years[0]} to ${years.at(-1)}, and the last 1, 3, 5 and 10 years. Direct plans, the only ones shown here, began in January 2013.`}>
        <Chips label="You can ask" ask={ask} items={items} />
      </Answer>
    );
  }
  if (about === "sector") {
    const known = plain((file.companies.find((c) => /^infosys/i.test(c.name)) ?? file.companies[0]).name);
    return (
      <Answer title="Prism has no sector figures yet" lead={`It knows which companies each fund owns, but not which of them are ${what} companies. You can ask about one company at a time.`}>
        <Chips label="Try" ask={ask} items={[...(fund ? [[`What ${shortName(fund.name)} holds`, `What does ${fund.name} hold`] as [string, string]] : []), [`Who owns ${known}?`, `Which funds own ${known}?`]]} />
      </Answer>
    );
  }
  const title = about === "name" ? `There is no “${what}” fund here` : `FundPrism does not cover ${what} funds`;
  const lead = about === "name" ? "It may have another name now, or be a kind of fund that is not covered." : "So there are no figures for this one.";
  return (
    <Answer title={title} lead={`${lead} FundPrism covers ten kinds of share fund: ${CATEGORIES.map((c) => c.name.replace(" (tax saver)", "")).join(", ")}.`}>
      {houseChips || <Chips label="You can ask about" ask={ask} items={[["Flexi Cap funds", "Flexi cap funds"], ["Large Cap funds", "Large cap funds"], ["Small Cap funds", "Small cap funds"]]} />}
    </Answer>
  );
}

export function CategoriesAnswer({ intent, ask }: Props<"categories">) {
  const names = intent.categories.map((c) => categoryById(c).name);
  return (
    <Answer title="Prism compares funds, not whole categories" lead="Large and small companies behave too differently to be ranked together. You can open the list for each category, or name one fund from each.">
      <Chips label="Open" ask={ask} items={names.map((n) => [`${n} funds`, `${n} funds`])} />
    </Answer>
  );
}

export function AdviceAnswer({ intent, file, ask }: Props<"advice">) {
  const funds = intent.ids.map((id) => get(file, id));
  const items: [string, string][] =
    funds.length > 1 ? [["Compare them", compareAll(funds)], ...funds.map((f): [string, string] => [`Analyse ${shortName(f.name)}`, `Analyse ${f.name}`])]
    : funds.length ? [[`Analyse ${shortName(funds[0].name)}`, `Analyse ${funds[0].name}`], ["How risky is it?", `How risky is ${funds[0].name}`], ["Find similar funds", `Funds similar to ${funds[0].name}`]]
    : [["Cheapest Flexi Cap funds", "Cheapest flexi cap funds"], ["Calmest Large Cap funds", "Least risky large cap funds"], ["What is a Sharpe ratio?", "What is a Sharpe ratio?"]];
  return (
    <Answer title="Prism does not say what to buy" lead="It cannot know what will happen next, or what suits you. It can show how a fund has behaved, so you can judge for yourself. For advice about your own money, speak to a SEBI-registered investment adviser.">
      <Chips label="It can show you" ask={ask} items={items} />
    </Answer>
  );
}

export function WhichAnswer({ question, file, ask }: { question: string; file: AskFile; ask: Ask }) {
  return (
    <Answer title="Which fund do you mean?" lead="Pick one and the question is asked again for it.">
      <div className="max-w-md"><FundPicker label="Fund" name={null} onPick={(id) => ask(`${question.replace(/[?.]+$/, "")}: ${get(file, id).name}`)} /></div>
    </Answer>
  );
}
