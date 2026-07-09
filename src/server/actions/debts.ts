"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { debts } from "@/db/schema";
import { requireUser } from "@/server/user";

const debtSchema = z.object({
  name: z.string().min(1, "Debt name is required"),
  type: z.enum([
    "credit_card",
    "loan",
    "student_loan",
    "consolidation_loan",
    "auto_loan",
    "other",
  ]),
  balance: z.coerce.number().min(0),
  originalBalance: z.coerce.number().min(0).optional(),
  interestRate: z.coerce.number().min(0).max(100),
  minimumPayment: z.coerce.number().min(0),
  dueDay: z.coerce.number().int().min(1).max(31),
  strategy: z.enum(["snowball", "avalanche"]),
  notes: z.string().optional(),
});

export type DebtInput = z.infer<typeof debtSchema>;

function revalidate() {
  revalidatePath("/dashboard");
  revalidatePath("/debts");
  revalidatePath("/reports");
}

export async function createDebt(input: DebtInput) {
  try {
    const userId = await requireUser();
    const data = debtSchema.parse(input);
    await db.insert(debts).values({
      userId,
      name: data.name,
      type: data.type,
      balance: data.balance.toFixed(2),
      originalBalance:
        data.originalBalance != null ? data.originalBalance.toFixed(2) : null,
      interestRate: data.interestRate.toFixed(2),
      minimumPayment: data.minimumPayment.toFixed(2),
      dueDay: data.dueDay,
      strategy: data.strategy,
      notes: data.notes || null,
    });
    revalidate();
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

export async function updateDebt(id: string, input: DebtInput) {
  try {
    const userId = await requireUser();
    const data = debtSchema.parse(input);
    await db
      .update(debts)
      .set({
        name: data.name,
        type: data.type,
        balance: data.balance.toFixed(2),
        originalBalance:
          data.originalBalance != null ? data.originalBalance.toFixed(2) : null,
        interestRate: data.interestRate.toFixed(2),
        minimumPayment: data.minimumPayment.toFixed(2),
        dueDay: data.dueDay,
        strategy: data.strategy,
        notes: data.notes || null,
        updatedAt: new Date(),
      })
      .where(and(eq(debts.id, id), eq(debts.userId, userId)));
    revalidate();
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

export async function deleteDebt(id: string) {
  try {
    const userId = await requireUser();
    await db.delete(debts).where(and(eq(debts.id, id), eq(debts.userId, userId)));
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
