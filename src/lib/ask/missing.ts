/**
 * Things people ask for that FundPrism has no figures on. Naming them keeps Ask Prism
 * from answering with the nearest fund it does have.
 */

/** Sectors and themes, as [pattern, name in a sentence]. */
const THEMES: [RegExp, string][] = [
  [/\bpsus?\b|public sector/, "PSU"], [/\bdefen[cs]e\b/, "defence"], [/\bpharma(ceuticals?)?\b|health ?care/, "pharma and healthcare"], [/\binfra(structure)?\b/, "infrastructure"],
  [/\btechnology\b|\btech\b|\bdigital\b|\bsoftware\b|\bit (sector|stocks?|companies|industry|index)\b|\bteck\b/, "technology"], [/\bconsumption\b|\bfmcg\b/, "consumption"],
  [/\bbanking\b|financial services|\bbfsi\b|\bbank(ing)? (sector|stocks)\b/, "banking and financial services"], [/\benergy\b|oil (and|&) gas/, "energy"], [/\bmanufacturing\b|make in india/, "manufacturing"], [/\bmnc\b/, "MNC"],
  [/\bauto(mobiles?|motive)?\b|\btransport(ation)?\b|\blogistics\b/, "auto and transport"], [/\brealty\b|real estate|\bhousing\b/, "real estate"], [/\bmetals?\b/, "metal"], [/\bcommodit(y|ies)\b/, "commodity"],
  [/\binnovation\b/, "innovation"], [/\besg\b/, "ESG"], [/business cycle/, "business cycle"], [/special (situations|opportunities)/, "special situations"], [/dividend yield/, "dividend yield"], [/\bethical\b|\bshariah?\b/, "ethical"],
  [/\bmomentum (index|fund)/, "momentum"], [/\bthematic\b|\bsectoral\b/, "sector and theme"],
];
const OTHER_KINDS: [RegExp, string][] = [
  [/\bindex funds?\b|\betfs?\b/, "index"], [/\b(gold|silver)\b/, "gold and silver"], [/\bliquid\b|\bovernight\b|money market|\b(ultra )?short (duration|term) (debt|bond|fund)|\bdebt\b|\bgilts?\b|\bbonds?\b/, "debt"],
  [/\bhybrid\b|\bbalanced\b|\barbitrage\b|multi ?asset|equity savings/, "hybrid"], [/\binternational\b|\bglobal\b|\boverseas\b|\bnasdaq\b|s&p 500|\bus equity\b/, "international"], [/\bfof\b|funds? of funds?/, "fund of funds"],
  [/\bretirement\b|\bchild(ren)?s?\b/, "retirement and children’s"],
];
/** An index is often named as a yardstick, so on its own it means an index fund only when nothing is being set against it. */
const INDEX_NAME = /\b(nifty|sensex)\b/;
const YARDSTICK = /beat|against|ahead|behind|trail|than|\bvs\b|versus|perform(ed|s|ing)? (better|worse)|track|compar|its index/;

/** What is asked for, and the words that gave it away. */
export function themeIn(t: string): { name: string; said: string; sector: boolean } | null {
  for (const [list, sector] of [[OTHER_KINDS, false], [THEMES, true]] as const) {
    for (const [pattern, name] of list) {
      const m = t.match(pattern);
      if (m) return { name, said: m[0], sector };
    }
  }
  if (INDEX_NAME.test(t) && !YARDSTICK.test(t)) return { name: "index", said: t.match(INDEX_NAME)![0], sector: false };
  return null;
}

/** Facts about a fund that the data does not hold. */
const FACTS: [RegExp, string][] = [
  [/exit load/, "exit load"], [/who (manages|runs|is managing)|fund managers?\b|manager name|managed by/, "fund manager"], [/min(imum)? (sip|investment|amount|lump ?sum)/, "minimum investment"],
  [/\bidcw\b|\bdividends?\b/, "dividend plan"], [/lock[- ]?in/, "lock-in period"], [/\bisin\b/, "ISIN"], [/turnover/, "portfolio turnover"],
];
export const factIn = (t: string) => FACTS.find(([r]) => r.test(t))?.[1] ?? null;
