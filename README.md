<div align="center">

<img src=".github/assets/logo.svg" alt="FundPrism logo" width="150" />

# FundPrism

**See what a fund’s return is made of**

Free analysis of about 300 Indian equity mutual funds, on real data, with no login.

[![Publish](https://github.com/aman0-007/fundprism-web/actions/workflows/pages.yml/badge.svg)](https://github.com/aman0-007/fundprism-web/actions/workflows/pages.yml)
[![Next.js](https://img.shields.io/badge/Next.js-16-1c2538?logo=nextdotjs)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0ea5e9?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Data: AMFI](https://img.shields.io/badge/data-AMFI-2a9a7a)](https://fundprism.sai9.tech/methods/#data)
[![License: all rights reserved](https://img.shields.io/badge/license-all_rights_reserved-5b667a)](LICENSE)

[**View the live site**](https://fundprism.sai9.tech) or the [copy on GitHub Pages](https://aman0-007.github.io/fundprism-web/)

</div>

![FundPrism on a laptop and a phone](.github/assets/social-preview.jpg)

- **Like with like:** a fund is ranked only against funds in its own category, over the same dates.
- **Every number shows its working:** select a figure to see the dates, the peers and the sum behind it.
- **Plain words:** each chart opens with a sentence saying what it shows, and Prism explains what stands out.
- **Light and dark, phone and desktop.**

FundPrism explains what happened. It is not investment advice and does not recommend funds.

## See it in use

| Read any chart | Check any number |
|---|---|
| ![Moving along a chart, changing its period and opening the Prism review](.github/assets/charts.gif) | ![Selecting a figure to see how it was worked out](.github/assets/working.gif) |
| Move along a line to see the figures on that day, change the period, or ask Prism what stands out. | Select a figure to see the sum behind it. |

**One fund on one page.** It opens with what stands out, in plain sentences.

![Overview of one fund](.github/assets/fund.png)

## What is in it

| Page | What it does |
|---|---|
| Explore | Ranks about 300 direct plans in ten categories in quartiles over nine periods, with return against risk |
| Category | One page for each of the ten categories, listing all its funds with returns, cost and size |
| Fund detail | Seven tabs: overview, performance, risk, peers, portfolio, return drivers, flows and cost |
| Fund Lab | Nine calculations with your own inputs, the working shown, and a shareable link |
| Compare | Up to four funds: growth, correlation, holdings overlap and capture ratios |
| Industry | Fund house market share, category sizes and flows |
| Methods | Every measure explained, each with its formula |
| Ask Prism | Type a question and get the charts that answer it. It runs in the browser, on fixed rules |
| About, Contact, Privacy | How the site works, a message form that opens GitHub, and what is saved in your browser |

Star a fund anywhere to keep it on a shortlist, which is saved only in your browser.

Built with Next.js, TypeScript, Tailwind CSS and Apache ECharts. The backend lives in
[aman0-007/fundprism](https://github.com/aman0-007/fundprism).

## Where the data comes from

The site is fully static. `npm run data` downloads everything from the backend's API into `data/` (not
in git), and the build turns that into pages and small JSON files. A visitor's browser never calls the API.

- The workflow does this on every push and once a day, so the figures stay current.
- If the API is down, the run stops and the last good version stays online.
- Prices, assets and expense ratios are published by AMFI. Holdings come from the funds’ monthly lists.
- `src/config/universe.ts` lists the categories and the index each is measured against.
- Fields the API does not have for a fund are left out of its pages, and appear by themselves once the API returns them.

## Run it

Needs Node.js 22, and Chrome for `npm run test:site`.

```bash
npm install
npm run data       # about 1,900 requests
npm run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run build` | Writes the finished static site to `out/` |
| `npm run preview` | Serves `out/` locally |
| `npm test` | Checks the formulas |
| `npm run test:site` | Opens the built site in Chrome, phone and desktop size, and checks every page type and feature. Run `npm run build` first |
| `npm run typecheck` | Checks the types |
| `npm run data` | Downloads the data. Set `FUNDPRISM_API` to use another server |

## Publish it

**GitHub Pages:** `.github/workflows/pages.yml` tests, builds and publishes the site on every push to `main` and once a day. If a test fails, the last good version stays online.
If the machine GitHub gives it cannot reach the API, it starts again on another one, up to five times. The last good version stays online meanwhile.
Turn it on once under Settings > Pages > Source > GitHub Actions.

**Any other static host:** run `npm run data` and `npm run build`, then upload the `out/` folder.

If the site lives in a sub-folder, set `NEXT_PUBLIC_BASE_PATH` when building, for example
`NEXT_PUBLIC_BASE_PATH=/fundprism-web npm run build`. The workflow does this for you.

## Search engines

- `src/config/site.ts` holds the main address, https://fundprism.sai9.tech. Every copy of the site names it as the original.
- `/sitemap.xml` and `/robots.txt` are written on each build.
- `src/lib/data/summary.ts` writes the short text and table on every fund tab. They are part of the HTML, so they can be read without the charts.
- `public/share.png` is the picture shown when a link is shared. Files that prove ownership of the site also go in `public/`.

## Where things are

```
.github/                     The publish workflow, issue form and README pictures
scripts/fetch-data.ts        Downloads the data and prints a check of it
data/                        The downloaded JSON, not in git
src/app/                     One folder per page. app/data/ writes the JSON files the browser loads
src/components/charts/       Reusable charts. EChart.tsx is the only file that touches ECharts
src/components/sections/     Page sections: landing, explore, fund, lab, compare, industry, methods, ask, about, contact, privacy
src/components/search/       The fund search: one window used by the header, fund pages, Fund Lab and Compare
src/components/evidence/     The panel that shows how a figure was worked out
src/components/shortlist/    The star button and the shortlist
src/components/ui/           Buttons and small controls
src/lib/calculations/        Every formula, with tests. No React in here
src/lib/ask/                 Reads a question for Ask Prism, with tests
src/lib/data/                Shapes the data. client.ts runs in the browser, the rest at build time
src/config/                  Funds, colours, page list, method texts
tests/                       Browser checks of the built site
```

## Common changes

- **Add a chart:** wrap `LineChart` (or a new chart built on `EChart`) in `ChartCard`.
- **Add a fund tab:** add it to `FUND_TABS`, write its data in `src/lib/data/tabs/`, its screen in
  `src/components/sections/fund/tabs/`, and list both in `src/lib/data/files.ts` and
  `src/components/sections/fund/FundView.tsx`.
- **Add a fund category:** add a line to `CATEGORIES` in `src/config/universe.ts` and its id to `CategoryId`.
- **Add a page:** create it in `src/app/`, then add it to `PAGES` in `src/config/navigation.ts`.
- **Add a Fund Lab calculation:** describe it in `sections/lab/calculations.ts` and add its result to `results.tsx`.
- **Explain a measure:** add it to `src/config/methods.ts`, then pass its id as `method` to a `ChartCard`.
- **Change colours:** `src/app/globals.css` holds every colour, once for the light theme and once for the dark one. `src/config/theme.ts` gives them names for the charts.
- **Change the prism on the home page:** `src/components/sections/landing/PrismArt.tsx`. Its opening movement is in `prism.module.css` beside it.

## Problems and wrong figures

Please [open an issue](https://github.com/aman0-007/fundprism-web/issues/new/choose) with the page and the figure.

## Licence

© 2026 aman0-007. All rights reserved. You can read the code here, but not reuse it without permission. See [LICENSE](LICENSE).
