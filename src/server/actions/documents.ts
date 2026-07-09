"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { documents, expenses } from "@/db/schema";
import { requireUser } from "@/server/user";

const documentSchema = z.object({
  name: z.string().min(1, "Name is required"),
  url: z.string().url("A valid file URL is required"),
  type: z.enum(["receipt", "invoice", "statement", "tax_document", "other"]),
  sizeBytes: z.number().int().optional(),
  expenseId: z.string().uuid().optional().nullable(),
});

export type DocumentInput = z.infer<typeof documentSchema>;

function revalidate() {
  revalidatePath("/documents");
  revalidatePath("/expenses");
}

export async function createDocument(input: DocumentInput) {
  try {
    const userId = await requireUser();
    const data = documentSchema.parse(input);
    const [doc] = await db
      .insert(documents)
      .values({
        userId,
        name: data.name,
        url: data.url,
        type: data.type,
        sizeBytes: data.sizeBytes ?? null,
        expenseId: data.expenseId || null,
      })
      .returning();

    // If attached to an expense as a receipt, mirror the URL onto the expense
    if (data.expenseId && data.type === "receipt") {
      await db
        .update(expenses)
        .set({ receiptUrl: data.url })
        .where(and(eq(expenses.id, data.expenseId), eq(expenses.userId, userId)));
    }
    revalidate();
    return { ok: true as const, id: doc.id };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

export async function attachDocumentToExpense(
  documentId: string,
  expenseId: string | null
) {
  try {
    const userId = await requireUser();
    await db
      .update(documents)
      .set({ expenseId })
      .where(and(eq(documents.id, documentId), eq(documents.userId, userId)));
    revalidate();
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, error: errorMessage(e) };
  }
}

export async function deleteDocument(id: string) {
  try {
    const userId = await requireUser();
    await db
      .delete(documents)
      .where(and(eq(documents.id, id), eq(documents.userId, userId)));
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
