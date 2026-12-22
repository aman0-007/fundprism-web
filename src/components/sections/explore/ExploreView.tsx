"use client";

import { useState } from "react";
import { ChartCard } from "@/components/charts/ChartCard";
import { RiskReturnChart } from "@/components/charts/RiskReturnChart";
import { Segmented } from "@/components/ui/Segmented";
import { QUARTILE } from "@/config/theme";
import { CATEGORIES } from "@/config/universe";
import type { CategoryView } from "@/lib/data/views";
import { crore, num, pct } from "@/lib/format";
import type { CategoryId } from "@/types";
import { FundList } from "./FundList";
import { QuartileBoard } from "./QuartileBoard";

export function ExploreView({ views }: { views: CategoryView[] }) {
  const [category, setCategory] = useState<CategoryId>("flexi-cap");
  const view = views.find((v) => v.id === category)!;
  const missing = view.rows.length - view.risk.length;

  return (
    <>
      <div className="mt-8">
        <Segmented label="Category" options={CATEGORIES} value={category} onChange={setCategory} />
      </div>
      {/* The key resets sorting and any open cell when the category changes. */}
      <QuartileBoard key={category} view={view} />

      <div className="mt-8">
        <ChartCard
          title="Return against risk, last three years"
          reading="Top left is best: more return for less movement. Larger dots are larger funds. Select a dot to open the fund."
          note={missing ? `${missing} fund is left out because it is under three years old.` : undefined}
          table={{
            head: ["Fund", "3Y return a year", "Volatility", "Sharpe ratio", "Assets", "Quartile"],
            rows: [...view.risk].sort((a, b) => b.ret - a.ret).map((p) => [p.name, pct(p.ret), pct(p.vol), num(p.sharpe), crore(p.aum), `Q${p.quartile}`]),
          }}
        >
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {Object.values(QUARTILE).map((q) => (
              <li key={q.label} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-3 rounded-full" style={{ background: q.fill }} />
                {q.label}, {q.name.toLowerCase()} by 3Y return
              </li>
            ))}
          </ul>
          <RiskReturnChart points={view.risk} height={440} />
        </ChartCard>
      </div>

      <FundList funds={views.flatMap((v) => v.rows.map((r) => r.fund))} />
    </>
  );
}
