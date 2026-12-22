export interface Page {
  href: string;
  name: string;
  summary: string;
}

/** The header, footer and landing page all use this list. */
export const PAGES: Page[] = [
  { href: "/explore/", name: "Explore", summary: "Rank every fund against its own category, from one month to ten years." },
  { href: "/funds/satpura-flexi-cap/", name: "Fund detail", summary: "One fund in depth: performance, risk, peers, holdings, attribution, flows and cost." },
  { href: "/lab/", name: "Fund Lab", summary: "Pick a fund, change the inputs and run the calculation yourself." },
  { href: "/compare/", name: "Compare", summary: "Up to four funds side by side, with correlation and shared holdings." },
  { href: "/industry/", name: "Industry", summary: "Fund house market share, category sizes and where money is moving." },
  { href: "/methods/", name: "Methods", summary: "The formula and a plain explanation for every measure." },
];

export const FUND_TABS = [
  { id: "overview", name: "Overview" },
  { id: "performance", name: "Performance" },
  { id: "risk", name: "Risk" },
  { id: "peers", name: "Peers" },
  { id: "portfolio", name: "Portfolio" },
  { id: "attribution", name: "Attribution" },
  { id: "flows", name: "Flows and cost" },
] as const;

export type FundTab = (typeof FUND_TABS)[number]["id"];
export const fundHref = (fund: string, tab: string) => (tab === "overview" ? `/funds/${fund}/` : `/funds/${fund}/${tab}/`);
