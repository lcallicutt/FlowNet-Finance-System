"use client";

import * as React from "react";
import {
  ExternalLink,
  FileText,
  Link2,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
  attachDocumentToExpense,
  createDocument,
  deleteDocument,
  type DocumentInput,
} from "@/server/actions/documents";
import { UploadButton } from "@/lib/uploadthing";

type Doc = {
  id: string;
  name: string;
  url: string;
  type: "receipt" | "invoice" | "statement" | "tax_document" | "other";
  sizeBytes: number | null;
  expenseId: string | null;
  uploadedAt: string;
};

type ExpenseOption = { id: string; label: string };

const TYPE_LABEL: Record<Doc["type"], string> = {
  receipt: "Receipt",
  invoice: "Invoice",
  statement: "Statement",
  tax_document: "Tax document",
  other: "Other",
};

const NONE = "__none__";

function formatSize(bytes: number | null) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function DocumentsClient({
  docs,
  expenseOptions,
  uploadsEnabled,
}: {
  docs: Doc[];
  expenseOptions: ExpenseOption[];
  uploadsEnabled: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState<DocumentInput>({
    name: "",
    url: "",
    type: "receipt",
    expenseId: null,
  });
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const [typeFilter, setTypeFilter] = React.useState("all");

  const filtered = docs.filter(
    (d) => typeFilter === "all" || d.type === typeFilter
  );

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const res = await createDocument(form);
      if (res.ok) {
        setOpen(false);
        setForm({ name: "", url: "", type: "receipt", expenseId: null });
      } else setError(res.error);
    });
  };

  const attach = (docId: string, expenseId: string | null) => {
    startTransition(async () => {
      await attachDocumentToExpense(docId, expenseId);
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      await deleteDocument(id);
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <FileText className="size-6 text-primary" /> Documents
          </h1>
          <p className="text-sm text-muted-foreground">
            Receipts, invoices, statements, and tax documents
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger size="sm" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="receipt">Receipts</SelectItem>
              <SelectItem value="invoice">Invoices</SelectItem>
              <SelectItem value="statement">Statements</SelectItem>
              <SelectItem value="tax_document">Tax documents</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="size-4" /> Add document
          </Button>
        </div>
      </div>

      {!uploadsEnabled && (
        <Alert variant="warning">
          <AlertTitle>Uploads not configured</AlertTitle>
          <AlertDescription>
            Set <code className="font-mono">UPLOADTHING_TOKEN</code> in your
            .env to enable direct file uploads. Until then you can still add
            documents by pasting a URL.
          </AlertDescription>
        </Alert>
      )}

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Uploaded</TableHead>
              <TableHead>Attached to expense</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-10 text-center text-muted-foreground"
                >
                  No documents yet. Upload a receipt or add one by URL.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((d) => (
              <TableRow key={d.id}>
                <TableCell className="max-w-64">
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex max-w-full items-center gap-1 truncate font-medium text-primary hover:underline"
                  >
                    <span className="truncate">{d.name}</span>
                    <ExternalLink className="size-3.5 shrink-0" />
                  </a>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{TYPE_LABEL[d.type]}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatSize(d.sizeBytes)}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {new Date(d.uploadedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </TableCell>
                <TableCell className="max-w-72">
                  <Select
                    value={d.expenseId ?? NONE}
                    onValueChange={(v) => attach(d.id, v === NONE ? null : v)}
                  >
                    <SelectTrigger size="sm" className="w-full max-w-64">
                      <Link2 className="size-3.5" />
                      <SelectValue placeholder="Not attached" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Not attached</SelectItem>
                      {expenseOptions.map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-8">
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => remove(d.id)}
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
            <DialogTitle>Add document</DialogTitle>
            <DialogDescription>
              Upload a file or paste a link, then optionally attach it to an
              expense.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            {uploadsEnabled && (
              <div className="grid gap-2">
                <Label>Upload file</Label>
                <UploadButton
                  endpoint="documentUploader"
                  onClientUploadComplete={(res) => {
                    const f = res?.[0];
                    if (f) {
                      setForm((prev) => ({
                        ...prev,
                        url: f.ufsUrl,
                        name: prev.name || f.name,
                        sizeBytes: f.size,
                      }));
                    }
                  }}
                  onUploadError={(e) => setError(e.message)}
                  appearance={{
                    button:
                      "ut-ready:bg-primary ut-uploading:bg-primary/70 bg-primary text-primary-foreground text-sm h-9 px-4 rounded-md",
                    allowedContent: "text-xs text-muted-foreground",
                  }}
                />
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="doc-name">Name</Label>
              <Input
                id="doc-name"
                placeholder="e.g. Make.com July receipt"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="doc-url">File URL</Label>
              <Input
                id="doc-url"
                placeholder="https://…"
                value={form.url}
                onChange={(e) =>
                  setForm((f) => ({ ...f, url: e.target.value }))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label>Type</Label>
              <Select
                value={form.type}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, type: v as DocumentInput["type"] }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="receipt">Receipt</SelectItem>
                  <SelectItem value="invoice">Invoice</SelectItem>
                  <SelectItem value="statement">Statement</SelectItem>
                  <SelectItem value="tax_document">Tax document</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Attach to expense (optional)</Label>
              <Select
                value={form.expenseId ?? NONE}
                onValueChange={(v) =>
                  setForm((f) => ({
                    ...f,
                    expenseId: v === NONE ? null : v,
                  }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Not attached" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Not attached</SelectItem>
                  {expenseOptions.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={pending}>
              {pending ? "Saving…" : "Add document"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
