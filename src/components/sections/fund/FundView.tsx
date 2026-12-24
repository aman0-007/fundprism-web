"use client";

import dynamic from "next/dynamic";
import { useEffect, type ComponentType } from "react";
import { Loading, Skeleton, type Shape } from "@/components/ui/Loading";
import { FUND_TABS, type FundTab } from "@/config/navigation";
import { FILES, useFiles } from "@/lib/data/client";
import type { CategoryView } from "@/lib/data/views";
import type { CategoryId } from "@/types";

/** Every tab gets its own file and the one its whole category shares. */
export interface TabProps<T> {
  data: T;
  category: CategoryView;
}

const card = (list: string) => [...list].map((c) => (c === "w" ? "wide" : "half") as "wide" | "half");
/** The cards of each tab, for the placeholder shown while it loads. */
const SHAPES: Record<FundTab, Shape> = {
  overview: { text: true, stats: 4, cards: card("whhhhh") },
  performance: { cards: card("wwwwwwww") },
  risk: { stats: 5, cards: card("hhhhwhhw") },
  peers: { cards: card("wwhhw") },
  portfolio: { stats: 4, cards: card("hhww") },
  drivers: { cards: card("ww") },
  flows: { cards: card("wwwhh") },
};
const nameOf = (tab: FundTab) => `the ${FUND_TABS.find((t) => t.id === tab)!.name.toLowerCase()} charts`;

type View = ComponentType<TabProps<unknown>>;
/** Each tab's code is only loaded when the tab is opened. */
const CODE: Record<FundTab, () => Promise<unknown>> = {
  overview: () => import("./Overview").then((m) => m.Overview),
  performance: () => import("./tabs/PerformanceTab").then((m) => m.PerformanceTab),
  risk: () => import("./tabs/RiskTab").then((m) => m.RiskTab),
  peers: () => import("./tabs/PeersTab").then((m) => m.PeersTab),
  portfolio: () => import("./tabs/PortfolioTab").then((m) => m.PortfolioTab),
  drivers: () => import("./tabs/DriversTab").then((m) => m.DriversTab),
  flows: () => import("./tabs/FlowsTab").then((m) => m.FlowsTab),
};
const VIEWS = Object.fromEntries(
  FUND_TABS.map(({ id }) => [id, dynamic(CODE[id] as () => Promise<View>, { loading: () => <Skeleton what={nameOf(id)} shape={SHAPES[id]} /> })]),
) as Record<FundTab, View>;

export function FundView({ fund, category, tab: open }: { fund: string; category: CategoryId; tab: FundTab }) {
  // The code is fetched alongside the data. If it fails here, the view below asks for it again.
  useEffect(() => void CODE[open]().catch(() => undefined), [open]);
  const files = useFiles<unknown>([FILES.fund(fund, open), FILES.category(category)]);
  if (files.status !== "ready") return <Loading files={files} what={nameOf(open)} shape={SHAPES[open]} />;
  const View = VIEWS[open];
  return <View data={files.data[0]} category={files.data[1] as CategoryView} />;
}
