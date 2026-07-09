import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  businessBuckets,
  debts,
  expenses,
  income,
  subscriptions,
} from "@/db/schema";
import { num } from "@/lib/format";

/** First/last day of a "YYYY-MM" month as ISO date strings. */
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  const start = `${month}-01`;
  const endDate = new Date(y, m, 0).getDate();
  const end = `${month}-${String(endDate).padStart(2, "0")}`;
  return { start, end };
}

export async function getMonthTotals(userId: string, month: string) {
  const { start, end } = monthRange(month);

  const [inRow] = await db
    .select({ total: sql<string>`coalesce(sum(${income.amount}), 0)` })
    .from(income)
    .where(
      and(eq(income.userId, userId), gte(income.date, start), lte(income.date, end))
    );

  const [outRow] = await db
    .select({ total: sql<string>`coalesce(sum(${expenses.amount}), 0)` })
    .from(expenses)
    .where(
      and(
        eq(expenses.userId, userId),
        gte(expenses.date, start),
        lte(expenses.date, end)
      )
    );

  const totalIncome = num(inRow?.total);
  const totalExpenses = num(outRow?.total);
  return { totalIncome, totalExpenses, netCashFlow: totalIncome - totalExpenses };
}

/** Income/expense totals per month for the trend chart, oldest first. */
export async function getMonthlyTrend(userId: string, months: string[]) {
  const start = `${months[0]}-01`;
  const incomeRows = await db
    .select({
      month: sql<string>`to_char(${income.date}::date, 'YYYY-MM')`,
      total: sql<string>`coalesce(sum(${income.amount}), 0)`,
    })
    .from(income)
    .where(and(eq(income.userId, userId), gte(income.date, start)))
    .groupBy(sql`to_char(${income.date}::date, 'YYYY-MM')`);

  const expenseRows = await db
    .select({
      month: sql<string>`to_char(${expenses.date}::date, 'YYYY-MM')`,
      total: sql<string>`coalesce(sum(${expenses.amount}), 0)`,
    })
    .from(expenses)
    .where(and(eq(expenses.userId, userId), gte(expenses.date, start)))
    .groupBy(sql`to_char(${expenses.date}::date, 'YYYY-MM')`);

  const inMap = new Map(incomeRows.map((r) => [r.month, num(r.total)]));
  const outMap = new Map(expenseRows.map((r) => [r.month, num(r.total)]));

  return months.map((m) => ({
    month: m,
    income: inMap.get(m) ?? 0,
    expenses: outMap.get(m) ?? 0,
    net: (inMap.get(m) ?? 0) - (outMap.get(m) ?? 0),
  }));
}

export type BucketPerformance = {
  bucketId: string;
  name: string;
  color: string;
  isPersonal: boolean;
  revenue: number;
  expenses: number;
  profit: number;
  roi: number | null;
};

/** Revenue/expense/profit per bucket within a month (or all time if month omitted). */
export async function getBucketPerformance(
  userId: string,
  month?: string
): Promise<BucketPerformance[]> {
  const range = month ? monthRange(month) : null;

  const buckets = await db
    .select()
    .from(businessBuckets)
    .where(eq(businessBuckets.userId, userId))
    .orderBy(businessBuckets.createdAt);

  const incomeWhere = range
    ? and(
        eq(income.userId, userId),
        gte(income.date, range.start),
        lte(income.date, range.end)
      )
    : eq(income.userId, userId);

  const expenseWhere = range
    ? and(
        eq(expenses.userId, userId),
        gte(expenses.date, range.start),
        lte(expenses.date, range.end)
      )
    : eq(expenses.userId, userId);

  const incomeRows = await db
    .select({
      bucketId: income.bucketId,
      total: sql<string>`coalesce(sum(${income.amount}), 0)`,
    })
    .from(income)
    .where(incomeWhere)
    .groupBy(income.bucketId);

  const expenseRows = await db
    .select({
      bucketId: expenses.bucketId,
      total: sql<string>`coalesce(sum(${expenses.amount}), 0)`,
    })
    .from(expenses)
    .where(expenseWhere)
    .groupBy(expenses.bucketId);

  const inMap = new Map(incomeRows.map((r) => [r.bucketId, num(r.total)]));
  const outMap = new Map(expenseRows.map((r) => [r.bucketId, num(r.total)]));

  return buckets.map((b) => {
    const revenue = inMap.get(b.id) ?? 0;
    const spent = outMap.get(b.id) ?? 0;
    return {
      bucketId: b.id,
      name: b.name,
      color: b.color,
      isPersonal: b.isPersonal,
      revenue,
      expenses: spent,
      profit: revenue - spent,
      roi: spent > 0 ? ((revenue - spent) / spent) * 100 : null,
    };
  });
}

export async function getTopExpenseCategories(
  userId: string,
  month?: string,
  limit = 6
) {
  const range = month ? monthRange(month) : null;
  const where = range
    ? and(
        eq(expenses.userId, userId),
        gte(expenses.date, range.start),
        lte(expenses.date, range.end)
      )
    : eq(expenses.userId, userId);

  const rows = await db
    .select({
      category: sql<string>`coalesce(${expenses.category}, 'Uncategorized')`,
      total: sql<string>`coalesce(sum(${expenses.amount}), 0)`,
    })
    .from(expenses)
    .where(where)
    .groupBy(sql`coalesce(${expenses.category}, 'Uncategorized')`)
    .orderBy(desc(sql`sum(${expenses.amount})`))
    .limit(limit);

  return rows.map((r) => ({ category: r.category, total: num(r.total) }));
}

export async function getDebtSummary(userId: string) {
  const rows = await db
    .select()
    .from(debts)
    .where(eq(debts.userId, userId))
    .orderBy(desc(debts.interestRate));

  const totalBalance = rows.reduce((s, d) => s + num(d.balance), 0);
  const totalMinimum = rows.reduce((s, d) => s + num(d.minimumPayment), 0);
  const totalOriginal = rows.reduce(
    (s, d) => s + num(d.originalBalance ?? d.balance),
    0
  );
  return { debts: rows, totalBalance, totalMinimum, totalOriginal };
}

export async function getSubscriptionSummary(userId: string) {
  const rows = await db
    .select({
      sub: subscriptions,
      bucketName: businessBuckets.name,
    })
    .from(subscriptions)
    .innerJoin(businessBuckets, eq(subscriptions.bucketId, businessBuckets.id))
    .where(eq(subscriptions.userId, userId))
    .orderBy(desc(subscriptions.monthlyCost));

  const active = rows.filter((r) => r.sub.active);
  const monthlyTotal = active.reduce((s, r) => s + num(r.sub.monthlyCost), 0);
  const cancelCandidates = active.filter(
    (r) =>
      r.sub.recommendation === "cancel" ||
      r.sub.usageLevel === "unused" ||
      r.sub.usageLevel === "rarely"
  );
  const potentialSavings = active
    .filter(
      (r) => r.sub.recommendation === "cancel" || r.sub.usageLevel === "unused"
    )
    .reduce((s, r) => s + num(r.sub.monthlyCost), 0);

  return { rows, monthlyTotal, cancelCandidates, potentialSavings };
}

/**
 * Cash available = all-time received income minus all-time expenses.
 * This is an estimate based on tracked transactions, not a bank balance.
 */
export async function getCashAvailable(userId: string) {
  const [inRow] = await db
    .select({ total: sql<string>`coalesce(sum(${income.amount}), 0)` })
    .from(income)
    .where(and(eq(income.userId, userId), eq(income.status, "received")));

  const [outRow] = await db
    .select({ total: sql<string>`coalesce(sum(${expenses.amount}), 0)` })
    .from(expenses)
    .where(eq(expenses.userId, userId));

  return num(inRow?.total) - num(outRow?.total);
}

export type UpcomingBill = {
  name: string;
  amount: number;
  dueDate: Date;
  kind: "subscription" | "debt";
  bucketName?: string;
};

/** Bills due in the next `days` days from subscriptions (billing day) and debts (due day). */
export async function getUpcomingBills(
  userId: string,
  days = 14
): Promise<UpcomingBill[]> {
  const subs = await db
    .select({ sub: subscriptions, bucketName: businessBuckets.name })
    .from(subscriptions)
    .innerJoin(businessBuckets, eq(subscriptions.bucketId, businessBuckets.id))
    .where(and(eq(subscriptions.userId, userId), eq(subscriptions.active, true)));

  const debtRows = await db.select().from(debts).where(eq(debts.userId, userId));

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const horizon = new Date(today);
  horizon.setDate(horizon.getDate() + days);

  const nextOccurrence = (dayOfMonth: number) => {
    const clamp = (y: number, m: number) =>
      Math.min(dayOfMonth, new Date(y, m + 1, 0).getDate());
    let d = new Date(
      today.getFullYear(),
      today.getMonth(),
      clamp(today.getFullYear(), today.getMonth())
    );
    if (d < today) {
      d = new Date(
        today.getFullYear(),
        today.getMonth() + 1,
        clamp(today.getFullYear(), today.getMonth() + 1)
      );
    }
    return d;
  };

  const bills: UpcomingBill[] = [
    ...subs.map((r) => ({
      name: r.sub.serviceName,
      amount: num(r.sub.monthlyCost),
      dueDate: nextOccurrence(r.sub.billingDay),
      kind: "subscription" as const,
      bucketName: r.bucketName,
    })),
    ...debtRows.map((d) => ({
      name: `${d.name} (min payment)`,
      amount: num(d.minimumPayment),
      dueDate: nextOccurrence(d.dueDay),
      kind: "debt" as const,
    })),
  ];

  return bills
    .filter((b) => b.dueDate <= horizon)
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
}

export async function getIncomeFlags(userId: string) {
  const [overdue] = await db
    .select({ count: sql<string>`count(*)` })
    .from(income)
    .where(and(eq(income.userId, userId), eq(income.status, "overdue")));

  const [pending] = await db
    .select({ total: sql<string>`coalesce(sum(${income.amount}), 0)` })
    .from(income)
    .where(and(eq(income.userId, userId), eq(income.status, "pending")));

  return {
    overdueCount: Number(overdue?.count ?? 0),
    pendingTotal: num(pending?.total),
  };
}

export type RecentTransaction = {
  id: string;
  date: string;
  label: string;
  amount: number;
  kind: "income" | "expense";
  bucketName: string;
};

export async function getRecentTransactions(
  userId: string,
  limit = 8
): Promise<RecentTransaction[]> {
  const incomeRows = await db
    .select({
      id: income.id,
      date: income.date,
      label: income.source,
      amount: income.amount,
      bucketName: businessBuckets.name,
    })
    .from(income)
    .innerJoin(businessBuckets, eq(income.bucketId, businessBuckets.id))
    .where(eq(income.userId, userId))
    .orderBy(desc(income.date))
    .limit(limit);

  const expenseRows = await db
    .select({
      id: expenses.id,
      date: expenses.date,
      label: expenses.vendor,
      amount: expenses.amount,
      bucketName: businessBuckets.name,
    })
    .from(expenses)
    .innerJoin(businessBuckets, eq(expenses.bucketId, businessBuckets.id))
    .where(eq(expenses.userId, userId))
    .orderBy(desc(expenses.date))
    .limit(limit);

  return [
    ...incomeRows.map((r) => ({ ...r, amount: num(r.amount), kind: "income" as const })),
    ...expenseRows.map((r) => ({ ...r, amount: num(r.amount), kind: "expense" as const })),
  ]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, limit);
}

export async function getTaxDeductibleTotal(userId: string, month: string) {
  const { start, end } = monthRange(month);
  const [row] = await db
    .select({ total: sql<string>`coalesce(sum(${expenses.amount}), 0)` })
    .from(expenses)
    .where(
      and(
        eq(expenses.userId, userId),
        eq(expenses.taxDeductible, true),
        gte(expenses.date, start),
        lte(expenses.date, end)
      )
    );
  return num(row?.total);
}

export async function getPersonalVsBusiness(userId: string, month: string) {
  const { start, end } = monthRange(month);
  const rows = await db
    .select({
      isPersonal: businessBuckets.isPersonal,
      total: sql<string>`coalesce(sum(${expenses.amount}), 0)`,
    })
    .from(expenses)
    .innerJoin(businessBuckets, eq(expenses.bucketId, businessBuckets.id))
    .where(
      and(
        eq(expenses.userId, userId),
        gte(expenses.date, start),
        lte(expenses.date, end)
      )
    )
    .groupBy(businessBuckets.isPersonal);

  const personal = num(rows.find((r) => r.isPersonal)?.total);
  const business = num(rows.find((r) => !r.isPersonal)?.total);
  return { personal, business };
}
