/** The six riskometer levels and the colours SEBI prescribes for them (circular of 5 November 2024). */
export const RISK_LEVELS = [
  { name: "Low", color: "#08A04B" },
  { name: "Low to Moderate", color: "#7FFF00" },
  { name: "Moderate", color: "#FFFF33" },
  { name: "Moderately High", color: "#C68E17" },
  { name: "High", color: "#FF8C00" },
  { name: "Very High", color: "#F70D1A" },
] as const;

export type RiskLevel = (typeof RISK_LEVELS)[number]["name"];

/** What each level means for someone holding the fund. */
export const RISK_MEANING: Record<RiskLevel, string> = {
  Low: "The value should barely move.",
  "Low to Moderate": "Small falls are possible, mostly when interest rates rise.",
  Moderate: "Some falls are likely. Riskier borrowers or longer bonds add to the chance.",
  "Moderately High": "Noticeable falls are likely at times.",
  High: "Large falls are likely at times.",
  "Very High": "Large falls are normal, and recovery can take years.",
};
