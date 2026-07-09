"use client";

import * as React from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveMonthlyReport } from "@/server/actions/reports";

export function SaveReportButton({ month }: { month: string }) {
  const [pending, startTransition] = React.useTransition();
  const [saved, setSaved] = React.useState(false);

  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await saveMonthlyReport(month);
          if (res.ok) {
            setSaved(true);
            setTimeout(() => setSaved(false), 2500);
          }
        })
      }
    >
      <Save className="size-4" />
      {pending ? "Saving…" : saved ? "Saved!" : "Save snapshot"}
    </Button>
  );
}
