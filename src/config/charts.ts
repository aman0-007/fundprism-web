import type { FundTab } from "./navigation";

export interface ChartEntry {
  /** The chart's title, or for a title that changes, the anchor it is given. */
  title: string;
  tab: FundTab;
  /** What people may call it. */
  words: RegExp;
}

/** Charts that Ask Prism can open by name. The first match wins, so the narrower names come first. */
export const CHARTS: ChartEntry[] = [
  { title: "Rolling returns", tab: "overview", words: /rolling/ },
  { title: "How long the five worst falls lasted", tab: "risk", words: /recover|how long|worst falls|deepest falls/ },
  { title: "Falls from the highest point", tab: "risk", words: /draw ?down|\bfalls?\b|fallen|highest point/ },
  { title: "Behaviour in bad markets", tab: "risk", words: /stress|crash|bad market|covid|crisis/ },
  { title: "Is the risk changing?", tab: "risk", words: /risk (is |been )?chang|rolling (risk|volatility|beta|alpha|sharpe)|over time/ },
  { title: "Spread of monthly returns", tab: "risk", words: /histogram|spread of|distribution|skew/ },
  { title: "Size of a bad loss", tab: "risk", words: /\bc?var\b|value at risk|bad loss/ },
  { title: "Share of market rises and falls", tab: "risk", words: /captur|rises and falls/ },
  { title: "Growth of ₹10,000 against the index", tab: "performance", words: /growth|10,?000|against (the|its) index/ },
  { title: "Above or below its own median", tab: "performance", words: /\bmedian\b/ },
  { title: "Return in each calendar year", tab: "performance", words: /calendar|yearly return|year by year|each year/ },
  { title: "A ₹10,000 monthly SIP", tab: "performance", words: /\bsips?\b|xirr/ },
  { title: "Return in every month, %", tab: "performance", words: /month(ly)? (by month|returns?)|every month|heat ?map/ },
  { title: "NAV against its own averages", tab: "performance", words: /moving average|50.day|200.day/ },
  { title: "Returns up to today", tab: "performance", words: /trailing|returns? (up )?to (date|today)/ },
  { title: "Quartile in each calendar year", tab: "peers", words: /quartile/ },
  { title: "Place in the category over time", tab: "peers", words: /rank|place in/ },
  { title: "Sectors against the index", tab: "portfolio", words: /sector/ },
  { title: "Biggest bets against the index", tab: "portfolio", words: /\bbets?\b|overweight|underweight/ },
  { title: "Size of the companies held", tab: "portfolio", words: /company size|size of (the )?compan|market cap/ },
  { title: "Fifteen largest holdings", tab: "portfolio", words: /holdings?|top stocks|largest stocks/ },
  { title: "Which kinds of company it leans towards", tab: "drivers", words: /style|factor|leans?/ },
  { title: "Why it beat or trailed its index", tab: "drivers", words: /attribution|waterfall|beat|trail(ed|s)?\b|drivers?/ },
  { title: "Money coming in and going out", tab: "flows", words: /flows?|inflow|outflow/ },
  { title: "Yearly cost (expense ratio)", tab: "flows", words: /expense|cost|fees?\b|\bter\b/ },
  { title: "Assets managed", tab: "flows", words: /\baum\b|assets/ },
];

/** The id of a chart's card on the page. */
export const chartAnchor = (title: string) => `chart-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
