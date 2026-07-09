import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { businessBuckets, users, DEFAULT_BUCKETS } from "@/db/schema";

/**
 * Returns the signed-in Clerk user id, creating the local user row and the
 * six default business buckets on first visit.
 */
export async function requireUser(): Promise<string> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (existing.length === 0) {
    const cu = await currentUser();
    await db
      .insert(users)
      .values({
        id: userId,
        email: cu?.primaryEmailAddress?.emailAddress ?? null,
        name: cu ? [cu.firstName, cu.lastName].filter(Boolean).join(" ") : null,
      })
      .onConflictDoNothing();
    await db
      .insert(businessBuckets)
      .values(DEFAULT_BUCKETS.map((b) => ({ ...b, userId })))
      .onConflictDoNothing();
  }

  return userId;
}

export async function getBuckets(userId: string) {
  return db
    .select()
    .from(businessBuckets)
    .where(eq(businessBuckets.userId, userId))
    .orderBy(businessBuckets.createdAt);
}
