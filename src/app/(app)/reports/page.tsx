import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CreditCard,
  Percent,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { db } from "@/db";
import { monthlyReports } from "@/db/schema";
import { StatCard } from "@/components/dashboard/stat-card";
import { SaveReportButton } from "@/components/reports/save-report-button";
import { currentMonth, formatCurrency, lastMonths, monthLabel } from "@/lib/format";
import { buildMonthlyReport } from "@/server/report-builder";
import { requireUser } from "@/server/user";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const userId = await requireUser();
  const params = await searchParams;
  const month =
    params.month && /^\d{4}-\d{2}$/.test(params.month)
      ? params.month
      : currentMonth();

  const [report, saved] = await Promise.all([
    buildMonthlyReport(userId, month),
    db
      .select({
        id: monthlyReports.id,
        month: monthlyReports.month,
        createdAt: monthlyReports.createdAt,
      })
      .from(monthlyReports)
      .where(eq(monthlyReports.userId, userId))
      .orderBy(desc(monthlyReports.month))
      .limit(12),
  ]);

  const months = lastMonths(12).reverse();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <BarChart3 className="size-6 text-primary" /> Monthly Reports
          </h1>
          <p className="text-sm text-muted-foreground">
            {monthLabel(month)} financial summary
          </p>
        </div>
        <SaveReportButton month={month} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {months.map((m) => (
          <Link
            key={m}
            href={`/reports?month=${m}`}
            className={cn(
              "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
              m === month
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
          >
            {monthLabel(m).replace(" 20", " '")}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Monthly income"
          value={formatCurrency(report.totalIncome)}
          icon={ArrowUpRight}
          tone="positive"
        />
        <StatCard
          title="Monthly expenses"
          value={formatCurrency(report.totalExpenses)}
          icon={ArrowDownRight}
          tone="negative"
        />
        <StatCard
          title="Net cash flow"
          value={formatCurrency(report.netCashFlow)}
          icon={Scale}
          tone={report.netCashFlow >= 0 ? "positive" : "negative"}
        />
        <StatCard
          title="Tax-deductible expenses"
          value={formatCurrency(report.taxDeductible)}
          icon={Percent}
          tone="primary"
        />
        <StatCard
          title="Subscription total"
          value={formatCurrency(report.subscriptionTotal)}
          sub="Active subscriptions / month"
          icon={RefreshCw}
        />
        <StatCard
          title="Debt payments (minimums)"
          value={formatCurrency(report.debtMinimumPayments)}
          sub={`${formatCurrency(report.debtBalance)} total balance`}
          icon={CreditCard}
        />
        <StatCard
          title="Business spending"
          value={formatCurrency(report.businessSpending)}
          icon={Wallet}
        />
        <StatCard
          title="Personal spending"
          value={formatCurrency(report.personalSpending)}
          icon={Wallet}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profit by business</CardTitle>
          <CardDescription>{monthLabel(month)}</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Business</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Expenses</TableHead>
                <TableHead className="text-right">Profit / loss</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.profitByBucket.map((b) => (
                <TableRow key={b.name}>
                  <TableCell className="font-medium">{b.name}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(b.revenue)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(b.expenses)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right font-medium tabular-nums",
                      b.profit >= 0 ? "text-positive" : "text-negative"
                    )}
                  >
                    {formatCurrency(b.profit)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Saved snapshots</CardTitle>
          <CardDescription>
            Reports you&apos;ve saved for your records
          </CardDescription>
        </CardHeader>
        <CardContent>
          {saved.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No snapshots saved yet — use “Save snapshot” to lock in a
              month&apos;s numbers.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {saved.map((s) => (
                <Link key={s.id} href={`/reports?month=${s.month}`}>
                  <Badge variant="outline" className="px-3 py-1">
                    {monthLabel(s.month)} · saved{" "}
                    {s.createdAt.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
