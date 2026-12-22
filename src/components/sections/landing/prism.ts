import type { CSSProperties } from "react";
import { COLORS } from "@/config/theme";

/** Height of one answer beside the prism. Each ray ends at the middle of its row. */
export const ROW = 84;

/** One colour for each answer beside the prism, top to bottom. */
export const RAYS = [COLORS.fund, COLORS.green, COLORS.below, COLORS.median, COLORS.violet];

/** Passes an item's place in the opening movement to prism.module.css. */
export const place = (name: "--i" | "--at", value: number) => ({ [name]: value }) as CSSProperties;

/** True for every ray and answer except the one pointed at. Undefined leaves the attribute off. */
export const isFaded = (active: number | null, i: number) => (active !== null && active !== i) || undefined;
