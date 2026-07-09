"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { monthlyReports } from "@/db/schema";
import { requireUser } from "@/server/user";
import { buildMonthlyReport } from "@/server/report-builder";

export async function saveMonthlyReport(month: string) {
  try {
    const userId = await requireUser();
    if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("Invalid month");

    const data = await buildMonthlyReport(userId, month);

    const existing = await db
      .select({ id: monthlyReports.id })
      .from(monthlyReports)
      .where(
        and(eq(monthlyReports.userId, userId), eq(monthlyReports.month, month))
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(monthlyReports)
        .set({ data, createdAt: new Date() })
        .where(eq(monthlyReports.id, existing[0].id));
    } else {
      await db.insert(monthlyReports).values({ userId, month, data });
    }

    revalidatePath("/reports");
    return { ok: true as const };
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Something went wrong",
    };
  }
}
