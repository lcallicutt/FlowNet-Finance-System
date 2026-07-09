"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { expenses } from "@/db/schema";
import { requireUser } from "@/server/user";

const expenseSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date is required"),
  bucketId: z.string().uuid("Pick a business bucket"),
  vendor: z.string().min(1, "Vendor is required"),
  amount: z.coerce.number().positive("Amount must be positive"),
  category: z.string().optional(),
  paymentAccount: z.string().optional(),
  taxDeductible: z.boolean(),
  receiptUrl: z.string().optional(),
  notes: z.string().optional(),
});

export type ExpenseInput = z.infer<typeof expenseSchema>;

function revalidate() {
  revalidatePath("/dashboard");
  revalidatePath("/expenses");
  revalidatePath("/buckets");
  revalidatePath("/reports");
  revalidatePath("/documents");
}

export async function createExpense(input: ExpenseInput) {
  try {
    const userId = await requireUser();
    const data = expenseSchema.parse(input);
    await db.insert(expenses).values({
      userId,
      bucketId: data.bucketId,
      date: data.date,
      vendor: data.vendor,
      amount: data.amount.toFixed(2),
      category: data.category || null,
      paymentAccount: data.paymentAccount || null,
      taxDeductible: data.taxDeductible,
      receiptUrl: data.receiptUrl || null,
      notes: data.notes || null,
    });
    revalidate();
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

export async function updateExpense(id: string, input: ExpenseInput) {
  try {
    const userId = await requireUser();
    const data = expenseSchema.parse(input);
    await db
      .update(expenses)
      .set({
        bucketId: data.bucketId,
        date: data.date,
        vendor: data.vendor,
        amount: data.amount.toFixed(2),
        category: data.category || null,
        paymentAccount: data.paymentAccount || null,
        taxDeductible: data.taxDeductible,
        receiptUrl: data.receiptUrl || null,
        notes: data.notes || null,
        updatedAt: new Date(),
      })
      .where(and(eq(expenses.id, id), eq(expenses.userId, userId)));
    revalidate();
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

export async function deleteExpense(id: string) {
  try {
    const userId = await requireUser();
    await db
      .delete(expenses)
      .where(and(eq(expenses.id, id), eq(expenses.userId, userId)));
    revalidate();
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

function errorMessage(e: unknown) {
  if (e instanceof z.ZodError) return e.issues[0]?.message ?? "Invalid input";
  if (e instanceof Error) return e.message;
  return "Something went wrong";
}
