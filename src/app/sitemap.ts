import type { MetadataRoute } from "next";
import { FUND_TABS, PAGES, categoryHref, fundHref } from "@/config/navigation";
import { absolute } from "@/config/site";
import { CATEGORIES } from "@/config/universe";
import { getFunds, getMarket } from "@/lib/data/load";

export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = getMarket().asOf;
  const paths = [
    "/",
    ...PAGES.map((p) => p.href),
    ...CATEGORIES.map((c) => categoryHref(c.id)),
    ...getFunds().flatMap((f) => FUND_TABS.map((t) => fundHref(f.id, t.id))),
  ];
  return [...new Set(paths)].map((path) => ({ url: absolute(path), lastModified }));
}
