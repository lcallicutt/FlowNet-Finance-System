import "dotenv/config";
import {
  getBucketPerformance,
  getCashAvailable,
  getDebtSummary,
  getIncomeFlags,
  getMonthTotals,
  getMonthlyTrend,
  getRecentTransactions,
  getSubscriptionSummary,
  getTopExpenseCategories,
  getUpcomingBills,
} from "../src/server/queries";
import { buildMonthlyReport } from "../src/server/report-builder";
import { healthScore, decide } from "../src/lib/finance";
import { currentMonth, lastMonths } from "../src/lib/format";

async function main() {
  const userId = "user_demo";
  const month = currentMonth();

  const totals = await getMonthTotals(userId, month);
  console.log("month totals:", totals);

  const trend = await getMonthlyTrend(userId, lastMonths(6));
  console.log("trend:", trend.map((t) => `${t.month}: +${t.income}/-${t.expenses}`).join(" | "));

  const perf = await getBucketPerformance(userId, month);
  console.log("buckets:", perf.map((b) => `${b.name}: profit ${b.profit.toFixed(0)}`).join(", "));

  const cats = await getTopExpenseCategories(userId, month);
  console.log("top categories:", cats);

  const debts = await getDebtSummary(userId);
  console.log("debt:", debts.totalBalance, "min:", debts.totalMinimum);

  const subs = await getSubscriptionSummary(userId);
  console.log("subs monthly:", subs.monthlyTotal, "cancellable:", subs.potentialSavings);

  const cash = await getCashAvailable(userId);
  console.log("cash available:", cash);

  const bills = await getUpcomingBills(userId, 14);
  console.log("upcoming bills (14d):", bills.length, bills.slice(0, 3).map((b) => b.name));

  const flags = await getIncomeFlags(userId);
  console.log("income flags:", flags);

  const recent = await getRecentTransactions(userId, 5);
  console.log("recent:", recent.map((r) => `${r.kind}:${r.label}`));

  const report = await buildMonthlyReport(userId, month);
  console.log("report:", {
    income: report.totalIncome,
    expenses: report.totalExpenses,
    taxDeductible: report.taxDeductible,
    personal: report.personalSpending,
    business: report.businessSpending,
  });

  const health = healthScore({
    monthIncome: totals.totalIncome,
    monthExpenses: totals.totalExpenses,
    debtBalance: debts.totalBalance,
    debtMinimumMonthly: debts.totalMinimum,
    subscriptionMonthly: subs.monthlyTotal,
    cashAvailable: cash,
  });
  console.log("health score:", health.score, health.label);

  console.log(
    "decision (required $500, cash):",
    decide({ cost: 500, isRequired: true, expectedRoiPercent: null, cashAvailable: cash, netCashFlow: totals.netCashFlow }).recommendation,
    "| optional $5000:",
    decide({ cost: 5000, isRequired: false, expectedRoiPercent: 10, cashAvailable: cash, netCashFlow: totals.netCashFlow }).recommendation
  );

  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
