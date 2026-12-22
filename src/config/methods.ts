export interface Method {
  id: string;
  name: string;
  /** What it tells you, in plain words. */
  plain: string;
  formula: string;
  /** How to read it, or what can mislead. */
  care: string;
  /** Fund tab or page where it appears. */
  where: { name: string; href: string };
  /** Matching calculation in the Fund Lab. */
  lab?: string;
}
export interface MethodGroup {
  id: string;
  name: string;
  methods: Method[];
}

const FUND = "/funds/satpura-flexi-cap";
const BOND = "/funds/nilgiri-corporate-bond";
const tab = (name: string, id: string) => ({ name: `${name} tab`, href: `${FUND}/${id}/` });
const PERFORMANCE = tab("Performance", "performance");
const RISK = tab("Risk", "risk");
const PEERS = tab("Peers", "peers");
const PORTFOLIO = tab("Portfolio", "portfolio");
const DEBT = { name: "Portfolio tab of a bond fund", href: `${BOND}/portfolio/` };
const ATTRIBUTION = tab("Attribution", "attribution");
const FLOWS = tab("Flows and cost", "flows");
const COMPARE = { name: "Compare", href: "/compare/" };
const INDUSTRY = { name: "Industry", href: "/industry/" };
const EXPLORE = { name: "Explore", href: "/explore/" };

export const METHOD_GROUPS: MethodGroup[] = [
  {
    id: "returns", name: "Returns",
    methods: [
      { id: "return", name: "Return and CAGR", plain: "How much an investment grew. Beyond one year it is shown as a yearly average, so periods of different lengths can be compared.", formula: "Up to one year: end NAV ÷ start NAV − 1. Longer: (end NAV ÷ start NAV) ^ (12 ÷ months) − 1", care: "The start is the last NAV on or before the same date in the earlier month. A single period depends heavily on its two dates.", where: PERFORMANCE, lab: "lumpsum" },
      { id: "rolling", name: "Rolling returns", plain: "The return of every possible holding period of a given length, not only the one ending today.", formula: "The return formula, repeated for a window ending every fifth trading day", care: "Windows overlap, so 300 windows are not 300 separate tests.", where: { name: "Overview tab", href: `${FUND}/` }, lab: "rolling" },
      { id: "calendar", name: "Calendar-year returns", plain: "The return from the last trading day of one December to the next.", formula: "December NAV ÷ previous December NAV − 1", care: "A fund’s launch year is left out, because it did not run for all of it. The current year is marked “so far”.", where: PERFORMANCE },
      { id: "sip", name: "SIP return and XIRR", plain: "The yearly rate earned on regular payments. Later payments had less time to grow, so a simple return would mislead.", formula: "The rate r at which every payment × (1 + r) ^ (days left ÷ 365) adds up to the final value", care: "Payments are made at month-ends. The rate is found by repeated trial.", where: PERFORMANCE, lab: "sip" },
      { id: "excess", name: "Excess return", plain: "How far the fund was ahead of or behind its index in a month or year.", formula: "Fund return − index return", care: "An index has no costs, so an average fund starts slightly behind.", where: PERFORMANCE },
      { id: "median", name: "Above or below its own median", plain: "Whether a value is high or low compared with its own past in the chosen period.", formula: "Median = the middle value when all values of the period are sorted. Blue is above it, red is below it", care: "A growing fund’s NAV is naturally red early and blue later. The rolling-return view is better for spotting good and bad spells.", where: PERFORMANCE },
      { id: "average", name: "Moving average", plain: "The average of recent NAVs, which smooths out daily noise.", formula: "Sum of the last 50 or 200 NAVs ÷ 50 or 200", care: "It describes momentum. A NAV above its average does not make a fund good, cheap or expensive.", where: PERFORMANCE },
    ],
  },
  {
    id: "risk", name: "Risk",
    methods: [
      { id: "riskometer", name: "Riskometer", plain: "The risk label every Indian mutual fund must show, on six levels from Low to Very High.", formula: "In this sample. Share funds: Very High. Bond funds: weight in AA bonds × 10 + duration ÷ 3. Under 1.5 is Low to Moderate, under 2.6 is Moderate, anything higher is Moderately High", care: "This is a simple stand-in. Real fund houses follow SEBI’s own scoring and review the level every month. The levels and colours shown are the ones SEBI prescribes.", where: RISK },
      { id: "volatility", name: "Volatility", plain: "How much monthly returns swing around their average, stated per year.", formula: "Standard deviation of monthly returns × √12", care: "Fund pages use the last 36 months. Rises count as much as falls.", where: RISK, lab: "ratios" },
      { id: "drawdown", name: "Drawdown and recovery time", plain: "The fall from the highest NAV so far, and how long it took to get back.", formula: "NAV ÷ highest earlier NAV − 1. Recovery = days from the lowest point to the old high", care: "A 50% fall needs a 100% rise to recover.", where: RISK, lab: "drawdown" },
      { id: "capture", name: "Up and down capture", plain: "How much of the index’s rising months and falling months the fund took part in.", formula: "Fund’s yearly pace in rising months ÷ index’s yearly pace in the same months. The same for falling months", care: "Not shown with fewer than six rising or falling months, which is common for bond funds.", where: RISK, lab: "capture" },
      { id: "var", name: "VaR and CVaR", plain: "VaR is a loss that was exceeded only 5% or 1% of the time. CVaR is the average loss on those occasions.", formula: "Sort all past returns. VaR = the value at the 5% or 1% point. CVaR = the average of that and everything worse", care: "It uses the past only. One-month figures use overlapping 21-day stretches.", where: RISK, lab: "var" },
      { id: "histogram", name: "Spread and skew of returns", plain: "How often each size of monthly return happened, and whether the bad side stretches further than the good side.", formula: "Skew = average of ((return − mean) ÷ standard deviation)³", care: "Below zero means the extremes were mostly losses. A single crash can set the figure.", where: RISK },
      { id: "stress", name: "Stress test", plain: "What the fund did in past market falls, and an estimate for a larger one.", formula: "Shares: beta × market fall. Bonds: −duration × rise in rates", care: "The estimate assumes past sensitivity continues. In real crashes it often does not.", where: RISK, lab: "stress" },
      { id: "beta", name: "Beta", plain: "How much the fund has moved for each 1% move in its index.", formula: "Covariance of fund and index monthly returns ÷ variance of index monthly returns", care: "It says nothing about returns, only about sensitivity.", where: RISK, lab: "beta" },
      { id: "tracking", name: "Tracking error", plain: "How far monthly returns stray from the index, per year.", formula: "Standard deviation of (fund return − index return) × √12", care: "Low is right for an index fund. For an active fund, very low means you pay for something close to the index.", where: RISK, lab: "beta" },
    ],
  },
  {
    id: "adjusted", name: "Return for risk taken",
    methods: [
      { id: "sharpe", name: "Sharpe ratio", plain: "Extra return earned for each unit of volatility.", formula: "(yearly return − risk-free rate) ÷ volatility", care: "The risk-free rate is 6.5% unless you change it in the Fund Lab. Negative ratios cannot be ranked sensibly.", where: RISK, lab: "ratios" },
      { id: "sortino", name: "Sortino ratio", plain: "Like Sharpe, but only shortfalls count as risk.", formula: "(yearly return − risk-free rate) ÷ downside volatility. Downside volatility = √(average of squared monthly shortfalls below the risk-free rate) × √12", care: "Months above the risk-free rate count as zero shortfall, not as missing.", where: { name: "Fund Lab", href: "/lab/?calc=ratios" }, lab: "ratios" },
      { id: "alpha", name: "Alpha", plain: "Yearly return beyond what the fund’s beta explains.", formula: "Fund return − [risk-free rate + beta × (index return − risk-free rate)]", care: "Alpha over a short window is mostly luck. Check whether it stays above zero as the window moves.", where: RISK, lab: "beta" },
      { id: "information", name: "Information ratio", plain: "How reliably the fund beat its index for the distance it strayed.", formula: "(fund return − index return) ÷ tracking error", care: "Needs a tracking error well above zero to mean anything.", where: { name: "Fund Lab", href: "/lab/?calc=beta" }, lab: "beta" },
    ],
  },
  {
    id: "peers", name: "Ranking against peers",
    methods: [
      { id: "quartile", name: "Quartile rank", plain: "Which quarter of its category a fund falls in. Q1 is the best quarter.", formula: "Rank ÷ number of funds ranked × 4, rounded up", care: "Funds without enough history are not ranked or counted. Near a boundary, a tiny difference changes the quartile.", where: EXPLORE },
      { id: "gap", name: "Distance to the category median", plain: "How far a fund is from the middle fund in its category.", formula: "Fund return − median return of the category, in percentage points", care: "Read it beside the rank. In a tight category, first and last may be close together.", where: PEERS },
      { id: "movement", name: "Quartile movement", plain: "How the rank changed since the last month-end.", formula: "Rank at the previous month-end compared with rank now, for the same length of period", care: "The start date moves too, so a rank can change because an old month dropped out.", where: PEERS },
      { id: "correlation", name: "Correlation", plain: "Whether two funds rise and fall together. 1 is always, 0 is no link.", formula: "Covariance of the two monthly returns ÷ (standard deviation of one × standard deviation of the other)", care: "Correlations tend to rise in a crash, exactly when spreading risk matters most.", where: COMPARE },
      { id: "overlap", name: "Holdings overlap", plain: "How much of two portfolios is the same.", formula: "Sum of the smaller weight of every holding both funds own", care: "Low overlap does not guarantee low correlation: different companies can still move together.", where: COMPARE },
    ],
  },
  {
    id: "portfolio", name: "What the fund holds",
    methods: [
      { id: "weights", name: "Sector, size and asset weights", plain: "How the money is divided, compared with the index.", formula: "Value of the holdings in a group ÷ total value of the fund", care: "Weights are for the latest month-end and drift every day.", where: PORTFOLIO },
      { id: "active", name: "Active share", plain: "How much of the portfolio differs from the index.", formula: "Half the sum of the differences between every fund weight and index weight, cash included", care: "High active share means different, not better.", where: PORTFOLIO },
      { id: "style", name: "Style box and style drift", plain: "Whether the fund owns large or small, cheap or expensive companies, and whether that has changed.", formula: "Weights in each group ÷ money in shares, at every month-end", care: "In this sample each company keeps one size and style, so all drift comes from the manager’s trades and price moves.", where: PORTFOLIO },
      { id: "factors", name: "Factor exposure", plain: "Which traits the holdings lean towards: value, momentum, quality, small size and low volatility.", formula: "Weighted average score of the fund − the same for the index. Scores are in standard deviations across all companies, capped at 3", care: "Value uses P/E, momentum the last 12 months, quality return on equity, and low volatility the last 36 months.", where: PORTFOLIO },
      { id: "valuation", name: "Portfolio P/E and P/B", plain: "How much is paid for each rupee of earnings or book value.", formula: "1 ÷ weighted average of (1 ÷ P/E). The same for P/B", care: "Averaging P/E ratios directly would let one very expensive company distort the result.", where: PORTFOLIO },
      { id: "turnover", name: "Turnover", plain: "How much of the portfolio was replaced in a year.", formula: "Half the sum of all weight changes from trading, added over 12 months", care: "Trading costs come on top of the expense ratio.", where: PORTFOLIO },
      { id: "credit", name: "Credit quality and issuer exposure", plain: "How safe the borrowers are rated, and how much depends on one of them.", formula: "Weight of bonds in each rating, and weight of each issuer", care: "Ratings are opinions and can change quickly.", where: DEBT },
      { id: "duration", name: "Duration and yield curve position", plain: "How much a bond fund falls when interest rates rise.", formula: "Weighted average of the bonds’ modified durations, cash counted as zero. Loss ≈ duration × rise in rates", care: "In this sample each bond keeps a constant duration. Real bonds shorten as they age.", where: DEBT, lab: "stress" },
    ],
  },
  {
    id: "attribution", name: "Why the return happened",
    methods: [
      { id: "attribution", name: "Performance attribution", plain: "Splits the gap between fund and index into the manager’s decisions.", formula: "Each month, by sector. Weights: (fund weight − index weight) × (sector index return − total index return). Selection: index weight × (fund’s sector return − sector index return). Both together: (fund weight − index weight) × (fund’s sector return − sector index return)", care: "This is the Brinson-Fachler method. Months are linked by scaling each one by index growth before it and fund growth after it, so the parts add up exactly.", where: ATTRIBUTION },
      { id: "residual", name: "Costs and cash", plain: "What the holdings alone do not explain.", formula: "Fund return − index return − the three effects above", care: "Mostly the expense ratio, less interest earned on cash.", where: ATTRIBUTION },
      { id: "contribution", name: "Contribution of a holding", plain: "How many points of the fund’s return came from one holding.", formula: "Sum over months of: weight × monthly return × fund growth up to that month", care: "This is contribution to the return, not to the gap over the index.", where: ATTRIBUTION },
    ],
  },
  {
    id: "money", name: "Money, size and cost",
    methods: [
      { id: "flows", name: "Net flow and market movement", plain: "Separates growth caused by investors from growth caused by prices.", formula: "Net flow = purchases − withdrawals. Market movement = closing assets − opening assets − net flow", care: "Assets can rise while investors are leaving.", where: FLOWS },
      { id: "share", name: "Market share", plain: "A fund house’s part of all assets, and how it changed.", formula: "Its assets ÷ assets of all fund houses. 100 basis points (bps) = 1 percentage point", care: "Share can fall while assets grow, if others grow faster.", where: INDUSTRY },
      { id: "cost", name: "Expense ratio", plain: "The yearly charge, taken a little each day from the NAV.", formula: "NAV each day × (1 − expense ratio) ^ (1 ÷ 252)", care: "Every fund return on this site is already after this cost.", where: FLOWS },
    ],
  },
];

export const METHOD_COUNT = METHOD_GROUPS.reduce((n, g) => n + g.methods.length, 0);
