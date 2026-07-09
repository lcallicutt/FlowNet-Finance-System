"use client";

import * as React from "react";
import {
  CreditCard,
  MoreHorizontal,
  Pencil,
  Plus,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  createDebt,
  deleteDebt,
  updateDebt,
  type DebtInput,
} from "@/server/actions/debts";
import { formatCurrency } from "@/lib/format";

type Row = {
  id: string;
  name: string;
  type:
    | "credit_card"
    | "loan"
    | "student_loan"
    | "consolidation_loan"
    | "auto_loan"
    | "other";
  balance: string;
  originalBalance: string | null;
  interestRate: string;
  minimumPayment: string;
  dueDay: number;
  strategy: "snowball" | "avalanche";
  notes: string | null;
};

const TYPE_LABEL: Record<Row["type"], string> = {
  credit_card: "Credit card",
  loan: "Loan",
  student_loan: "Student loan",
  consolidation_loan: "Consolidation loan",
  auto_loan: "Auto loan",
  other: "Other",
};

const emptyForm = (): DebtInput => ({
  name: "",
  type: "credit_card",
  balance: 0,
  originalBalance: undefined,
  interestRate: 0,
  minimumPayment: 0,
  dueDay: 1,
  strategy: "avalanche",
  notes: "",
});

export function DebtsClient({
  rows,
  totals,
}: {
  rows: Row[];
  totals: { balance: number; minimum: number; original: number };
}) {
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Row | null>(null);
  const [form, setForm] = React.useState<DebtInput>(emptyForm);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  const paidOff =
    totals.original > 0
      ? Math.max(0, ((totals.original - totals.balance) / totals.original) * 100)
      : 0;

  // Sort by the dominant strategy: avalanche = highest APR first, snowball = smallest balance first
  const avalancheCount = rows.filter((r) => r.strategy === "avalanche").length;
  const useAvalanche = avalancheCount >= rows.length / 2;
  const sorted = [...rows].sort((a, b) =>
    useAvalanche
      ? parseFloat(b.interestRate) - parseFloat(a.interestRate)
      : parseFloat(a.balance) - parseFloat(b.balance)
  );

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm());
    setError(null);
    setOpen(true);
  };

  const openEdit = (row: Row) => {
    setEditing(row);
    setForm({
      name: row.name,
      type: row.type,
      balance: parseFloat(row.balance),
      originalBalance: row.originalBalance
        ? parseFloat(row.originalBalance)
        : undefined,
      interestRate: parseFloat(row.interestRate),
      minimumPayment: parseFloat(row.minimumPayment),
      dueDay: row.dueDay,
      strategy: row.strategy,
      notes: row.notes ?? "",
    });
    setError(null);
    setOpen(true);
  };

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const res = editing
        ? await updateDebt(editing.id, form)
        : await createDebt(form);
      if (res.ok) setOpen(false);
      else setError(res.error);
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      await deleteDebt(id);
    });
  };

  const set = <K extends keyof DebtInput>(key: K, value: DebtInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <CreditCard className="size-6 text-primary" /> Debt
          </h1>
          <p className="text-sm text-muted-foreground">
            {formatCurrency(totals.balance)} remaining ·{" "}
            {formatCurrency(totals.minimum)}/month in minimums
          </p>
        </div>
        <Button size="sm" onClick={openAdd}>
          <Plus className="size-4" /> Add debt
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payoff progress</CardTitle>
          <CardDescription>
            {paidOff.toFixed(0)}% of original balances paid off — next target:{" "}
            {sorted[0]
              ? `${sorted[0].name} (${useAvalanche ? `${sorted[0].interestRate}% APR` : formatCurrency(sorted[0].balance)})`
              : "add a debt to get a plan"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Progress value={paidOff} />
          <div className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>{formatCurrency(totals.original - totals.balance)} paid</span>
            <span>{formatCurrency(totals.balance)} to go</span>
          </div>
        </CardContent>
      </Card>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Payoff order</TableHead>
              <TableHead>Debt</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>APR</TableHead>
              <TableHead>Min payment</TableHead>
              <TableHead>Due day</TableHead>
              <TableHead>Strategy</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={9}
                  className="py-10 text-center text-muted-foreground"
                >
                  No debts tracked. Lucky you — or add them to build a payoff
                  plan.
                </TableCell>
              </TableRow>
            )}
            {sorted.map((r, i) => (
              <TableRow key={r.id}>
                <TableCell>
                  <Badge variant={i === 0 ? "default" : "secondary"}>
                    #{i + 1}
                  </Badge>
                </TableCell>
                <TableCell className="max-w-56 truncate font-medium">
                  {r.name}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {TYPE_LABEL[r.type]}
                </TableCell>
                <TableCell className="tabular-nums">
                  {parseFloat(r.interestRate).toFixed(2)}%
                </TableCell>
                <TableCell className="tabular-nums">
                  {formatCurrency(r.minimumPayment)}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  Day {r.dueDay}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{r.strategy}</Badge>
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {formatCurrency(r.balance)}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-8">
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEdit(r)}>
                        <Pencil /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => remove(r.id)}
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
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit debt" : "Add debt"}</DialogTitle>
            <DialogDescription>
              Track a balance and pick your payoff strategy.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="debt-name">Debt name</Label>
              <Input
                id="debt-name"
                placeholder="e.g. Chase Ink Business"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Type</Label>
              <Select
                value={form.type}
                onValueChange={(v) => set("type", v as DebtInput["type"])}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="credit_card">Credit card</SelectItem>
                  <SelectItem value="loan">Loan</SelectItem>
                  <SelectItem value="student_loan">Student loan</SelectItem>
                  <SelectItem value="consolidation_loan">
                    Consolidation loan
                  </SelectItem>
                  <SelectItem value="auto_loan">Auto loan</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Payoff strategy</Label>
              <Select
                value={form.strategy}
                onValueChange={(v) =>
                  set("strategy", v as DebtInput["strategy"])
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="avalanche">
                    Avalanche (highest APR first)
                  </SelectItem>
                  <SelectItem value="snowball">
                    Snowball (smallest balance first)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="debt-balance">Current balance ($)</Label>
              <Input
                id="debt-balance"
                type="number"
                min="0"
                step="0.01"
                value={form.balance || ""}
                onChange={(e) => set("balance", Number(e.target.value))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="debt-original">Original balance ($)</Label>
              <Input
                id="debt-original"
                type="number"
                min="0"
                step="0.01"
                value={form.originalBalance ?? ""}
                onChange={(e) =>
                  set(
                    "originalBalance",
                    e.target.value === "" ? undefined : Number(e.target.value)
                  )
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="debt-rate">Interest rate (% APR)</Label>
              <Input
                id="debt-rate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={form.interestRate || ""}
                onChange={(e) => set("interestRate", Number(e.target.value))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="debt-min">Minimum payment ($)</Label>
              <Input
                id="debt-min"
                type="number"
                min="0"
                step="0.01"
                value={form.minimumPayment || ""}
                onChange={(e) => set("minimumPayment", Number(e.target.value))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="debt-due">Due day (1–31)</Label>
              <Input
                id="debt-due"
                type="number"
                min="1"
                max="31"
                value={form.dueDay}
                onChange={(e) => set("dueDay", Number(e.target.value))}
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="debt-notes">Notes</Label>
              <Textarea
                id="debt-notes"
                value={form.notes ?? ""}
                onChange={(e) => set("notes", e.target.value)}
              />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={pending}>
              {pending ? "Saving…" : editing ? "Save changes" : "Add debt"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
