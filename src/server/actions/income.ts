"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { income } from "@/db/schema";
import { requireUser } from "@/server/user";

const incomeSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date is required"),
  bucketId: z.string().uuid("Pick a business bucket"),
  source: z.string().min(1, "Source is required"),
  amount: z.coerce.number().positive("Amount must be positive"),
  paymentMethod: z.string().optional(),
  category: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(["pending", "received", "overdue"]),
});

export type IncomeInput = z.infer<typeof incomeSchema>;

function revalidate() {
  revalidatePath("/dashboard");
  revalidatePath("/income");
  revalidatePath("/buckets");
  revalidatePath("/reports");
}

export async function createIncome(input: IncomeInput) {
  try {
    const userId = await requireUser();
    const data = incomeSchema.parse(input);
    await db.insert(income).values({
      userId,
      bucketId: data.bucketId,
      date: data.date,
      source: data.source,
      amount: data.amount.toFixed(2),
      paymentMethod: data.paymentMethod || null,
      category: data.category || null,
      notes: data.notes || null,
      status: data.status,
    });
    revalidate();
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

export async function updateIncome(id: string, input: IncomeInput) {
  try {
    const userId = await requireUser();
    const data = incomeSchema.parse(input);
    await db
      .update(income)
      .set({
        bucketId: data.bucketId,
        date: data.date,
        source: data.source,
        amount: data.amount.toFixed(2),
        paymentMethod: data.paymentMethod || null,
        category: data.category || null,
        notes: data.notes || null,
        status: data.status,
        updatedAt: new Date(),
      })
      .where(and(eq(income.id, id), eq(income.userId, userId)));
    revalidate();
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

export async function deleteIncome(id: string) {
  try {
    const userId = await requireUser();
    await db
      .delete(income)
      .where(and(eq(income.id, id), eq(income.userId, userId)));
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
