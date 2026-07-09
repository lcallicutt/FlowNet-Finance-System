import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { income } from "@/db/schema";
import { IncomeClient } from "@/components/income/income-client";
import { getBuckets, requireUser } from "@/server/user";

export const dynamic = "force-dynamic";

export default async function IncomePage() {
  const userId = await requireUser();
  const [rows, buckets] = await Promise.all([
    db
      .select()
      .from(income)
      .where(eq(income.userId, userId))
      .orderBy(desc(income.date), desc(income.createdAt)),
    getBuckets(userId),
  ]);

  return (
    <IncomeClient
      rows={rows.map((r) => ({
        id: r.id,
        date: r.date,
        bucketId: r.bucketId,
        source: r.source,
        amount: r.amount,
        paymentMethod: r.paymentMethod,
        category: r.category,
        notes: r.notes,
        status: r.status,
      }))}
      buckets={buckets.map((b) => ({ id: b.id, name: b.name }))}
    />
  );
}
