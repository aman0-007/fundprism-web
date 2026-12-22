import type { NextConfig } from "next";

// "export" writes a fully static site to /out, so any static host can serve it.
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default config;
