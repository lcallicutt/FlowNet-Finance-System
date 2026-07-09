/**
 * Financial health score (0–100) from four weighted factors:
 * cash flow margin, debt load vs income, subscription load, and cash runway.
 */
export function healthScore(input: {
  monthIncome: number;
  monthExpenses: number;
  debtBalance: number;
  debtMinimumMonthly: number;
  subscriptionMonthly: number;
  cashAvailable: number;
}): { score: number; label: string; factors: { name: string; score: number; max: number; note: string }[] } {
  const { monthIncome, monthExpenses, debtMinimumMonthly, subscriptionMonthly, cashAvailable } = input;

  // 1. Cash flow margin (35 pts): saving 20%+ of income = full marks
  const margin = monthIncome > 0 ? (monthIncome - monthExpenses) / monthIncome : monthExpenses > 0 ? -1 : 0;
  const cashFlowPts = Math.round(Math.max(0, Math.min(1, (margin + 0.1) / 0.3)) * 35);

  // 2. Debt service ratio (30 pts): minimum payments under 15% of income = full marks
  const dsr = monthIncome > 0 ? debtMinimumMonthly / monthIncome : debtMinimumMonthly > 0 ? 1 : 0;
  const debtPts = Math.round(Math.max(0, Math.min(1, (0.4 - dsr) / 0.25)) * 30);

  // 3. Subscription load (15 pts): under 8% of monthly expenses = full marks
  const subRatio = monthExpenses > 0 ? subscriptionMonthly / monthExpenses : subscriptionMonthly > 0 ? 1 : 0;
  const subPts = Math.round(Math.max(0, Math.min(1, (0.25 - subRatio) / 0.17)) * 15);

  // 4. Cash runway (20 pts): 3+ months of expenses on hand = full marks
  const runway = monthExpenses > 0 ? cashAvailable / monthExpenses : cashAvailable > 0 ? 3 : 0;
  const runwayPts = Math.round(Math.max(0, Math.min(1, runway / 3)) * 20);

  const score = Math.max(0, Math.min(100, cashFlowPts + debtPts + subPts + runwayPts));
  const label =
    score >= 80 ? "Excellent" : score >= 60 ? "Good" : score >= 40 ? "Fair" : "Needs attention";

  return {
    score,
    label,
    factors: [
      { name: "Cash flow margin", score: cashFlowPts, max: 35, note: `${(margin * 100).toFixed(0)}% of income kept` },
      { name: "Debt load", score: debtPts, max: 30, note: `${(dsr * 100).toFixed(0)}% of income to minimum payments` },
      { name: "Subscription load", score: subPts, max: 15, note: `${(subRatio * 100).toFixed(0)}% of expenses` },
      { name: "Cash runway", score: runwayPts, max: 20, note: `${runway.toFixed(1)} months of expenses` },
    ],
  };
}

export type DecisionInput = {
  cost: number;
  isRequired: boolean;
  expectedRoiPercent: number | null;
  cashAvailable: number;
  netCashFlow: number;
};

export type DecisionResult = {
  recommendation: "buy_now" | "wait" | "cancel" | "find_cheaper";
  reasoning: string;
};

/** Rule-based "Can I afford this?" recommendation. */
export function decide(input: DecisionInput): DecisionResult {
  const { cost, isRequired, expectedRoiPercent, cashAvailable, netCashFlow } = input;
  const cashRatio = cashAvailable > 0 ? cost / cashAvailable : Infinity;
  const roi = expectedRoiPercent ?? 0;

  if (cashAvailable <= 0) {
    return isRequired
      ? {
          recommendation: "find_cheaper",
          reasoning:
            "Cash on hand is at or below zero. This purchase is required, so look for the cheapest way to cover it (used, downgraded tier, or payment plan) rather than adding debt at full price.",
        }
      : {
          recommendation: "cancel",
          reasoning:
            "Cash on hand is at or below zero and this purchase is optional. Skip it until cash flow recovers.",
        };
  }

  if (isRequired) {
    if (cashRatio <= 0.3) {
      return {
        recommendation: "buy_now",
        reasoning: `Required purchase using only ${(cashRatio * 100).toFixed(0)}% of available cash — safe to buy now.`,
      };
    }
    if (cashRatio <= 0.6) {
      return {
        recommendation: "find_cheaper",
        reasoning: `Required, but it would consume ${(cashRatio * 100).toFixed(0)}% of available cash. Look for a cheaper alternative or negotiate before buying.`,
      };
    }
    return {
      recommendation: "find_cheaper",
      reasoning: `Required, but at ${(cashRatio * 100).toFixed(0)}% of available cash it would drain your buffer. Find a substantially cheaper option or spread the cost.`,
    };
  }

  // Optional purchases
  if (roi >= 100 && cashRatio <= 0.25) {
    return {
      recommendation: "buy_now",
      reasoning: `Expected ROI of ${roi.toFixed(0)}% with only ${(cashRatio * 100).toFixed(0)}% of cash at risk — a strong investment.`,
    };
  }
  if (cashRatio <= 0.1 && netCashFlow > 0) {
    return {
      recommendation: "buy_now",
      reasoning: `Small purchase (${(cashRatio * 100).toFixed(0)}% of cash) while cash flow is positive — affordable.`,
    };
  }
  if (roi < 25 && cashRatio > 0.15) {
    return {
      recommendation: "cancel",
      reasoning: `Low expected ROI (${roi.toFixed(0)}%) for a purchase that uses ${(cashRatio * 100).toFixed(0)}% of available cash. Not worth it right now.`,
    };
  }
  if (cashRatio > 0.4) {
    return {
      recommendation: "find_cheaper",
      reasoning: `This would use ${(cashRatio * 100).toFixed(0)}% of available cash. If you still want it, find a cheaper version first.`,
    };
  }
  if (netCashFlow < 0) {
    return {
      recommendation: "wait",
      reasoning:
        "Cash flow is negative this month. Wait until income catches up before optional spending.",
    };
  }
  return {
    recommendation: "wait",
    reasoning: `Affordable but not urgent — moderate ROI (${roi.toFixed(0)}%) and ${(cashRatio * 100).toFixed(0)}% of cash. Revisit after this month closes positive.`,
  };
}

/** Weekly focus suggestions for the dashboard. */
export function weeklyFocus(input: {
  netCashFlow: number;
  overdueIncomeCount: number;
  pendingIncomeTotal: number;
  cancelCandidateCount: number;
  potentialSavings: number;
  topDebtName: string | null;
  topDebtRate: number;
  billsNext14: number;
}): string[] {
  const tips: string[] = [];
  if (input.overdueIncomeCount > 0) {
    tips.push(`Chase ${input.overdueIncomeCount} overdue invoice${input.overdueIncomeCount > 1 ? "s" : ""} — collecting existing revenue beats finding new revenue.`);
  }
  if (input.pendingIncomeTotal > 0) {
    tips.push(`Follow up on pending income — you have payments in flight worth tracking.`);
  }
  if (input.cancelCandidateCount > 0) {
    tips.push(`Review ${input.cancelCandidateCount} under-used subscription${input.cancelCandidateCount > 1 ? "s" : ""} — cancelling could free up cash every month.`);
  }
  if (input.netCashFlow < 0) {
    tips.push("Cash flow is negative this month — pause optional spending until it turns positive.");
  }
  if (input.topDebtName) {
    tips.push(`Put any extra cash toward ${input.topDebtName} (${input.topDebtRate.toFixed(1)}% APR) — it's your most expensive debt.`);
  }
  if (input.billsNext14 > 0) {
    tips.push(`Bills due in the next 14 days — make sure the cash is in the right account.`);
  }
  if (tips.length === 0) {
    tips.push("Everything looks healthy. Focus on revenue-generating work this week.");
  }
  return tips.slice(0, 4);
}
