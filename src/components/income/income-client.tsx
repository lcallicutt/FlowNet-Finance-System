"use client";

import * as React from "react";
import { MoreHorizontal, Pencil, Plus, Trash2, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  createIncome,
  deleteIncome,
  updateIncome,
  type IncomeInput,
} from "@/server/actions/income";
import { formatCurrency, formatDate } from "@/lib/format";

type Bucket = { id: string; name: string };
type Row = {
  id: string;
  date: string;
  bucketId: string;
  source: string;
  amount: string;
  paymentMethod: string | null;
  category: string | null;
  notes: string | null;
  status: "pending" | "received" | "overdue";
};

const STATUS_BADGE: Record<Row["status"], "success" | "warning" | "danger"> = {
  received: "success",
  pending: "warning",
  overdue: "danger",
};

const emptyForm = (buckets: Bucket[]): IncomeInput => ({
  date: new Date().toISOString().slice(0, 10),
  bucketId: buckets[0]?.id ?? "",
  source: "",
  amount: 0,
  paymentMethod: "",
  category: "",
  notes: "",
  status: "received",
});

export function IncomeClient({
  rows,
  buckets,
}: {
  rows: Row[];
  buckets: Bucket[];
}) {
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Row | null>(null);
  const [form, setForm] = React.useState<IncomeInput>(() => emptyForm(buckets));
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const [bucketFilter, setBucketFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");

  const bucketName = (id: string) =>
    buckets.find((b) => b.id === id)?.name ?? "—";

  const filtered = rows.filter(
    (r) =>
      (bucketFilter === "all" || r.bucketId === bucketFilter) &&
      (statusFilter === "all" || r.status === statusFilter)
  );
  const filteredTotal = filtered.reduce((s, r) => s + parseFloat(r.amount), 0);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm(buckets));
    setError(null);
    setOpen(true);
  };

  const openEdit = (row: Row) => {
    setEditing(row);
    setForm({
      date: row.date,
      bucketId: row.bucketId,
      source: row.source,
      amount: parseFloat(row.amount),
      paymentMethod: row.paymentMethod ?? "",
      category: row.category ?? "",
      notes: row.notes ?? "",
      status: row.status,
    });
    setError(null);
    setOpen(true);
  };

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const res = editing
        ? await updateIncome(editing.id, form)
        : await createIncome(form);
      if (res.ok) setOpen(false);
      else setError(res.error);
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      await deleteIncome(id);
    });
  };

  const set = <K extends keyof IncomeInput>(key: K, value: IncomeInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <TrendingUp className="size-6 text-primary" /> Income
          </h1>
          <p className="text-sm text-muted-foreground">
            {filtered.length} entries · {formatCurrency(filteredTotal)} shown
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={bucketFilter} onValueChange={setBucketFilter}>
            <SelectTrigger size="sm" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All buckets</SelectItem>
              {buckets.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger size="sm" className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="received">Received</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" onClick={openAdd}>
            <Plus className="size-4" /> Add income
          </Button>
        </div>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Source / client</TableHead>
              <TableHead>Bucket</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-10 text-center text-muted-foreground"
                >
                  No income entries yet. Add your first one.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell>{formatDate(r.date)}</TableCell>
                <TableCell className="max-w-56 truncate font-medium">
                  {r.source}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{bucketName(r.bucketId)}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {r.category ?? "—"}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {r.paymentMethod ?? "—"}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_BADGE[r.status]}>{r.status}</Badge>
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums text-positive">
                  +{formatCurrency(r.amount)}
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
            <DialogTitle>
              {editing ? "Edit income" : "Add income"}
            </DialogTitle>
            <DialogDescription>
              Record money coming into one of your buckets.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="income-date">Date</Label>
              <Input
                id="income-date"
                type="date"
                value={form.date}
                onChange={(e) => set("date", e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Business bucket</Label>
              <Select
                value={form.bucketId}
                onValueChange={(v) => set("bucketId", v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pick a bucket" />
                </SelectTrigger>
                <SelectContent>
                  {buckets.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="income-source">Source / client</Label>
              <Input
                id="income-source"
                placeholder="e.g. Coastal Dental — retainer"
                value={form.source}
                onChange={(e) => set("source", e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="income-amount">Amount ($)</Label>
              <Input
                id="income-amount"
                type="number"
                min="0"
                step="0.01"
                value={form.amount || ""}
                onChange={(e) => set("amount", Number(e.target.value))}
              />
            </div>
            <div className="grid gap-2">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => set("status", v as IncomeInput["status"])}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="received">Received</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="income-method">Payment method</Label>
              <Input
                id="income-method"
                placeholder="Stripe, bank transfer…"
                value={form.paymentMethod ?? ""}
                onChange={(e) => set("paymentMethod", e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="income-category">Category</Label>
              <Input
                id="income-category"
                placeholder="Retainer, project, commission…"
                value={form.category ?? ""}
                onChange={(e) => set("category", e.target.value)}
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="income-notes">Notes</Label>
              <Textarea
                id="income-notes"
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
              {pending ? "Saving…" : editing ? "Save changes" : "Add income"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
