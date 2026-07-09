import { type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  title,
  value,
  sub,
  icon: Icon,
  tone = "neutral",
}: {
  title: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
  tone?: "neutral" | "positive" | "negative" | "primary";
}) {
  return (
    <Card className="py-4">
      <CardContent className="flex items-start justify-between gap-3 px-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <p
            className={cn(
              "mt-1 truncate text-2xl font-semibold tracking-tight",
              tone === "positive" && "text-positive",
              tone === "negative" && "text-negative",
              tone === "primary" && "text-primary"
            )}
          >
            {value}
          </p>
          {sub && (
            <p className="mt-1 truncate text-xs text-muted-foreground">{sub}</p>
          )}
        </div>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            tone === "positive" && "bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400",
            tone === "negative" && "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400",
            tone === "primary" && "bg-accent text-primary",
            tone === "neutral" && "bg-muted text-muted-foreground"
          )}
        >
          <Icon className="size-4" />
        </span>
      </CardContent>
    </Card>
  );
}
