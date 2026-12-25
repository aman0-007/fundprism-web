import { CHARTS } from "@/config/charts";
import type { FundTab } from "@/config/navigation";
import { CATEGORIES } from "@/config/universe";
import type { CategoryId } from "@/types";
import { factIn, themeIn } from "./missing";
import type { AskFile, AskFund, Condition, Field, Filter, Intent, Mention, Understood } from "./types";
import { figure, whenIn, yearsOf } from "./years";

/**
 * Turns a typed question into something the page can show. It works by rules:
 * it finds fund and company names, then looks for words that say what to do.
 * It never makes up a figure, because it only chooses what to show.
 */

const KINDS = ["large", "small", "multi", "flexi", "mid"];
const CATEGORY_NAME = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name]));

/** Lower case, with the many spellings of the categories made one. */
export const tidy = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[’']s\b/g, "").replace(/[’']/g, "")
    .replace(/\b([a-z]{3,6}?) ?-?caps?\b/g, (all, w: string) => { const kind = KINDS.find((k) => k === w) ?? KINDS.find((k) => slip(w, k)); return kind ? `${kind} cap` : all; })
    // Names that many funds had before SEBI fixed the categories.
    .replace(/\bblue ?chip\b|\btop 100\b/g, "large cap").replace(/\blong term equity\b/g, "elss").replace(/\bflexy\b/g, "flexi")
    .replace(/\blarge( cap)? ?(and|&|n) ?mid\b/g, "large mid").replace(/\btax[- ]?sav(er|ing)s?\b/g, "elss");
const wordsOf = (s: string) => s.replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);

/** Words that say nothing about which fund is meant. */
const STOP = new Set(
  ("a an the of in on for to by at as is are was were be been am do does did done has have had can could would should will shall may might it its this that these those them they their there here " +
    "i me my we our you your he she who whom whose which what when where why how and or vs versus with against between than then so but if not no yes ok okay please pls plz hi hello hey thanks " +
    "compare comparing comparison compared difference different similar like alike related resemble matching match same alternative alternatives analyse analyze analysis analysing review study check look see show tell give get find open display plot draw view list want need know " +
    "explain mean means meaning define definition about value values number numbers chart charts graph graphs page tab fund funds mutual scheme schemes mf direct plan growth regular " +
    "good bad best better worst great top bottom high higher highest low lower lowest most least more less much many any all every each some other others one two three four five ten first last latest recent now today year years yr yrs month months day days week " +
    "return returns performance perform performing performed risk risky riskier safe safer cost costs costly cheap cheaper cheapest expense expenses ratio fee fees charge charges size big bigger biggest large larger largest small smaller smallest assets aum " +
    "own owns owned owning hold holds holding holdings held stock stocks share shares company companies sector sectors portfolio invest invests invested investing investment buy buying sell money equity rank ranks ranking ranked category peers index market overlap common both together " +
    "under over above below than within upto around near up down out into from since during indian sharpe alpha beta volatility volatile sip lumpsum nav rolling drawdown fall falls fell fallen drop dropped lost lose loss losses decline declined held crash covid pandemic crisis previous date ytd quartile really actually just also only very too quite doing going still even ever " +
    "me ka ki ke ko se hai hain kya kaisa kaise kaisi kitna kitni kitne kaun kaunsa konsa accha acha achha sabse aur mein bhai sir batao bata dikhao").split(" "),
);
/** Category words: they narrow a search but do not name a fund on their own. */
const GENERIC = new Set("cap large mid small multi flexi focused focus value contra elss".split(" "));
/** Common words inside fund house names. One alone is not enough. */
const WEAK = new Set("bank india capital life sun asset old bridge one".split(" "));

/** Fund house names that are also everyday words. They need a category beside them. */
const SHY = new Set(["trust", "union"]);

interface Names {
  words: string[];
  brand: string[];
  initials: string[];
  category: string[];
}
const cache = new WeakMap<AskFund, Names>();
function namesOf(f: AskFund): Names {
  let n = cache.get(f);
  if (!n) {
    const name = wordsOf(tidy(f.name)).filter((w) => w !== "fund" && w !== "equity");
    const amc = wordsOf(tidy(f.amcName)).filter((w) => w !== "mutual" && w !== "fund");
    const brand = [...new Set([...name, ...amc])].filter((w) => !GENERIC.has(w));
    const nameBrand = name.filter((w) => !GENERIC.has(w));
    n = { words: name, brand, initials: [nameBrand, amc].map((x) => x.map((w) => w[0]).join("")), category: wordsOf(tidy(CATEGORY_NAME[f.category])).filter((w) => GENERIC.has(w)) };
    cache.set(f, n);
  }
  return n;
}

/** One letter added, left out, changed or swapped. */
function slip(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

/** How well one typed word fits a fund: 2 exactly, 1 as a beginning or initials, 0 not at all. */
function fits(word: string, f: AskFund, loose: boolean): number {
  const n = namesOf(f);
  if (GENERIC.has(word)) return n.category.includes(word === "focus" ? "focused" : word) || n.words.includes(word) ? 2 : 0;
  if (n.brand.includes(word)) return 2;
  if (word.length >= 4 && n.brand.some((b) => b.startsWith(word))) return 1;
  if (word.length >= 3 && n.initials.some((i) => i.startsWith(word))) return 1;
  if (word.length >= 6 && n.brand.join("").includes(word)) return 1;
  return loose && word.length >= 4 && n.brand.some((b) => slip(word, b) && (word.length >= 5 || [...word].sort().join() === [...b].sort().join())) ? 0.5 : 0;
}

interface Found extends Mention {
  words: string[];
  matches: AskFund[];
}

/** The longest run of words that names a fund, then whatever is left on both sides of it. */
function scan(words: string[], funds: AskFund[], loose: boolean): Found[] {
  for (let length = Math.min(words.length, 7); length > 0; length--) {
    for (let start = 0; start + length <= words.length; start++) {
      const run = words.slice(start, start + length);
      const naming = run.filter((w) => !GENERIC.has(w));
      if (!naming.some((w) => !WEAK.has(w) && !SHY.has(w)) && naming.length < 2 && !(SHY.has(naming[0]) && run.length > 1)) continue;
      const scored = funds.flatMap((f) => {
        let score = 0;
        for (const w of run) {
          const s = fits(w, f, loose);
          if (!s) return [];
          score += s;
        }
        return [{ f, score }];
      });
      if (!scored.length) continue;
      const top = Math.max(...scored.map((s) => s.score));
const named = (f: AskFund) => Number(namesOf(f).words.join(" ") === run.join(" "));
      // "Mid cap" alone means Mid Cap, not Large & Mid Cap.
      const kinds = run.filter((w) => GENERIC.has(w)).sort().join();
      const exactly = (f: AskFund) => Number(kinds !== "" && [...namesOf(f).category].sort().join() === kinds);
      // A whole name leaves no doubt. Otherwise the largest fund is the one most people mean.
      const all = scored.filter((s) => s.score === top).map((s) => s.f);
      const close = all.some(named) ? all.filter(named) : all.some(exactly) ? all.filter(exactly) : all;
      const matches = close.sort((a, b) => (b.aum ?? 0) - (a.aum ?? 0));
      const here: Found = { said: run.join(" "), words: run, id: matches[0].id, others: [], matches };
      return [...scan(words.slice(0, start), funds, loose), here, ...scan(words.slice(start + length), funds, loose)];
    }
  }
  return [];
}

const SPLIT = /,|;|\?|\.(?!\d)|&|\+|\/|\b(?:and|or|vs|versus|with|against|to)\b/;

export function findFunds(text: string, funds: AskFund[]): Found[] {
  const parts = text.split(SPLIT).map((p) => wordsOf(p).filter((w) => GENERIC.has(w) || !STOP.has(w)).filter((w) => w !== "small" && w !== "large" || new RegExp(`\\b${w} (cap|mid)\\b`).test(p)));
  const exact = parts.map((p) => scan(p, funds, false));
  // Misspelled names: anywhere when nothing was found, otherwise only beside a category word.
  const none = exact.every((x) => !x.length);
  const found = parts.flatMap((p, i) => (exact[i].length || !(none || (p.length > 1 && p.some((w) => GENERIC.has(w)))) ? exact[i] : scan(p, funds, true)));
  // "hdfc and quant flexi cap" means the flexi cap fund of both.
  const shared = found.map((m) => m.words.filter((w) => GENERIC.has(w))).find((w) => w.length);
  const seen = new Set<string>();
  return found.flatMap((m) => {
    let matches = m.matches;
    if (shared && !m.words.some((w) => GENERIC.has(w))) {
      const same = matches.filter((f) => shared.every((w) => fits(w, f, false)));
      if (same.length) matches = same;
    }
    const pick = matches.find((f) => !seen.has(f.id));
    if (!pick) return [];
    seen.add(pick.id);
    return [{ ...m, matches, id: pick.id, others: matches.filter((f) => f !== pick).slice(0, 4).map((f) => f.id) }];
  });
}

/** Everyday names of companies that differ from the listed ones. */
const NICKNAMES: [RegExp, string][] = [[/\bril\b/, "reliance industries"], [/\binfy\b/, "infosys"], [/\bhul\b/, "hindustan unilever"], [/\bl ?(&|and) ?t\b/, "larsen toubro"], [/\bm ?(&|and) ?m\b/, "mahindra mahindra"], [/\bgoogle\b/, "alphabet"], [/\bfacebook\b/, "meta platforms"], [/\bairtel\b/, "bharti airtel"]];
const PLAIN = new Set("ltd limited the and of co company corporation corp inc".split(" "));

/** Companies whose name holds the longest run of the words typed, the most widely held first. */
function findCompanies(text: string, companies: AskFile["companies"]): { words: string[]; matches: number[] } {
  const full = NICKNAMES.reduce((t, [short, name]) => t.replace(short, name), text);
  // "Alpha" and "beta" are measures, but also the first word of some companies.
  const words = wordsOf(full).filter((w) => (!STOP.has(w) || w === "alpha" || w === "beta") && !PLAIN.has(w));
  const names = companies.map((c) => wordsOf(tidy(c.name)).filter((w) => !PLAIN.has(w)));
  for (let length = Math.min(words.length, 5); length > 0; length--) {
    for (let start = 0; start + length <= words.length; start++) {
      const run = words.slice(start, start + length);
      if (run.every((w) => WEAK.has(w) || GENERIC.has(w) || /^\d+$/.test(w))) continue;
      const short = run.join("");
      const matches = names.flatMap((n, i) => (run.every((w) => n.some((x) => x === w || (w.length >= 4 && x.startsWith(w)))) || (length === 1 && short.length >= 3 && n.map((x) => x[0]).join("") === short) ? [i] : []));
      const first = matches.filter((i) => names[i][0].startsWith(run[0]));
      if (matches.length) return { words: run, matches: [...first, ...matches.filter((i) => !first.includes(i))] };
    }
  }
  return { words: [], matches: [] };
}

/** Words for each measure on the Methods page. The narrower ones come first. */
const MEASURES: [RegExp, string][] = [
  [/information ratio/, "information"], [/sortino/, "sortino"], [/sharpe/, "sharpe"], [/tracking error/, "tracking"], [/active share/, "active"], [/\balpha\b/, "alpha"], [/\bbeta\b/, "beta"],
  [/risk ?o ?meter/, "riskometer"], [/volatil|standard deviation/, "volatility"], [/draw ?down/, "drawdown"], [/captur/, "capture"], [/\bc?var\b|value at risk/, "var"], [/skew|histogram/, "histogram"], [/stress/, "stress"],
  [/rolling/, "rolling"], [/xirr|\bsip\b/, "sip"], [/calendar/, "calendar"], [/excess return/, "excess"], [/moving average/, "average"], [/quartile|\bq[1-4]\b/, "quartile"], [/correlat/, "correlation"], [/overlap/, "overlap"],
  [/factor|style/, "factors"], [/net flow|inflow|outflow|\bflows?\b/, "flows"], [/market share/, "share"], [/expense|\bter\b|\bcosts?\b|\bfees?\b/, "cost"], [/median/, "median"], [/cagr|absolute return/, "return"],
];
const YEARLY_CHART = "Return in each calendar year";
const measureIn = (t: string) => MEASURES.find(([r]) => r.test(t))?.[1] ?? null;

const TAB_WORDS: [RegExp, FundTab][] = [
  [/\brisk(y|ier|s)?\b|\bsafe\b|volatil|draw ?down|\bbeta\b|sharpe|crash/, "risk"], [/\bhold(s|ings?)?\b|portfolio|stocks?|owns?\b|sectors?/, "portfolio"], [/\brank|peers?|quartile/, "peers"],
  [/why|beat|trail|alpha|driver|style|factor/, "drivers"], [/\bflows?\b|\baum\b|assets|expense|\bcost|\bfees?\b/, "flows"], [/performance|\bnav\b|returns?|\bsip\b|yearly|monthly/, "performance"],
];

const ADVICE = /should i|shall i|(can|do) i (buy|sell|invest)|worth (it|buying|investing)|\b(buy|sell|recommend|suggest)\b|(to|for) invest(ing|ment)?\b|invest in|(best|good|right|which).*\bfor me\b|\bwill\b.*\b(go|rise|fall|grow|give|return|crash|double|be)\b|predict|forecast|multi ?bagger|next (year|month|week)|in (the )?future|target price|is it (a )?good (time|fund)/;
const EXPLAIN = /\bwhat\b|\bwhy\b|\bhow\b|mean|explain|define|definition|understand|tell me about/;
const CHART = /\b(charts?|graphs?|open|plot|draw|display)\b/;
const SIMILAR = /similar|\balike\b|resembl|match(ing|es)?\b|\brelated\b|alternatives?|\blike\b|same (stocks|holdings|companies|things)/;
const COMPARE = /compar|\bvs\b|versus|differen(ce|t)|\bbetter\b|against each other/;
const OWNS = /\b(own|owns|owned|owning|hold|holds|held|holding|stocks?|shares?|company|exposure|invested in|invests? in)\b/;
const POINTS_BACK = /\b(it|its|this|that|these|those|them|they|their|both)\b/;

const NUMBER_WORDS: Record<string, string> = { one: "1", two: "2", three: "3", five: "5", seven: "7", ten: "10", six: "6" };
/** The period named in the question, as an id such as 3Y or 6M. */
function periodIn(t: string, ids: string[]): string | null {
  const m = t.replace(/\b(one|two|three|five|six|seven|ten)\b/g, (w) => NUMBER_WORDS[w]).match(/\b(\d+) ?-?(y|yr|yrs|year|years|m|month|months)\b/);
  const id = m && `${m[1]}${m[2][0].toUpperCase()}`;
  return id && ids.includes(id) ? id : null;
}

const FELL = "fell|falls?|fallen|drop(?:s|ped)?|lost|lose|loss(?:es)?|crash(?:es|ed)?|declin(?:e|es|ed)|draw ?downs?";
const FIELD: Record<Field, string> = { fall: FELL, ter: "costs?|expense ratios?|expenses?|ter|fees?|charges?", aum: "aum|assets|size", vol: "volatility|swings?", sharpe: "sharpe(?: ratio)?", return: "returns?|returned|gain(?:ed|s)?|cagr" };
const OP = "(under|below|less than|lower than|at most|up ?to|<=?|over|above|more than|greater than|higher than|at least|>=?)";
const AMOUNT = "₹? ?(?:rs\\.? ?)?(\\d[\\d,]*(?:\\.\\d+)?)(?!\\d| ?-?(?:y|yr|yrs|years?|months?)\\b) ?(%|percent|lakh ?(?:cr|crores?)?|l ?cr|k|thousand|crores?|cr)?";

function conditionsIn(t: string): Condition[] {
  return (Object.keys(FIELD) as Field[]).flatMap((field) => {
    const m = t.match(new RegExp(`\\b(?:${FIELD[field]})\\b(?:(?!\\band\\b|,).){0,28}?${OP} ?${AMOUNT}`)) ?? t.match(new RegExp(`${OP} ?${AMOUNT} ?(?:a year |yearly |in )?(?:${FIELD[field]})\\b`));
    if (!m) return [];
    const amount = Number(m[2].replace(/,/g, ""));
    const unit = m[3] ?? "";
    const value = field === "return" || field === "fall" || field === "vol" ? amount / 100 : field === "aum" ? amount * (/^(lakh|l)/.test(unit) ? 1e5 : /^(k|thousand)/.test(unit) ? 1000 : 1) : amount;
    return [{ field, over: /over|above|more|greater|higher|least|>/.test(m[1]), value }];
  });
}

const near = (a: string, b: string) => new RegExp(`\\b(?:${a})\\b.{0,12}\\b(?:${b})\\b|\\b(?:${b})\\b.{0,12}\\b(?:${a})\\b`);
const FELL_LEAST = near("least|less|smallest|lowest|shallowest|mildest|best", FELL);
const FELL_MOST = near("most|more|biggest|largest|deepest|worst|hardest|highest|steepest", FELL);

function sortIn(t: string): Filter["sort"] | null {
  if (FELL_LEAST.test(t) || /held up/.test(t)) return { field: "fall", descending: false };
  if (FELL_MOST.test(t)) return { field: "fall", descending: true };
  if (/cheap|(low|least|lowest)[- ](cost|expense|fee|ter)/.test(t)) return { field: "ter", descending: false };
  if (/costl|expensive|high(est)? (cost|expense|fee)/.test(t)) return { field: "ter", descending: true };
  if (/(low|least|lowest|less)[- ](risk|volatil|swing)|least risky|calm|stead(y|iest)|\bstable|safest/.test(t)) return { field: "vol", descending: false };
  if (/riskiest|(most|high|highest) (risk|volatil)/.test(t)) return { field: "vol", descending: true };
  if (/sharpe|risk.adjusted/.test(t)) return { field: "sharpe", descending: true };
  if (/largest|biggest|most (money|assets)/.test(t)) return { field: "aum", descending: true };
  if (/smallest/.test(t)) return { field: "aum", descending: false };
  if (/worst|lowest return|\bbottom\b/.test(t)) return { field: "return", descending: false };
  if (/\bbest\b|\btop\b|highest|most return/.test(t)) return { field: "return", descending: true };
  return null;
}

function categoryIn(t: string): CategoryId | null {
  const words: [RegExp, CategoryId][] = [[/large (cap )?mid/, "large-mid-cap"], [/large cap/, "large-cap"], [/mid cap/, "mid-cap"], [/small cap/, "small-cap"], [/multi cap/, "multi-cap"], [/flexi( cap)?/, "flexi-cap"], [/focus(ed)?/, "focused"], [/contra/, "contra"], [/\belss\b/, "elss"], [/\bvalue (funds?|category|style)\b/, "value"]];
  return words.find(([r]) => r.test(t))?.[1] ?? null;
}

/** Every company asked about, when a question names more than one: "funds that own both TCS and Infosys". */
function severalCompanies(t: string, { funds, companies }: Pick<AskFile, "funds" | "companies">): number[] {
  const parts = t.split(/,|\band\b|\bboth\b|\bplus\b/).filter((p) => p.trim());
  if (parts.length < 2) return [];
  const named = parts.flatMap((p) => {
    const c = findCompanies(p, companies);
    return c.matches.length && c.words.length > Math.max(0, ...findFunds(p, funds).map((m) => m.words.length)) ? [c.matches[0]] : [];
  });
  return [...new Set(named)].slice(0, 4);
}

/** The word after a fund house that fits none of its funds: "HDFC Sunrise Fund". */
function strangeName(t: string, found: Found[]): string | null {
  if (!/\b(fund|scheme)\b/.test(t)) return null;
  const words = wordsOf(t);
  for (const m of found) {
    if (m.words.some((w) => GENERIC.has(w))) continue;
    const next = words[words.indexOf(m.words.at(-1)!) + 1];
    if (next && next.length >= 4 && /[a-z]/.test(next) && !STOP.has(next) && !GENERIC.has(next) && !measureIn(next) && !TAB_WORDS.some(([r]) => r.test(next))) return `${m.words.join(" ")} ${next}`;
  }
  return null;
}

/** `before` is the funds of the last question, for "what about its risk". */
export function understand(question: string, { funds, companies }: AskFile, before: string[] = []): Understood {
  const t = tidy(question);
  const found = findFunds(t, funds);
  const company = findCompanies(t, companies);
  const mentions = found.map(({ said, id, others }): Mention => ({ said, id, others }));
  const carried = !found.length && before.length > 0 && POINTS_BACK.test(t);
  let ids = carried ? before : mentions.map((m) => m.id);
  const known = yearsOf(funds);
  // With no fund named, "the covid crash" is a question about 2020. One fund has its own chart of bad markets.
  const when = whenIn(ids.length ? t : t.replace(/\b(covid|pandemic)( ?19)?\b/, "2020"), known);
  const year = when?.kind === "year" ? when.year : null;
  const usesYear = (x: Intent) =>
    x.kind === "list" ? [x.filter.sort, ...x.filter.conditions].some((c) => c.field === "return" || c.field === "fall")
    : x.kind === "fund" ? !["portfolio", "flows", "peers"].includes(x.tab)
    : !["explain", "company", "owners", "similar"].includes(x.kind);
  const done = (intent: Intent): Understood => ({ ...intent, mentions: "id" in intent || "ids" in intent ? mentions : [], carried, unused: year && year !== known.at(-1) && !usesYear(intent) ? year : null });

  if (ADVICE.test(t)) return done({ kind: "advice", ids: ids.slice(0, 4) });

  // What there are no figures for comes first, so that the nearest fund is never shown in its place.
  const theme = themeIn(t);
  const houseOf = () => (found.length ? funds.find((f) => f.id === ids[0])!.amcName : null);
  const missing = (about: Extract<Intent, { kind: "missing" }>["about"], what: string, id: string | null): Understood => ({ ...done({ kind: "missing", about, what, house: houseOf(), id }), mentions: [] });
  const inCompany = theme !== null && company.words.length > 1 && theme.said.split(" ").some((w) => company.words.includes(w));
  if (theme && !inCompany) {
    // "HDFC Flexi Cap in pharma" is about a fund that is covered; "HDFC Pharma Fund" is not one.
    const covered = found.find((m) => m.words.some((w) => GENERIC.has(w)));
    const sector = theme.sector && (Boolean(covered) || carried || (/exposure|sectors?\b|allocation|stocks|companies|\bown|\bhold|invested in/.test(t) && !found.length));
    return missing(sector ? "sector" : "fund", theme.name, sector ? (covered?.id ?? (carried ? ids[0] : null)) : null);
  }
  const fact = factIn(t);
  if (fact) return missing("fact", fact, ids[0] ?? null);
  if (when?.kind === "none") return missing("year", when.year, ids[0] ?? null);
  if (when?.kind === "span") return missing("span", when.said, ids[0] ?? null);

  if (OWNS.test(t) && /\bfunds?\b|\bwho\b|\bwhich\b/.test(t)) {
    const several = severalCompanies(t, { funds, companies });
    if (several.length > 1) return { ...done({ kind: "owners", companies: several, category: categoryIn(t) }), mentions: [] };
  }

  // A company wins over a fund when it explains more of the words: "HDFC Bank" is not an HDFC fund.
  const fundWords = Math.max(0, ...found.map((m) => m.words.length));
  const asked = OWNS.test(t);
  if (company.matches.length && company.words.length > fundWords && (asked || !measureIn(t))) {
    return { ...done({ kind: "company", company: company.matches[0], others: company.matches.slice(1, 5), id: carried ? ids[0] : null }), mentions: [] };
  }
  if (asked && ids.length === 1 && found.length) {
    // "Does Parag Parikh own ITC": the company is looked for in what is left, as Parag is also a company.
    const rest = findCompanies(found[0].words.reduce((x, w) => x.replace(new RegExp(`\\b${w}\\b`), " "), t), companies);
    if (rest.matches.length) return done({ kind: "company", company: rest.matches[0], others: rest.matches.slice(1, 5), id: ids[0] });
  }

  const strange = strangeName(t, found);
  if (strange) return missing("name", strange, null);

  const conditions = conditionsIn(t);
  const sort = sortIn(t);
  const category = categoryIn(t);
  const measure = measureIn(t);
  const plural = /\bfunds\b|\bschemes\b/.test(t);
  const similar = SIMILAR.test(t);
  // "HDFC Flexi Cap vs Nifty" is about one fund: its own charts already set it against its index.
  const compare = COMPARE.test(t) && !(ids.length === 1 && /\b(nifty|sensex|index|benchmark)\b/.test(t));

  if (ids.length > 1 && !(similar && !compare && found.length === 1)) return done({ kind: "compare", ids: ids.slice(0, 4), year });
  if (similar && ids.length) return done({ kind: "similar", id: ids[0] });

  // "HDFC funds" asks for a list, "HDFC Flexi Cap Fund" for one fund.
  const house = plural && (!compare || /\ball\b/.test(t)) && found.length === 1 && !carried ? funds.find((f) => f.id === ids[0])!.amcName : null;
  if (house) ids = [];
  if (compare && !ids.length) {
    const kinds = CATEGORIES.map((c) => c.id).filter((id) => t.split(SPLIT).some((p) => categoryIn(p) === id));
    if (kinds.length > 1) return done({ kind: "categories", categories: kinds });
  }
  if (!ids.length && (house || conditions.length || ((sort || (year && plural && !asked)) && (category || plural || /\bfund\b/.test(t))) || (category && !measure))) {
    const periods = [...new Set(funds.flatMap((f) => Object.keys(f.returns)))];
    const top = t.replace(/\b(one|two|three|five|six|seven|ten)\b/g, (w) => NUMBER_WORDS[w]).match(/\b(?:top|best|first|cheapest|largest) (\d{1,2})\b(?! ?-?(?:y|yrs?|years?|m|months?)\b)/);
    const fallback = conditions[0] ? { field: conditions[0].field, descending: conditions[0].over } : { field: new RegExp(`\\b(${FELL})\\b`).test(t) ? "fall" as const : "return" as const, descending: true };
    return { ...done({ kind: "list", filter: { category, house, period: year ?? periodIn(t, periods) ?? "3Y", conditions, sort: sort ?? fallback, top: top ? Number(top[1]) : null } }), mentions: [] };
  }

  if (compare && ids.length === 1) return done({ kind: "compare", ids: [...before.filter((b) => b !== ids[0]), ids[0]].slice(-4), year });
  const wantsChart = CHART.test(t) || /\bshow\b/.test(t);
  const chart = CHARTS.find((c) => c.words.test(t)) ?? null;
  if (measure && !(ids.length && wantsChart)) return done({ kind: "explain", method: measure, id: ids[0] ?? null });
  if (ids.length) {
    if (chart && wantsChart) return done({ kind: "fund", id: ids[0], tab: chart.tab, chart: chart.title, year });
    // The fund's own name is left out, so "Bank of India Value" is not read as a question about value.
    const rest = found.reduce((x, m) => m.words.reduce((y, w) => y.replace(w, " "), x), t);
    const tab = new RegExp(`\\b(${FELL})\\b`).test(rest) ? "risk" : (TAB_WORDS.find(([r]) => r.test(rest))?.[1] ?? "overview");
    if (year && (tab === "overview" || tab === "performance")) return done({ kind: "fund", id: ids[0], tab: "performance", chart: YEARLY_CHART, year });
    return done({ kind: "fund", id: ids[0], tab, chart: null, year });
  }
  if (company.matches.length) return { ...done({ kind: "company", company: company.matches[0], others: company.matches.slice(1, 5), id: null }), mentions: [] };
  if (chart || compare || similar || CHART.test(t) || (EXPLAIN.test(t) && TAB_WORDS.some(([r]) => r.test(t)))) return done({ kind: "which" });
  return done({ kind: "unknown" });
}

/** Funds that pass a filter, in its order. Funds without the figure being sorted by are left out. */
export function applyFilter(funds: AskFund[], filter: Filter): AskFund[] {
  const read = (f: AskFund, field: Field) => figure(f, field, filter.period);
  const passes = (f: AskFund) =>
    (!filter.category || f.category === filter.category) && (!filter.house || f.amcName === filter.house) && read(f, filter.sort.field) !== null &&
    filter.conditions.every((c) => { const v = read(f, c.field); return v !== null && (c.over ? v > c.value : v < c.value); });
  const sign = filter.sort.descending ? -1 : 1;
  return funds.filter(passes).sort((a, b) => sign * (read(a, filter.sort.field)! - read(b, filter.sort.field)!));
}
