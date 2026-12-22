import type { MetadataRoute } from "next";
import { absolute } from "@/config/site";

export const dynamic = "force-static";
/** /data/ stays open: search engines need those files to draw the charts. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: absolute("/sitemap.xml") };
}
