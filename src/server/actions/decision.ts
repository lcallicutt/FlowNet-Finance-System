"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { decisionHelperEntries } from "@/db/schema";
import { decide } from "@/lib/finance";
import { getCashAvailable, getMonthTotals } from "@/server/queries";
import { requireUser } from "@/server/user";
import { currentMonth } from "@/lib/format";

const decisionSchema = z.object({
  purchaseName: z.string().min(1, "Purchase name is required"),
  cost: z.coerce.number().positive("Cost must be positive"),
  bucketId: z.string().uuid().optional().nullable(),
  isRequired: z.boolean(),
  expectedRoi: z.coerce.number().min(0).optional().nullable(),
});

export type DecisionFormInput = z.infer<typeof decisionSchema>;

export async function evaluatePurchase(input: DecisionFormInput) {
  try {
    const userId = await requireUser();
    const data = decisionSchema.parse(input);

    const cashAvailable = await getCashAvailable(userId);
    const { netCashFlow } = await getMonthTotals(userId, currentMonth());

    const result = decide({
      cost: data.cost,
      isRequired: data.isRequired,
      expectedRoiPercent: data.expectedRoi ?? null,
      cashAvailable,
      netCashFlow,
    });

    const [entry] = await db
      .insert(decisionHelperEntries)
      .values({
        userId,
        bucketId: data.bucketId || null,
        purchaseName: data.purchaseName,
        cost: data.cost.toFixed(2),
        isRequired: data.isRequired,
        expectedRoi: data.expectedRoi != null ? data.expectedRoi.toFixed(2) : null,
        cashAvailable: cashAvailable.toFixed(2),
        recommendation: result.recommendation,
        reasoning: result.reasoning,
      })
      .returning();

    revalidatePath("/decide");
    return {
      ok: true as const,
      recommendation: result.recommendation,
      reasoning: result.reasoning,
      cashAvailable,
      entryId: entry.id,
    };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

export async function deleteDecisionEntry(id: string) {
  try {
    const userId = await requireUser();
    await db
      .delete(decisionHelperEntries)
      .where(
        and(
          eq(decisionHelperEntries.id, id),
          eq(decisionHelperEntries.userId, userId)
        )
      );
    revalidatePath("/decide");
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
