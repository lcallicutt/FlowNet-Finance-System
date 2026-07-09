import { getDebtSummary } from "@/server/queries";
import { DebtsClient } from "@/components/debts/debts-client";
import { requireUser } from "@/server/user";

export const dynamic = "force-dynamic";

export default async function DebtsPage() {
  const userId = await requireUser();
  const summary = await getDebtSummary(userId);

  return (
    <DebtsClient
      rows={summary.debts.map((d) => ({
        id: d.id,
        name: d.name,
        type: d.type,
        balance: d.balance,
        originalBalance: d.originalBalance,
        interestRate: d.interestRate,
        minimumPayment: d.minimumPayment,
        dueDay: d.dueDay,
        strategy: d.strategy,
        notes: d.notes,
      }))}
      totals={{
        balance: summary.totalBalance,
        minimum: summary.totalMinimum,
        original: summary.totalOriginal,
      }}
    />
  );
}
