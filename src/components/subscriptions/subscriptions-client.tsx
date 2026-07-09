"use client";

import * as React from "react";
import {
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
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
  createSubscription,
  deleteSubscription,
  updateSubscription,
  type SubscriptionInput,
} from "@/server/actions/subscriptions";
import { formatCurrency } from "@/lib/format";

type Bucket = { id: string; name: string };
type Row = {
  id: string;
  serviceName: string;
  bucketId: string;
  monthlyCost: string;
  billingDay: number;
  usageLevel: "daily" | "weekly" | "rarely" | "unused";
  recommendation: "keep" | "review" | "cancel";
  active: boolean;
  notes: string | null;
};

const USAGE_BADGE: Record<Row["usageLevel"], "success" | "info" | "warning" | "danger"> = {
  daily: "success",
  weekly: "info",
  rarely: "warning",
  unused: "danger",
};

const REC_BADGE: Record<Row["recommendation"], "success" | "warning" | "danger"> = {
  keep: "success",
  review: "warning",
  cancel: "danger",
};

const emptyForm = (buckets: Bucket[]): SubscriptionInput => ({
  serviceName: "",
  bucketId: buckets[0]?.id ?? "",
  monthlyCost: 0,
  billingDay: 1,
  usageLevel: "weekly",
  recommendation: "keep",
  active: true,
  notes: "",
});

export function SubscriptionsClient({
  rows,
  buckets,
}: {
  rows: Row[];
  buckets: Bucket[];
}) {
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Row | null>(null);
  const [form, setForm] = React.useState<SubscriptionInput>(() =>
    emptyForm(buckets)
  );
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const [usageFilter, setUsageFilter] = React.useState("all");

  const bucketName = (id: string) =>
    buckets.find((b) => b.id === id)?.name ?? "—";

  const filtered = rows.filter(
    (r) => usageFilter === "all" || r.usageLevel === usageFilter
  );
  const activeTotal = rows
    .filter((r) => r.active)
    .reduce((s, r) => s + parseFloat(r.monthlyCost), 0);
  const cancellable = rows
    .filter((r) => r.active && (r.recommendation === "cancel" || r.usageLevel === "unused"))
    .reduce((s, r) => s + parseFloat(r.monthlyCost), 0);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm(buckets));
    setError(null);
    setOpen(true);
  };

  const openEdit = (row: Row) => {
    setEditing(row);
    setForm({
      serviceName: row.serviceName,
      bucketId: row.bucketId,
      monthlyCost: parseFloat(row.monthlyCost),
      billingDay: row.billingDay,
      usageLevel: row.usageLevel,
      recommendation: row.recommendation,
      active: row.active,
      notes: row.notes ?? "",
    });
    setError(null);
    setOpen(true);
  };

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const res = editing
        ? await updateSubscription(editing.id, form)
        : await createSubscription(form);
      if (res.ok) setOpen(false);
      else setError(res.error);
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      await deleteSubscription(id);
    });
  };

  const set = <K extends keyof SubscriptionInput>(
    key: K,
    value: SubscriptionInput[K]
  ) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <RefreshCw className="size-6 text-primary" /> Subscriptions
          </h1>
          <p className="text-sm text-muted-foreground">
            {formatCurrency(activeTotal)}/month active
            {cancellable > 0 &&
              ` · ${formatCurrency(cancellable)}/month flagged to cancel`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={usageFilter} onValueChange={setUsageFilter}>
            <SelectTrigger size="sm" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All usage levels</SelectItem>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="rarely">Rarely</SelectItem>
              <SelectItem value="unused">Unused</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" onClick={openAdd}>
            <Plus className="size-4" /> Add subscription
          </Button>
        </div>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Service</TableHead>
              <TableHead>Bucket</TableHead>
              <TableHead>Billing day</TableHead>
              <TableHead>Usage</TableHead>
              <TableHead>Recommendation</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Monthly</TableHead>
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
                  No subscriptions tracked yet.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((r) => (
              <TableRow key={r.id} className={!r.active ? "opacity-50" : ""}>
                <TableCell className="max-w-56 truncate font-medium">
                  {r.serviceName}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{bucketName(r.bucketId)}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  Day {r.billingDay}
                </TableCell>
                <TableCell>
                  <Badge variant={USAGE_BADGE[r.usageLevel]}>
                    {r.usageLevel}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={REC_BADGE[r.recommendation]}>
                    {r.recommendation}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {r.active ? "Active" : "Cancelled"}
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {formatCurrency(r.monthlyCost)}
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
              {editing ? "Edit subscription" : "Add subscription"}
            </DialogTitle>
            <DialogDescription>
              Track a recurring charge and whether it earns its keep.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="sub-name">Service name</Label>
              <Input
                id="sub-name"
                placeholder="e.g. Make.com"
                value={form.serviceName}
                onChange={(e) => set("serviceName", e.target.value)}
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
            <div className="grid gap-2">
              <Label htmlFor="sub-cost">Monthly cost ($)</Label>
              <Input
                id="sub-cost"
                type="number"
                min="0"
                step="0.01"
                value={form.monthlyCost || ""}
                onChange={(e) => set("monthlyCost", Number(e.target.value))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="sub-day">Billing day (1–31)</Label>
              <Input
                id="sub-day"
                type="number"
                min="1"
                max="31"
                value={form.billingDay}
                onChange={(e) => set("billingDay", Number(e.target.value))}
              />
            </div>
            <div className="grid gap-2">
              <Label>Usage level</Label>
              <Select
                value={form.usageLevel}
                onValueChange={(v) =>
                  set("usageLevel", v as SubscriptionInput["usageLevel"])
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="rarely">Rarely</SelectItem>
                  <SelectItem value="unused">Unused</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Keep / cancel</Label>
              <Select
                value={form.recommendation}
                onValueChange={(v) =>
                  set(
                    "recommendation",
                    v as SubscriptionInput["recommendation"]
                  )
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="keep">Keep</SelectItem>
                  <SelectItem value="review">Review</SelectItem>
                  <SelectItem value="cancel">Cancel</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Switch
                id="sub-active"
                checked={form.active}
                onCheckedChange={(v) => set("active", v)}
              />
              <Label htmlFor="sub-active">Currently active</Label>
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="sub-notes">Notes</Label>
              <Textarea
                id="sub-notes"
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
              {pending ? "Saving…" : editing ? "Save changes" : "Add subscription"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
