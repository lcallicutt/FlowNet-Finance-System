"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { requireUser } from "@/server/user";

const subscriptionSchema = z.object({
  serviceName: z.string().min(1, "Service name is required"),
  bucketId: z.string().uuid("Pick a business bucket"),
  monthlyCost: z.coerce.number().positive("Monthly cost must be positive"),
  billingDay: z.coerce.number().int().min(1).max(31),
  usageLevel: z.enum(["daily", "weekly", "rarely", "unused"]),
  recommendation: z.enum(["keep", "review", "cancel"]),
  active: z.boolean(),
  notes: z.string().optional(),
});

export type SubscriptionInput = z.infer<typeof subscriptionSchema>;

function revalidate() {
  revalidatePath("/dashboard");
  revalidatePath("/subscriptions");
  revalidatePath("/reports");
}

export async function createSubscription(input: SubscriptionInput) {
  try {
    const userId = await requireUser();
    const data = subscriptionSchema.parse(input);
    await db.insert(subscriptions).values({
      userId,
      bucketId: data.bucketId,
      serviceName: data.serviceName,
      monthlyCost: data.monthlyCost.toFixed(2),
      billingDay: data.billingDay,
      usageLevel: data.usageLevel,
      recommendation: data.recommendation,
      active: data.active,
      notes: data.notes || null,
    });
    revalidate();
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

export async function updateSubscription(id: string, input: SubscriptionInput) {
  try {
    const userId = await requireUser();
    const data = subscriptionSchema.parse(input);
    await db
      .update(subscriptions)
      .set({
        bucketId: data.bucketId,
        serviceName: data.serviceName,
        monthlyCost: data.monthlyCost.toFixed(2),
        billingDay: data.billingDay,
        usageLevel: data.usageLevel,
        recommendation: data.recommendation,
        active: data.active,
        notes: data.notes || null,
        updatedAt: new Date(),
      })
      .where(and(eq(subscriptions.id, id), eq(subscriptions.userId, userId)));
    revalidate();
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

export async function deleteSubscription(id: string) {
  try {
    const userId = await requireUser();
    await db
      .delete(subscriptions)
      .where(and(eq(subscriptions.id, id), eq(subscriptions.userId, userId)));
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
