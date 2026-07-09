import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { debts } from "@/db/schema";
import { num } from "@/lib/format";
import {
  getBucketPerformance,
  getMonthTotals,
  getPersonalVsBusiness,
  getSubscriptionSummary,
  getTaxDeductibleTotal,
} from "@/server/queries";

export type MonthlyReportData = {
  month: string;
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  taxDeductible: number;
  subscriptionTotal: number;
  debtMinimumPayments: number;
  debtBalance: number;
  personalSpending: number;
  businessSpending: number;
  profitByBucket: { name: string; revenue: number; expenses: number; profit: number }[];
};

export async function buildMonthlyReport(
  userId: string,
  month: string
): Promise<MonthlyReportData> {
  const [totals, taxDeductible, subs, personalVsBusiness, buckets, debtRows] =
    await Promise.all([
      getMonthTotals(userId, month),
      getTaxDeductibleTotal(userId, month),
      getSubscriptionSummary(userId),
      getPersonalVsBusiness(userId, month),
      getBucketPerformance(userId, month),
      db
        .select({
          balance: sql<string>`coalesce(sum(${debts.balance}), 0)`,
          minimum: sql<string>`coalesce(sum(${debts.minimumPayment}), 0)`,
        })
        .from(debts)
        .where(eq(debts.userId, userId)),
    ]);

  return {
    month,
    totalIncome: totals.totalIncome,
    totalExpenses: totals.totalExpenses,
    netCashFlow: totals.netCashFlow,
    taxDeductible,
    subscriptionTotal: subs.monthlyTotal,
    debtMinimumPayments: num(debtRows[0]?.minimum),
    debtBalance: num(debtRows[0]?.balance),
    personalSpending: personalVsBusiness.personal,
    businessSpending: personalVsBusiness.business,
    profitByBucket: buckets.map((b) => ({
      name: b.name,
      revenue: b.revenue,
      expenses: b.expenses,
      profit: b.profit,
    })),
  };
}
