import type { Metadata } from "next";

/** The main address. Copies hosted elsewhere, such as GitHub Pages, point search engines here. */
export const SITE_URL = "https://fundprism.sai9.tech";

/** Where the code is public and where problems are reported. */
export const REPO_URL = "https://github.com/aman0-007/fundprism-web";
export const API_REPO_URL = "https://github.com/aman0-007/fundprism";

export const absolute = (path: string) => new URL(path, SITE_URL).href;

const IMAGE = { url: absolute("/share.png"), width: 1200, height: 630, alt: "FundPrism: see what a fund’s return is made of" };

/** Title, description, main address and link preview of one page. */
export function pageMeta({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  const url = absolute(path);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: "FundPrism", locale: "en_IN", title, description, url, images: [IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [IMAGE.url] },
  };
}

/** Where a page sits in the site, for search results. */
export const breadcrumbs = (trail: [name: string, path: string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(path) })),
});
