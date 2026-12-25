import { EXAMPLE_FUND } from "./universe";

export interface Page {
  href: string;
  name: string;
  summary: string;
}

/** `search` completes the page title after the fund’s name. */
export const FUND_TABS = [
  { id: "overview", name: "Overview", search: "returns, rank, risk and cost", about: "the main figures on one page." },
  { id: "performance", name: "Performance", search: "returns by year and month", about: "growth, returns by period, year and month, and SIP results." },
  { id: "risk", name: "Risk", search: "risk: volatility, beta and falls", about: "falls and recoveries, volatility, beta, bad markets and likely losses." },
  { id: "peers", name: "Peers", search: "rank in its category", about: "rank and quartile in its category over time." },
  { id: "portfolio", name: "Portfolio", search: "portfolio and top holdings", about: "largest holdings, company sizes and how it differs from its index." },
  { id: "drivers", name: "Return drivers", search: "alpha and return drivers", about: "how much came from the market, from its style and from the rest." },
  { id: "flows", name: "Flows and cost", search: "AUM, flows and expense ratio", about: "assets, money coming in and going out, and yearly cost." },
] as const;

export type FundTab = (typeof FUND_TABS)[number]["id"];
export const fundHref = (fund: string, tab: string) => (tab === "overview" ? `/funds/${fund}/` : `/funds/${fund}/${tab}/`);

export const categoryHref = (category: string) => `/category/${category}/`;

/** Pages about the site itself. The footer and the sitemap use this list. */
export const SITE_PAGES = [
  { href: "/about/", name: "About" },
  { href: "/contact/", name: "Contact" },
  { href: "/privacy/", name: "Privacy" },
];

/** The header, footer and landing page all use this list. */
export const PAGES: Page[] = [
  { href: "/explore/", name: "Explore", summary: "Rank every fund against its own category, from one month to ten years." },
  { href: fundHref(EXAMPLE_FUND.id, "overview"), name: "Fund detail", summary: "One fund in depth: performance, risk, peers, holdings, return drivers, flows and cost." },
  { href: "/lab/", name: "Fund Lab", summary: "Pick a fund, change the inputs and run the calculation yourself." },
  { href: "/compare/", name: "Compare", summary: "Up to four funds side by side, with correlation and shared holdings." },
  { href: "/industry/", name: "Industry", summary: "Fund house market share, category sizes and where money is moving." },
  { href: "/methods/", name: "Methods", summary: "The formula and a plain explanation for every measure." },
  { href: "/ask/", name: "Ask Prism", summary: "Type a question and get charts: compare funds, find similar ones or see who owns a company." },
];

/** A question on the Ask Prism page. `about` is the funds that "it" points to. */
export const askHref = (question: string, about: string[] = []) => `/ask/?q=${encodeURIComponent(question)}${about.length ? `&of=${about.join(",")}` : ""}`;
