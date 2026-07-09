"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { csvImports, expenses, income } from "@/db/schema";
import { requireUser } from "@/server/user";

const rowSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  description: z.string().min(1),
  amount: z.number(),
  category: z.string().optional(),
  account: z.string().optional(),
  bucketId: z.string().uuid(),
  kind: z.enum(["income", "expense"]),
});

const importSchema = z.object({
  fileName: z.string().min(1),
  mapping: z.record(z.string(), z.string()),
  rows: z.array(rowSchema).min(1, "No valid rows to import"),
  skippedCount: z.number().int().min(0),
});

export type CsvRowInput = z.infer<typeof rowSchema>;
export type CsvImportInput = z.infer<typeof importSchema>;

export async function importCsv(input: CsvImportInput) {
  try {
    const userId = await requireUser();
    const data = importSchema.parse(input);

    const incomeRows = data.rows.filter((r) => r.kind === "income");
    const expenseRows = data.rows.filter((r) => r.kind === "expense");

    if (incomeRows.length > 0) {
      await db.insert(income).values(
        incomeRows.map((r) => ({
          userId,
          bucketId: r.bucketId,
          date: r.date,
          source: r.description,
          amount: Math.abs(r.amount).toFixed(2),
          paymentMethod: r.account || null,
          category: r.category || "Imported",
          status: "received" as const,
          notes: `Imported from ${data.fileName}`,
        }))
      );
    }

    if (expenseRows.length > 0) {
      await db.insert(expenses).values(
        expenseRows.map((r) => ({
          userId,
          bucketId: r.bucketId,
          date: r.date,
          vendor: r.description,
          amount: Math.abs(r.amount).toFixed(2),
          category: r.category || "Imported",
          paymentAccount: r.account || null,
          taxDeductible: false,
          notes: `Imported from ${data.fileName}`,
        }))
      );
    }

    await db.insert(csvImports).values({
      userId,
      fileName: data.fileName,
      rowCount: data.rows.length + data.skippedCount,
      importedCount: data.rows.length,
      skippedCount: data.skippedCount,
      mapping: data.mapping,
      status: "completed",
    });

    revalidatePath("/dashboard");
    revalidatePath("/income");
    revalidatePath("/expenses");
    revalidatePath("/import");
    revalidatePath("/buckets");
    revalidatePath("/reports");
    return {
      ok: true as const,
      imported: data.rows.length,
      incomeCount: incomeRows.length,
      expenseCount: expenseRows.length,
    };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

function errorMessage(e: unknown) {
  if (e instanceof z.ZodError) return e.issues[0]?.message ?? "Invalid input";
  if (e instanceof Error) return e.message;
  return "Something went wrong";
}
