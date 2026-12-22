"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { Loading } from "@/components/ui/Loading";
import { FUND_TABS, type FundTab } from "@/config/navigation";
import { FILES, useFiles } from "@/lib/data/client";
import type { CategoryView } from "@/lib/data/views";
import type { CategoryId } from "@/types";

/** Every tab gets its own file and the one its whole category shares. */
export interface TabProps<T> {
  data: T;
  category: CategoryView;
}

type View = ComponentType<TabProps<unknown>>;
/** Each tab's code is only loaded when the tab is opened. */
const tab = <T,>(load: () => Promise<ComponentType<TabProps<T>>>) => dynamic(load) as View;

const VIEWS: Record<FundTab, View> = {
  overview: tab(() => import("./Overview").then((m) => m.Overview)),
  performance: tab(() => import("./tabs/PerformanceTab").then((m) => m.PerformanceTab)),
  risk: tab(() => import("./tabs/RiskTab").then((m) => m.RiskTab)),
  peers: tab(() => import("./tabs/PeersTab").then((m) => m.PeersTab)),
  portfolio: tab(() => import("./tabs/PortfolioTab").then((m) => m.PortfolioTab)),
  drivers: tab(() => import("./tabs/DriversTab").then((m) => m.DriversTab)),
  flows: tab(() => import("./tabs/FlowsTab").then((m) => m.FlowsTab)),
};

export function FundView({ fund, category, tab: open }: { fund: string; category: CategoryId; tab: FundTab }) {
  const files = useFiles<unknown>([FILES.fund(fund, open), FILES.category(category)]);
  if (files.status !== "ready") return <Loading files={files} what={`the ${FUND_TABS.find((t) => t.id === open)!.name.toLowerCase()} charts`} />;
  const View = VIEWS[open];
  return <View data={files.data[0]} category={files.data[1] as CategoryView} />;
}
