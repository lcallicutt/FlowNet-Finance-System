import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { expenses } from "@/db/schema";
import { ExpensesClient } from "@/components/expenses/expenses-client";
import { getBuckets, requireUser } from "@/server/user";

export const dynamic = "force-dynamic";

export default async function ExpensesPage() {
  const userId = await requireUser();
  const [rows, buckets] = await Promise.all([
    db
      .select()
      .from(expenses)
      .where(eq(expenses.userId, userId))
      .orderBy(desc(expenses.date), desc(expenses.createdAt)),
    getBuckets(userId),
  ]);

  return (
    <ExpensesClient
      rows={rows.map((r) => ({
        id: r.id,
        date: r.date,
        bucketId: r.bucketId,
        vendor: r.vendor,
        amount: r.amount,
        category: r.category,
        paymentAccount: r.paymentAccount,
        taxDeductible: r.taxDeductible,
        receiptUrl: r.receiptUrl,
        notes: r.notes,
      }))}
      buckets={buckets.map((b) => ({ id: b.id, name: b.name }))}
      uploadsEnabled={Boolean(process.env.UPLOADTHING_TOKEN)}
    />
  );
}
