import type { CategoryId } from "@/types";

/** What each category is, in plain words, for the category pages. */
export const ABOUT_CATEGORY: Record<CategoryId, string> = {
  "large-cap": "Large cap funds invest mainly in India’s 100 biggest listed companies. They usually rise and fall less than funds of smaller companies.",
  "large-mid-cap": "Large & mid cap funds must hold a good share of both the biggest companies and the next 150, so they sit between large cap and mid cap funds.",
  "mid-cap": "Mid cap funds invest mainly in the companies ranked 101st to 250th by size. They have more room to grow than the largest companies, and usually fall harder.",
  "small-cap": "Small cap funds invest mainly in companies ranked below the 250 largest. Swings are wide, and a bad spell can take years to recover from.",
  "multi-cap": "Multi cap funds must always keep a fixed minimum in large, mid-sized and small companies, whatever the manager thinks of each.",
  "flexi-cap": "Flexi cap funds can move freely between large, mid-sized and small companies, so two of them can be very different from each other.",
  focused: "Focused funds hold a small number of companies, 30 at most. Each choice matters more, for better or worse.",
  value: "Value funds look for companies whose shares seem cheap for what they earn or own. The style can lag for years and then catch up quickly.",
  contra: "Contra funds buy what is out of favour with other investors. Only a few fund houses run one.",
  elss: "ELSS funds are share funds that can count towards a tax deduction under the old tax regime. Each investment is locked in for three years.",
};
