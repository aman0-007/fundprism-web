"use client";

import { useState } from "react";
import { ChartCard } from "@/components/charts/ChartCard";
import { RiskReturnChart } from "@/components/charts/RiskReturnChart";
import { Loading } from "@/components/ui/Loading";
import { Segmented } from "@/components/ui/Segmented";
import { QUARTILE } from "@/config/theme";
import { CATEGORIES } from "@/config/universe";
import { FILES, useFiles } from "@/lib/data/client";
import type { CategoryView } from "@/lib/data/views";
import { crore, given, num, pct } from "@/lib/format";
import type { CategoryId, FundMeta } from "@/types";
import { FundList } from "./FundList";
import { QuartileBoard } from "./QuartileBoard";

export function ExploreView({ funds }: { funds: FundMeta[] }) {
  const [category, setCategory] = useState<CategoryId>("flexi-cap");
  const files = useFiles<CategoryView>([FILES.category(category)]);

  return (
    <>
      <div className="mt-8">
        <Segmented label="Category" options={CATEGORIES} value={category} onChange={setCategory} />
      </div>
      {/* The key resets sorting when the category changes. */}
      {files.status === "ready" ? <Rankings key={category} view={files.data[0]} /> : <div className="mt-8"><Loading files={files} what="the rankings" shape={{ cards: ["wide", "wide"] }} /></div>}
      <FundList funds={funds} />
    </>
  );
}

function Rankings({ view }: { view: CategoryView }) {
  const missing = view.rows.length - view.risk.length;
  return (
    <>
      <QuartileBoard view={view} />

      <div className="mt-8">
        <ChartCard
          title="Return against risk, last three years"
          reading="Top left is best: more return for less movement. Larger dots are larger funds. Select a dot to open the fund."
          note={missing ? `${missing} ${missing === 1 ? "fund is left out because it is" : "funds are left out because they are"} under three years old.` : undefined}
          table={{
            head: ["Fund", "3Y return a year", "Volatility", "Sharpe ratio", "Assets", "Quartile"],
            rows: [...view.risk].sort((a, b) => b.ret - a.ret).map((p) => [p.name, pct(p.ret), pct(p.vol), num(p.sharpe), given(p.aum, crore), `Q${p.quartile}`]),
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

    </>
  );
}
