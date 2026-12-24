/** Tidies the names that fund houses file with AMFI. */

const ACRONYMS = new Set("SBI HDFC UTI LIC MF ICICI DSP HSBC ITI JM ELSS BNP PGIM NJ IDFC PSU ONE BSE NSE ITC NTPC ONGC BPCL NMDC DLF LTD LLP REIT TVS SRF MRF IT US USA CMS UPL ABB NHPC SJVN".split(" "));
const SMALL = new Set(["of", "and", "the", "for", "in"]);

/** Turns SHOUTED names into normal ones and leaves the rest alone. */
function calm(name: string): string {
  const letters = name.replace(/[^A-Za-z]/g, "");
  if (letters.length < 6 || letters.replace(/[^A-Z]/g, "").length / letters.length < 0.7) return name;
  return name.split(" ").map((w, i) => {
    if (ACRONYMS.has(w.replace(/[^A-Z]/g, ""))) return w;
    const low = w.toLowerCase();
    return i && SMALL.has(low) ? low : low.replace(/[a-z]/, (c) => c.toUpperCase());
  }).join(" ");
}

/** "SBI CONTRA FUND - Direct Plan - Growth" becomes "SBI Contra Fund". */
export function fundName(scheme: string): string {
  return calm(
    scheme
      .replace(/\s*\([^)]*(erstwhile|formerly|earlier|previously|known as)[^)]*\)?/gi, "")
      .replace(/[\s\-–(]*\bdirect\b.*$/i, "")
      .replace(/\s*[-–]\s*growth\b.*$/i, "")
      .replace(/\b(fund|scheme|saver)\s+growth\b.*$/i, "$1")
      // "UTI - Flexi Cap Fund." and "Axis ELSS- Tax Saver Fund" lose their stray marks.
      .replace(/\s*-\s+|\s+-\s*/g, " ")
      .replace(/\s+/g, " ")
      .replace(/[\s\-–.]+$/, "")
      .replace(/\b(fund|saver)\b/gi, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
      .replace(/\bFund Fund$/, "Fund")
      .replace(/^(bandhan|quant)\b/i, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
      .trim(),
  )
    // Names that are only partly in capitals, such as "Bandhan LARGE CAP Fund".
    .replace(/\b(LARGE|MID|SMALL|MULTI|FLEXI|CAP|MIDCAP)\b/g, (w) => w[0] + w.slice(1).toLowerCase())
    .replace(/^trustmf\b/i, "TrustMF");
}

/** "HDFC Bank Limited" becomes "HDFC Bank". */
export function companyName(security: string): string {
  return calm(security.replace(/\s+/g, " ").replace(/[*#^\s]+$/, "").replace(/,?\s+(limited|ltd\.?)$/i, "").trim());
}

/** Web address of a fund: lower case, words joined by dashes, without the final "fund". */
export function slug(name: string): string {
  return name.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").replace(/-fund$/, "");
}

/** Words that every fund of a category shares, so a list of that category does not need them. */
const SHARED = /\b(large (&|and) mid ?cap|large ?cap|mid ?cap|small ?cap|multi[ -]?cap|flexi ?cap|focused( equity)?|value|contra|elss|tax saver)\b/gi;

/** A fund's name inside a list of its own category: "HDFC Flexi Cap Fund" becomes "HDFC". */
export function nameInCategory(name: string): string {
  const short = name.replace(/ Fund$/i, "").replace(SHARED, "").replace(/\s+/g, " ").trim();
  return short || name;
}
