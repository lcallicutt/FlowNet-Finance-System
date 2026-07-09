import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { documents, expenses } from "@/db/schema";
import { DocumentsClient } from "@/components/documents/documents-client";
import { requireUser } from "@/server/user";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const userId = await requireUser();
  const [docs, expenseRows] = await Promise.all([
    db
      .select()
      .from(documents)
      .where(eq(documents.userId, userId))
      .orderBy(desc(documents.uploadedAt)),
    db
      .select({
        id: expenses.id,
        vendor: expenses.vendor,
        date: expenses.date,
        amount: expenses.amount,
      })
      .from(expenses)
      .where(eq(expenses.userId, userId))
      .orderBy(desc(expenses.date))
      .limit(200),
  ]);

  return (
    <DocumentsClient
      docs={docs.map((d) => ({
        id: d.id,
        name: d.name,
        url: d.url,
        type: d.type,
        sizeBytes: d.sizeBytes,
        expenseId: d.expenseId,
        uploadedAt: d.uploadedAt.toISOString(),
      }))}
      expenseOptions={expenseRows.map((e) => ({
        id: e.id,
        label: `${e.vendor} · ${e.date} · $${e.amount}`,
      }))}
      uploadsEnabled={Boolean(process.env.UPLOADTHING_TOKEN)}
    />
  );
}
