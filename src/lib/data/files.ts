import "server-only";
import type { CategoryId } from "@/types";
import { compareFund } from "./compare";
import { getFund, getIndustry, getMarket } from "./load";
import { overviewData } from "./overview";
import { pack } from "./pack";
import { driversData } from "./tabs/drivers";
import { flowsData } from "./tabs/flows";
import { peersData } from "./tabs/peers";
import { performanceData } from "./tabs/performance";
import { portfolioData } from "./tabs/portfolio";
import { riskData } from "./tabs/risk";
import { categoryView } from "./views";

/** What each fund file holds. The first seven are the tabs of a fund page. */
export const FUND_FILES: Record<string, (id: string) => unknown> = {
  overview: overviewData,
  performance: performanceData,
  risk: riskData,
  peers: peersData,
  portfolio: portfolioData,
  drivers: driversData,
  flows: flowsData,
  nav: (id) => ({ startIndex: getFund(id).startIndex, nav: getFund(id).nav }),
  compare: compareFund,
};

export const marketFile = () => ({ dates: getMarket().dates, benchmarks: getMarket().benchmarks });
export const categoryFile = (id: string) => categoryView(id as CategoryId);
/** Fund houses in one scope; the "categories" file holds the categories themselves. */
export const industryFile = (scope: string) => (scope === "categories" ? getIndustry().categories : getIndustry().houses[scope]);

export const jsonFile = (value: unknown) => Response.json(pack(value));
/** Removes the ending from a file name in the address. */
export const stem = (file: string) => file.replace(/\.json$/, "");
