import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Briefcase,
  CalendarClock,
  CreditCard,
  HeartPulse,
  RefreshCw,
  Scale,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CashflowChart } from "@/components/charts/cashflow-chart";
import { StatCard } from "@/components/dashboard/stat-card";
import { healthScore, weeklyFocus } from "@/lib/finance";
import {
  currentMonth,
  formatCurrency,
  lastMonths,
  monthLabel,
} from "@/lib/format";
import {
  getBucketPerformance,
  getCashAvailable,
  getDebtSummary,
  getIncomeFlags,
  getMonthTotals,
  getMonthlyTrend,
  getRecentTransactions,
  getSubscriptionSummary,
  getUpcomingBills,
} from "@/server/queries";
import { requireUser } from "@/server/user";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const userId = await requireUser();
  const month = currentMonth();

  const [
    totals,
    bucketPerf,
    debtSummary,
    subSummary,
    cashAvailable,
    bills,
    trend,
    incomeFlags,
    recent,
  ] = await Promise.all([
    getMonthTotals(userId, month),
    getBucketPerformance(userId, month),
    getDebtSummary(userId),
    getSubscriptionSummary(userId),
    getCashAvailable(userId),
    getUpcomingBills(userId, 14),
    getMonthlyTrend(userId, lastMonths(6)),
    getIncomeFlags(userId),
    getRecentTransactions(userId, 8),
  ]);

  const businessProfit = bucketPerf
    .filter((b) => !b.isPersonal)
    .reduce((s, b) => s + b.profit, 0);
  const personalSpending = bucketPerf
    .filter((b) => b.isPersonal)
    .reduce((s, b) => s + b.expenses, 0);
  const billsTotal = bills.reduce((s, b) => s + b.amount, 0);

  const health = healthScore({
    monthIncome: totals.totalIncome,
    monthExpenses: totals.totalExpenses,
    debtBalance: debtSummary.totalBalance,
    debtMinimumMonthly: debtSummary.totalMinimum,
    subscriptionMonthly: subSummary.monthlyTotal,
    cashAvailable,
  });

  const topDebt = debtSummary.debts[0] ?? null;
  const focus = weeklyFocus({
    netCashFlow: totals.netCashFlow,
    overdueIncomeCount: incomeFlags.overdueCount,
    pendingIncomeTotal: incomeFlags.pendingTotal,
    cancelCandidateCount: subSummary.cancelCandidates.length,
    potentialSavings: subSummary.potentialSavings,
    topDebtName: topDebt?.name ?? null,
    topDebtRate: topDebt ? Number(topDebt.interestRate) : 0,
    billsNext14: bills.length,
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          {monthLabel(month)} · your money at a glance
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Income this month"
          value={formatCurrency(totals.totalIncome)}
          icon={ArrowUpRight}
          tone="positive"
        />
        <StatCard
          title="Expenses this month"
          value={formatCurrency(totals.totalExpenses)}
          icon={ArrowDownRight}
          tone="negative"
        />
        <StatCard
          title="Net cash flow"
          value={formatCurrency(totals.netCashFlow)}
          icon={Scale}
          tone={totals.netCashFlow >= 0 ? "positive" : "negative"}
        />
        <StatCard
          title="Business profit"
          value={formatCurrency(businessProfit)}
          sub="All business buckets"
          icon={Briefcase}
          tone={businessProfit >= 0 ? "positive" : "negative"}
        />
        <StatCard
          title="Personal spending"
          value={formatCurrency(personalSpending)}
          icon={Wallet}
        />
        <StatCard
          title="Upcoming bills (14d)"
          value={formatCurrency(billsTotal)}
          sub={`${bills.length} due`}
          icon={CalendarClock}
        />
        <StatCard
          title="Debt remaining"
          value={formatCurrency(debtSummary.totalBalance)}
          sub={`${formatCurrency(debtSummary.totalMinimum)}/mo minimums`}
          icon={CreditCard}
          tone="negative"
        />
        <StatCard
          title="Subscriptions"
          value={formatCurrency(subSummary.monthlyTotal)}
          sub={
            subSummary.potentialSavings > 0
              ? `${formatCurrency(subSummary.potentialSavings)}/mo cancellable`
              : "per month"
          }
          icon={RefreshCw}
        />
        <StatCard
          title="Cash available"
          value={formatCurrency(cashAvailable)}
          sub="Tracked in minus tracked out"
          icon={Banknote}
          tone={cashAvailable >= 0 ? "primary" : "negative"}
        />
        <StatCard
          title="Financial health"
          value={`${health.score}/100`}
          sub={health.label}
          icon={HeartPulse}
          tone={
            health.score >= 60
              ? "positive"
              : health.score >= 40
                ? "primary"
                : "negative"
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Cash flow — last 6 months</CardTitle>
            <CardDescription>Money in vs money out</CardDescription>
          </CardHeader>
          <CardContent>
            <CashflowChart data={trend} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Financial health score</CardTitle>
            <CardDescription>
              {health.score}/100 — {health.label}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {health.factors.map((f) => (
              <div key={f.name}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span>{f.name}</span>
                  <span className="text-muted-foreground">
                    {f.score}/{f.max}
                  </span>
                </div>
                <Progress value={(f.score / f.max) * 100} />
                <p className="mt-1 text-xs text-muted-foreground">{f.note}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>This week&apos;s focus</CardTitle>
            <CardDescription>What matters most right now</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-3">
              {focus.map((tip, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                    {i + 1}
                  </span>
                  {tip}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming bills</CardTitle>
            <CardDescription>Next 14 days</CardDescription>
          </CardHeader>
          <CardContent>
            {bills.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing due in the next two weeks.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {bills.slice(0, 7).map((b, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{b.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {b.dueDate.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                        {b.bucketName ? ` · ${b.bucketName}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 font-medium">
                      {formatCurrency(b.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Latest income and expenses</CardDescription>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No transactions yet — add income or expenses to get started.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {recent.map((t) => (
                  <li
                    key={`${t.kind}-${t.id}`}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{t.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {t.bucketName}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge
                        variant={t.kind === "income" ? "success" : "secondary"}
                      >
                        {t.kind}
                      </Badge>
                      <span
                        className={
                          t.kind === "income"
                            ? "font-medium text-positive"
                            : "font-medium"
                        }
                      >
                        {t.kind === "income" ? "+" : "−"}
                        {formatCurrency(t.amount)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
