import type { Amc, Category } from "@/types";

export const CATEGORIES: Category[] = [
  { id: "large-cap", name: "Large Cap", assetClass: "equity", benchmarkId: "large-cap", benchmarkName: "Sample Large 30 TRI" },
  { id: "flexi-cap", name: "Flexi Cap", assetClass: "equity", benchmarkId: "flexi-cap", benchmarkName: "Sample Broad 90 TRI" },
  { id: "small-cap", name: "Small Cap", assetClass: "equity", benchmarkId: "small-cap", benchmarkName: "Sample Small 30 TRI" },
  { id: "corporate-bond", name: "Corporate Bond", assetClass: "debt", benchmarkId: "corporate-bond", benchmarkName: "Sample Bond Index" },
];

export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id)!;

/** Fictional fund houses. Each one runs one fund in every category. */
export const AMCS: Amc[] = [
  "Sahyadri", "Nilgiri", "Konkan", "Deccan", "Chinar", "Gulmohar",
  "Palash", "Teesta", "Malabar", "Satpura", "Vindhya", "Chambal",
].map((name) => ({ id: name.toLowerCase(), name }));
