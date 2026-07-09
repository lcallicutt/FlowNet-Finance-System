import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { decisionHelperEntries } from "@/db/schema";
import { DecideClient } from "@/components/decide/decide-client";
import { getCashAvailable } from "@/server/queries";
import { getBuckets, requireUser } from "@/server/user";

export const dynamic = "force-dynamic";

export default async function DecidePage() {
  const userId = await requireUser();
  const [entries, buckets, cashAvailable] = await Promise.all([
    db
      .select()
      .from(decisionHelperEntries)
      .where(eq(decisionHelperEntries.userId, userId))
      .orderBy(desc(decisionHelperEntries.createdAt))
      .limit(25),
    getBuckets(userId),
    getCashAvailable(userId),
  ]);

  return (
    <DecideClient
      buckets={buckets.map((b) => ({ id: b.id, name: b.name }))}
      cashAvailable={cashAvailable}
      history={entries.map((e) => ({
        id: e.id,
        purchaseName: e.purchaseName,
        cost: e.cost,
        isRequired: e.isRequired,
        expectedRoi: e.expectedRoi,
        cashAvailable: e.cashAvailable,
        recommendation: e.recommendation,
        reasoning: e.reasoning,
        createdAt: e.createdAt.toISOString(),
      }))}
    />
  );
}
