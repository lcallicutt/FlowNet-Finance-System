"use client";

import * as React from "react";
import {
  MoreHorizontal,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  Trash2,
} from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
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
  createExpense,
  deleteExpense,
  updateExpense,
  type ExpenseInput,
} from "@/server/actions/expenses";
import { formatCurrency, formatDate } from "@/lib/format";
import { ReceiptUploadButton } from "@/components/uploads/receipt-upload-button";

type Bucket = { id: string; name: string };
type Row = {
  id: string;
  date: string;
  bucketId: string;
  vendor: string;
  amount: string;
  category: string | null;
  paymentAccount: string | null;
  taxDeductible: boolean;
  receiptUrl: string | null;
  notes: string | null;
};

const emptyForm = (buckets: Bucket[]): ExpenseInput => ({
  date: new Date().toISOString().slice(0, 10),
  bucketId: buckets[0]?.id ?? "",
  vendor: "",
  amount: 0,
  category: "",
  paymentAccount: "",
  taxDeductible: false,
  receiptUrl: "",
  notes: "",
});

export function ExpensesClient({
  rows,
  buckets,
  uploadsEnabled,
}: {
  rows: Row[];
  buckets: Bucket[];
  uploadsEnabled: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Row | null>(null);
  const [form, setForm] = React.useState<ExpenseInput>(() =>
    emptyForm(buckets)
  );
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const [bucketFilter, setBucketFilter] = React.useState("all");
  const [deductibleFilter, setDeductibleFilter] = React.useState("all");

  const bucketName = (id: string) =>
    buckets.find((b) => b.id === id)?.name ?? "—";

  const filtered = rows.filter(
    (r) =>
      (bucketFilter === "all" || r.bucketId === bucketFilter) &&
      (deductibleFilter === "all" ||
        (deductibleFilter === "yes" ? r.taxDeductible : !r.taxDeductible))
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
      vendor: row.vendor,
      amount: parseFloat(row.amount),
      category: row.category ?? "",
      paymentAccount: row.paymentAccount ?? "",
      taxDeductible: row.taxDeductible,
      receiptUrl: row.receiptUrl ?? "",
      notes: row.notes ?? "",
    });
    setError(null);
    setOpen(true);
  };

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const res = editing
        ? await updateExpense(editing.id, form)
        : await createExpense(form);
      if (res.ok) setOpen(false);
      else setError(res.error);
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      await deleteExpense(id);
    });
  };

  const set = <K extends keyof ExpenseInput>(key: K, value: ExpenseInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Receipt className="size-6 text-primary" /> Expenses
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
          <Select value={deductibleFilter} onValueChange={setDeductibleFilter}>
            <SelectTrigger size="sm" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All expenses</SelectItem>
              <SelectItem value="yes">Tax deductible</SelectItem>
              <SelectItem value="no">Not deductible</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" onClick={openAdd}>
            <Plus className="size-4" /> Add expense
          </Button>
        </div>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Bucket</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Account</TableHead>
              <TableHead>Deductible</TableHead>
              <TableHead>Receipt</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={9}
                  className="py-10 text-center text-muted-foreground"
                >
                  No expenses yet. Add your first one.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell>{formatDate(r.date)}</TableCell>
                <TableCell className="max-w-56 truncate font-medium">
                  {r.vendor}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{bucketName(r.bucketId)}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {r.category ?? "—"}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {r.paymentAccount ?? "—"}
                </TableCell>
                <TableCell>
                  {r.taxDeductible ? (
                    <Badge variant="success">Yes</Badge>
                  ) : (
                    <Badge variant="secondary">No</Badge>
                  )}
                </TableCell>
                <TableCell>
                  {r.receiptUrl ? (
                    <a
                      href={r.receiptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                    >
                      <Paperclip className="size-3.5" /> View
                    </a>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  −{formatCurrency(r.amount)}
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
            <DialogTitle>{editing ? "Edit expense" : "Add expense"}</DialogTitle>
            <DialogDescription>
              Record money going out, with an optional receipt.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="expense-date">Date</Label>
              <Input
                id="expense-date"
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
              <Label htmlFor="expense-vendor">Vendor</Label>
              <Input
                id="expense-vendor"
                placeholder="e.g. Make.com"
                value={form.vendor}
                onChange={(e) => set("vendor", e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="expense-amount">Amount ($)</Label>
              <Input
                id="expense-amount"
                type="number"
                min="0"
                step="0.01"
                value={form.amount || ""}
                onChange={(e) => set("amount", Number(e.target.value))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="expense-category">Category</Label>
              <Input
                id="expense-category"
                placeholder="Software, marketing…"
                value={form.category ?? ""}
                onChange={(e) => set("category", e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="expense-account">Payment account</Label>
              <Input
                id="expense-account"
                placeholder="Business checking…"
                value={form.paymentAccount ?? ""}
                onChange={(e) => set("paymentAccount", e.target.value)}
              />
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Switch
                id="expense-deductible"
                checked={form.taxDeductible}
                onCheckedChange={(v) => set("taxDeductible", v)}
              />
              <Label htmlFor="expense-deductible">Tax deductible</Label>
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label>Receipt</Label>
              <div className="flex flex-wrap items-center gap-2">
                {uploadsEnabled ? (
                  <ReceiptUploadButton
                    onUploaded={(url) => set("receiptUrl", url)}
                  />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Set UPLOADTHING_TOKEN to enable uploads, or paste a URL:
                  </p>
                )}
                <Input
                  className="flex-1"
                  placeholder="https://… (receipt URL)"
                  value={form.receiptUrl ?? ""}
                  onChange={(e) => set("receiptUrl", e.target.value)}
                />
              </div>
              {form.receiptUrl && (
                <a
                  href={form.receiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  <Paperclip className="size-3" /> Attached receipt
                </a>
              )}
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="expense-notes">Notes</Label>
              <Textarea
                id="expense-notes"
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
              {pending ? "Saving…" : editing ? "Save changes" : "Add expense"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
