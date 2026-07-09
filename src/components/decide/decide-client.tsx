"use client";

import * as React from "react";
import {
  Ban,
  CheckCircle2,
  Clock,
  MoreHorizontal,
  Scale,
  SearchCheck,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  deleteDecisionEntry,
  evaluatePurchase,
  type DecisionFormInput,
} from "@/server/actions/decision";
import { formatCurrency } from "@/lib/format";

type Bucket = { id: string; name: string };
type HistoryRow = {
  id: string;
  purchaseName: string;
  cost: string;
  isRequired: boolean;
  expectedRoi: string | null;
  cashAvailable: string | null;
  recommendation: "buy_now" | "wait" | "cancel" | "find_cheaper";
  reasoning: string | null;
  createdAt: string;
};

const REC_META: Record<
  HistoryRow["recommendation"],
  { label: string; badge: "success" | "warning" | "danger" | "info"; icon: React.ElementType }
> = {
  buy_now: { label: "Buy now", badge: "success", icon: CheckCircle2 },
  wait: { label: "Wait", badge: "warning", icon: Clock },
  cancel: { label: "Skip it", badge: "danger", icon: Ban },
  find_cheaper: { label: "Find cheaper", badge: "info", icon: SearchCheck },
};

const NONE = "__none__";

export function DecideClient({
  buckets,
  cashAvailable,
  history,
}: {
  buckets: Bucket[];
  cashAvailable: number;
  history: HistoryRow[];
}) {
  const [form, setForm] = React.useState<DecisionFormInput>({
    purchaseName: "",
    cost: 0,
    bucketId: null,
    isRequired: false,
    expectedRoi: null,
  });
  const [error, setError] = React.useState<string | null>(null);
  const [verdict, setVerdict] = React.useState<{
    recommendation: HistoryRow["recommendation"];
    reasoning: string;
  } | null>(null);
  const [pending, startTransition] = React.useTransition();

  const submit = () => {
    setError(null);
    setVerdict(null);
    startTransition(async () => {
      const res = await evaluatePurchase(form);
      if (res.ok) {
        setVerdict({
          recommendation: res.recommendation,
          reasoning: res.reasoning,
        });
      } else {
        setError(res.error);
      }
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      await deleteDecisionEntry(id);
    });
  };

  const VerdictIcon = verdict ? REC_META[verdict.recommendation].icon : null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Scale className="size-6 text-primary" /> Can I afford this?
        </h1>
        <p className="text-sm text-muted-foreground">
          Cash available: {formatCurrency(cashAvailable)} (tracked income
          received minus tracked expenses)
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Describe the purchase</CardTitle>
            <CardDescription>
              The recommendation uses your real cash position and this
              month&apos;s cash flow.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="dec-name">Purchase name</Label>
              <Input
                id="dec-name"
                placeholder="e.g. Embroidery machine"
                value={form.purchaseName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, purchaseName: e.target.value }))
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="dec-cost">Cost ($)</Label>
                <Input
                  id="dec-cost"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.cost || ""}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, cost: Number(e.target.value) }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="dec-roi">Expected ROI (%)</Label>
                <Input
                  id="dec-roi"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="e.g. 200"
                  value={form.expectedRoi ?? ""}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      expectedRoi:
                        e.target.value === "" ? null : Number(e.target.value),
                    }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Business bucket</Label>
              <Select
                value={form.bucketId ?? NONE}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, bucketId: v === NONE ? null : v }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Optional" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Not assigned</SelectItem>
                  {buckets.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="dec-required"
                checked={form.isRequired}
                onCheckedChange={(v) =>
                  setForm((f) => ({ ...f, isRequired: v }))
                }
              />
              <Label htmlFor="dec-required">
                This purchase is required (not optional)
              </Label>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div>
              <Button onClick={submit} disabled={pending}>
                {pending ? "Analyzing…" : "Get recommendation"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card
          className={
            verdict
              ? "border-primary/40"
              : "border-dashed"
          }
        >
          <CardHeader>
            <CardTitle>Recommendation</CardTitle>
            <CardDescription>
              {verdict
                ? "Based on your current numbers"
                : "Fill out the form to get a verdict"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {verdict && VerdictIcon ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <VerdictIcon className="size-8 text-primary" />
                  <Badge
                    variant={REC_META[verdict.recommendation].badge}
                    className="px-3 py-1 text-sm"
                  >
                    {REC_META[verdict.recommendation].label}
                  </Badge>
                </div>
                <p className="text-sm leading-relaxed">{verdict.reasoning}</p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                The helper weighs the cost against your cash on hand, whether
                the purchase is required, expected ROI, and this month&apos;s
                cash flow — then tells you to buy now, wait, skip it, or find a
                cheaper option.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Past decisions</CardTitle>
          <CardDescription>Your last 25 evaluations</CardDescription>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No decisions evaluated yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Purchase</TableHead>
                  <TableHead>Cost</TableHead>
                  <TableHead>Required</TableHead>
                  <TableHead>ROI</TableHead>
                  <TableHead>Cash at time</TableHead>
                  <TableHead>Verdict</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell className="max-w-56 truncate font-medium">
                      {h.purchaseName}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatCurrency(h.cost)}
                    </TableCell>
                    <TableCell>
                      {h.isRequired ? (
                        <Badge variant="secondary">Required</Badge>
                      ) : (
                        <span className="text-muted-foreground">Optional</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {h.expectedRoi
                        ? `${parseFloat(h.expectedRoi).toFixed(0)}%`
                        : "—"}
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {h.cashAvailable ? formatCurrency(h.cashAvailable) : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={REC_META[h.recommendation].badge}>
                        {REC_META[h.recommendation].label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => remove(h.id)}
                          >
                            <Trash2 /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
