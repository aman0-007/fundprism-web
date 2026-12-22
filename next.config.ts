import type { NextConfig } from "next";

// "export" writes a fully static site to /out, so any static host can serve it.
const config: NextConfig = {
  output: "export",
  // Set when the site lives in a sub-folder, as on GitHub Pages: "/fundprism-web".
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
};

export default config;
