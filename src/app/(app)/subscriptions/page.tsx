import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { SubscriptionsClient } from "@/components/subscriptions/subscriptions-client";
import { getBuckets, requireUser } from "@/server/user";

export const dynamic = "force-dynamic";

export default async function SubscriptionsPage() {
  const userId = await requireUser();
  const [rows, buckets] = await Promise.all([
    db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .orderBy(desc(subscriptions.monthlyCost)),
    getBuckets(userId),
  ]);

  return (
    <SubscriptionsClient
      rows={rows.map((r) => ({
        id: r.id,
        serviceName: r.serviceName,
        bucketId: r.bucketId,
        monthlyCost: r.monthlyCost,
        billingDay: r.billingDay,
        usageLevel: r.usageLevel,
        recommendation: r.recommendation,
        active: r.active,
        notes: r.notes,
      }))}
      buckets={buckets.map((b) => ({ id: b.id, name: b.name }))}
    />
  );
}
