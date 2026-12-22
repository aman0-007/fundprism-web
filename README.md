# FundPrism web

**Live site:** https://aman0-007.github.io/fundprism-web/

Interactive mutual fund analysis for Indian fund categories. Free, no login and no backend needed.
**All funds, companies and prices are invented sample data.** Nothing here is investment advice.

| Page | What it does |
|---|---|
| Explore | Ranks 48 sample funds in quartiles over nine periods, with return against risk |
| Fund detail | Seven tabs: overview, performance, risk, peers, portfolio, attribution, flows and cost |
| Fund Lab | Nine calculations with your own inputs, the working shown, and a shareable link |
| Compare | Up to four funds: growth, correlation, holdings overlap and capture ratios |
| Industry | Fund house market share, category sizes and flows |
| Methods | 39 measures explained, each with its formula |

Built with Next.js, TypeScript, Tailwind CSS and Apache ECharts. The backend lives in
[aman0-007/fundprism](https://github.com/aman0-007/fundprism); this site does not use it yet.

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run build` | Writes the finished static site to `out/` |
| `npm run preview` | Serves `out/` locally |
| `npm test` | Checks the formulas |
| `npm run typecheck` | Checks the types |
| `npm run data` | Recreates the sample data (same result every time) |

## Publish it

**GitHub Pages:** `.github/workflows/pages.yml` tests, builds and publishes the site on every push to `main`.
Turn it on once under Settings > Pages > Source > GitHub Actions.

**Any other static host:** run `npm run build` and upload the `out/` folder.

If the site lives in a sub-folder, set `NEXT_PUBLIC_BASE_PATH` when building, for example
`NEXT_PUBLIC_BASE_PATH=/fundprism-web npm run build`. The workflow does this for you.

## Where things are

```
scripts/generate-data.ts     Creates the sample market, funds and holdings
public/data/                 The generated JSON
src/app/                     One folder per page
src/components/charts/       Reusable charts. EChart.tsx is the only file that touches ECharts
src/components/sections/     Page sections: landing, explore, fund, lab, compare, industry, methods
src/components/ui/           Buttons and selectors
src/lib/calculations/        Every formula, with tests. No React in here
src/lib/data/                Loads the JSON. client.ts runs in the browser, the rest at build time
src/config/                  Funds, colours, page list, method texts
```

## Common changes

- **Add a chart:** wrap `LineChart` (or a new chart built on `EChart`) in `ChartCard`.
- **Add a fund tab:** add it to `FUND_TABS`, write its data in `src/lib/data/tabs/`, its screen in
  `src/components/sections/fund/tabs/`, and a case in `src/app/funds/[fund]/[tab]/page.tsx`.
- **Add a page:** create it in `src/app/`, then add it to `PAGES` in `src/config/navigation.ts`.
- **Add a Fund Lab calculation:** describe it in `sections/lab/calculations.ts` and add its result to `results.tsx`.
- **Explain a measure:** add it to `src/config/methods.ts`, then pass its id as `method` to a `ChartCard`.
- **Change colours:** `src/app/globals.css` holds every colour, once for the light theme and once for the dark one. `src/config/theme.ts` gives them names for the charts.
- **Change the prism on the home page:** `<Hero art="glass" />` in `src/app/page.tsx`. The choices are `charts`, `glass`, `layers`, `facets` and `line`.

## How the sample data works

Prices of 90 companies and 25 bonds are invented. Each fund's NAV is then calculated
from its monthly holdings minus costs, and its assets from NAV growth plus flows.
So the charts always agree with each other. The market includes a crash in early 2020
and a slump in 2022, shaped like the real ones but not copied from them.

## Using real data later

Replace the files in `public/data/` with the same shapes (see `src/types/index.ts`), then rebuild.
Before publishing real funds, change the "Sample data" labels, the footer and the Methods page,
and check the licence terms of your data source.
