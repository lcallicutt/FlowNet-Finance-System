import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { csvImports } from "@/db/schema";
import { ImportClient } from "@/components/import/import-client";
import { getBuckets, requireUser } from "@/server/user";

export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const userId = await requireUser();
  const [history, buckets] = await Promise.all([
    db
      .select()
      .from(csvImports)
      .where(eq(csvImports.userId, userId))
      .orderBy(desc(csvImports.createdAt))
      .limit(20),
    getBuckets(userId),
  ]);

  return (
    <ImportClient
      buckets={buckets.map((b) => ({ id: b.id, name: b.name }))}
      history={history.map((h) => ({
        id: h.id,
        fileName: h.fileName,
        rowCount: h.rowCount,
        importedCount: h.importedCount,
        skippedCount: h.skippedCount,
        createdAt: h.createdAt.toISOString(),
      }))}
    />
  );
}
