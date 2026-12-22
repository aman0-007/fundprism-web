export type CalcId = "lumpsum" | "sip" | "rolling" | "ratios" | "beta" | "drawdown" | "capture" | "var" | "stress";
export type InputId = "amount" | "monthly" | "stepUp" | "rf" | "window" | "confidence" | "horizon" | "shock";

export interface Inputs {
  amount: number;
  monthly: number;
  stepUp: number;
  rf: number;
  window: string;
  confidence: string;
  horizon: string;
  shock: number;
}

export const DEFAULTS: Inputs = { amount: 100_000, monthly: 10_000, stepUp: 0, rf: 6.5, window: "3", confidence: "95", horizon: "21", shock: 30 };

/** The calculations on offer, the question each answers and the inputs it uses. */
export const CALCS: { id: CalcId; name: string; question: string; inputs: InputId[] }[] = [
  { id: "sip", name: "Monthly SIP", question: "What would regular payments have grown to?", inputs: ["monthly", "stepUp"] },
  { id: "lumpsum", name: "One-time investment", question: "What would a single payment have grown to?", inputs: ["amount"] },
  { id: "rolling", name: "Rolling returns", question: "Did the result depend on when you started?", inputs: ["window"] },
  { id: "ratios", name: "Sharpe and Sortino", question: "Was the return worth the ups and downs?", inputs: ["rf"] },
  { id: "beta", name: "Alpha and beta", question: "How much was the market, and how much was the manager?", inputs: ["rf"] },
  { id: "drawdown", name: "Deepest fall", question: "How bad did it get, and how long did it last?", inputs: ["amount"] },
  { id: "capture", name: "Up and down capture", question: "Did it join the rises and avoid the falls?", inputs: [] },
  { id: "var", name: "Value at risk", question: "How much could a bad stretch cost?", inputs: ["amount", "confidence", "horizon"] },
  { id: "stress", name: "Stress test", question: "What if the market fell sharply?", inputs: ["amount", "shock"] },
];
