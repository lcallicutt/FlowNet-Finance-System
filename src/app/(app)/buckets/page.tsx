import Link from "next/link";
import { Briefcase, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BucketChart } from "@/components/charts/bucket-chart";
import { currentMonth, formatCurrency, monthLabel } from "@/lib/format";
import {
  getBucketPerformance,
  getTopExpenseCategories,
} from "@/server/queries";
import { requireUser } from "@/server/user";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BucketsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const userId = await requireUser();
  const { range } = await searchParams;
  const useMonth = range !== "all";
  const month = currentMonth();

  const [perf, topCategories] = await Promise.all([
    getBucketPerformance(userId, useMonth ? month : undefined),
    getTopExpenseCategories(userId, useMonth ? month : undefined),
  ]);

  const businesses = perf.filter((b) => !b.isPersonal);
  const best = [...businesses].sort((a, b) => b.profit - a.profit)[0];
  const totalRevenue = businesses.reduce((s, b) => s + b.revenue, 0);
  const totalProfit = businesses.reduce((s, b) => s + b.profit, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Briefcase className="size-6 text-primary" /> Business Buckets
          </h1>
          <p className="text-sm text-muted-foreground">
            {useMonth ? monthLabel(month) : "All time"} ·{" "}
            {formatCurrency(totalRevenue)} revenue ·{" "}
            {formatCurrency(totalProfit)} profit across businesses
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            asChild
            size="sm"
            variant={useMonth ? "default" : "outline"}
          >
            <Link href="/buckets">This month</Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant={!useMonth ? "default" : "outline"}
          >
            <Link href="/buckets?range=all">All time</Link>
          </Button>
        </div>
      </div>

      {best && (best.revenue > 0 || best.expenses > 0) && (
        <Card className="border-primary/40 bg-accent/40">
          <CardContent className="flex items-center gap-4">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Trophy className="size-5" />
            </span>
            <div>
              <p className="font-semibold">
                Best performer: {best.name}
              </p>
              <p className="text-sm text-muted-foreground">
                {formatCurrency(best.profit)} profit
                {best.roi != null && ` · ${best.roi.toFixed(0)}% ROI`} —{" "}
                {useMonth ? "this month" : "all time"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {perf.map((b) => (
          <Card key={b.bucketId} className="py-5">
            <CardContent className="flex flex-col gap-3 px-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: b.color }}
                  />
                  <span className="font-semibold">{b.name}</span>
                </div>
                {b.isPersonal ? (
                  <Badge variant="secondary">Personal</Badge>
                ) : b.profit >= 0 ? (
                  <Badge variant="success">Profitable</Badge>
                ) : (
                  <Badge variant="danger">Losing money</Badge>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Revenue</p>
                  <p className="font-medium tabular-nums">
                    {formatCurrency(b.revenue)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Expenses</p>
                  <p className="font-medium tabular-nums">
                    {formatCurrency(b.expenses)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    {b.isPersonal ? "Net" : "Profit"}
                  </p>
                  <p
                    className={cn(
                      "font-medium tabular-nums",
                      b.profit >= 0 ? "text-positive" : "text-negative"
                    )}
                  >
                    {formatCurrency(b.profit)}
                  </p>
                </div>
              </div>
              {!b.isPersonal && (
                <p className="text-xs text-muted-foreground">
                  ROI:{" "}
                  {b.roi != null
                    ? `${b.roi.toFixed(0)}% return on expenses`
                    : "no expenses recorded"}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Revenue vs expenses by business</CardTitle>
            <CardDescription>
              {useMonth ? monthLabel(month) : "All time"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BucketChart
              data={perf.map((b) => ({
                name: b.name,
                revenue: b.revenue,
                expenses: b.expenses,
                profit: b.profit,
              }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top expense categories</CardTitle>
            <CardDescription>Where the money goes</CardDescription>
          </CardHeader>
          <CardContent>
            {topCategories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No expenses yet.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {topCategories.map((c, i) => (
                  <li
                    key={c.category}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <span className="flex size-5 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                        {i + 1}
                      </span>
                      {c.category}
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatCurrency(c.total)}
                    </span>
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
