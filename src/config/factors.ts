/** Traits the API measures, by the code it uses. The market itself is shown separately. */
export const FACTORS = [
  { id: "SMB", name: "Size", more: "smaller companies", less: "larger companies" },
  { id: "HML", name: "Value", more: "cheaper companies", less: "expensive, faster-growing companies" },
  { id: "WML", name: "Momentum", more: "recent winners", less: "recent losers" },
  { id: "QMJ", name: "Quality", more: "profitable, steady companies", less: "less profitable companies" },
  { id: "BAB", name: "Low volatility", more: "calmer shares", less: "livelier shares" },
];
