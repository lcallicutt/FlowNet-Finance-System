"use client";

import * as React from "react";
import Papa from "papaparse";
import { CheckCircle2, FileSpreadsheet, Upload } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { importCsv, type CsvRowInput } from "@/server/actions/csv";
import { formatCurrency } from "@/lib/format";

type Bucket = { id: string; name: string };
type HistoryRow = {
  id: string;
  fileName: string;
  rowCount: number;
  importedCount: number;
  skippedCount: number;
  createdAt: string;
};

const TARGET_FIELDS = [
  { key: "date", label: "Date", required: true },
  { key: "description", label: "Description", required: true },
  { key: "amount", label: "Amount", required: true },
  { key: "category", label: "Category", required: false },
  { key: "account", label: "Account", required: false },
] as const;

const SKIP = "__skip__";

/** Parse common date formats to YYYY-MM-DD */
function normalizeDate(raw: string): string | null {
  const s = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const mdy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (mdy) {
    const [, m, d, y] = mdy;
    const year = y.length === 2 ? `20${y}` : y;
    return `${year}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime()))
    return parsed.toISOString().slice(0, 10);
  return null;
}

function normalizeAmount(raw: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, "").replace(/^\((.*)\)$/, "-$1");
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function ImportClient({
  buckets,
  history,
}: {
  buckets: Bucket[];
  history: HistoryRow[];
}) {
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [headers, setHeaders] = React.useState<string[]>([]);
  const [rows, setRows] = React.useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = React.useState<Record<string, string>>({});
  const [bucketId, setBucketId] = React.useState(buckets[0]?.id ?? "");
  const [signConvention, setSignConvention] = React.useState<
    "negative_expense" | "all_expense" | "all_income"
  >("negative_expense");
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  const onFile = (file: File) => {
    setError(null);
    setResult(null);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const fields = res.meta.fields ?? [];
        if (fields.length === 0) {
          setError("Could not read any columns from that file.");
          return;
        }
        setFileName(file.name);
        setHeaders(fields);
        setRows(res.data);
        // Auto-map by fuzzy header name
        const auto: Record<string, string> = {};
        for (const target of TARGET_FIELDS) {
          const hit = fields.find((f) => {
            const lower = f.toLowerCase();
            if (target.key === "description")
              return (
                lower.includes("desc") ||
                lower.includes("payee") ||
                lower.includes("merchant") ||
                lower.includes("name")
              );
            if (target.key === "account")
              return lower.includes("account") || lower.includes("card");
            return lower.includes(target.key);
          });
          if (hit) auto[target.key] = hit;
        }
        setMapping(auto);
      },
      error: () => setError("Failed to parse the CSV file."),
    });
  };

  const preview = rows.slice(0, 5);

  const mapped = React.useMemo(() => {
    if (!mapping.date || !mapping.description || !mapping.amount)
      return { valid: [] as CsvRowInput[], skipped: 0 };
    let skipped = 0;
    const valid: CsvRowInput[] = [];
    for (const row of rows) {
      const date = normalizeDate(row[mapping.date] ?? "");
      const description = (row[mapping.description] ?? "").trim();
      const amount = normalizeAmount(row[mapping.amount] ?? "");
      if (!date || !description || amount == null || amount === 0) {
        skipped++;
        continue;
      }
      const kind =
        signConvention === "all_expense"
          ? "expense"
          : signConvention === "all_income"
            ? "income"
            : amount < 0
              ? "expense"
              : "income";
      valid.push({
        date,
        description,
        amount,
        category: mapping.category ? row[mapping.category]?.trim() : undefined,
        account: mapping.account ? row[mapping.account]?.trim() : undefined,
        bucketId,
        kind,
      });
    }
    return { valid, skipped };
  }, [rows, mapping, bucketId, signConvention]);

  const incomeCount = mapped.valid.filter((r) => r.kind === "income").length;
  const expenseCount = mapped.valid.filter((r) => r.kind === "expense").length;
  const netTotal = mapped.valid.reduce(
    (s, r) => s + (r.kind === "income" ? Math.abs(r.amount) : -Math.abs(r.amount)),
    0
  );

  const submit = () => {
    if (!fileName) return;
    setError(null);
    startTransition(async () => {
      const res = await importCsv({
        fileName,
        mapping,
        rows: mapped.valid,
        skippedCount: mapped.skipped,
      });
      if (res.ok) {
        setResult(
          `Imported ${res.imported} transactions (${res.incomeCount} income, ${res.expenseCount} expenses).`
        );
        setFileName(null);
        setHeaders([]);
        setRows([]);
        setMapping({});
      } else {
        setError(res.error);
      }
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Upload className="size-6 text-primary" /> CSV Import
        </h1>
        <p className="text-sm text-muted-foreground">
          Import bank or credit card transactions and map the columns.
        </p>
      </div>

      {result && (
        <Alert>
          <CheckCircle2 />
          <AlertTitle>Import complete</AlertTitle>
          <AlertDescription>{result}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>1. Choose a CSV file</CardTitle>
          <CardDescription>
            Header row required — e.g. Date, Description, Amount
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
            }}
          />
          {fileName && (
            <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <FileSpreadsheet className="size-4" />
              {fileName} · {rows.length} rows
            </p>
          )}
        </CardContent>
      </Card>

      {headers.length > 0 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>2. Map columns</CardTitle>
              <CardDescription>
                Match your CSV columns to FlowNet fields
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TARGET_FIELDS.map((t) => (
                <div key={t.key} className="grid gap-2">
                  <Label>
                    {t.label}
                    {t.required && <span className="text-destructive">*</span>}
                  </Label>
                  <Select
                    value={mapping[t.key] ?? SKIP}
                    onValueChange={(v) =>
                      setMapping((m) => {
                        const next = { ...m };
                        if (v === SKIP) delete next[t.key];
                        else next[t.key] = v;
                        return next;
                      })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SKIP}>— skip —</SelectItem>
                      {headers.map((h) => (
                        <SelectItem key={h} value={h}>
                          {h}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
              <div className="grid gap-2">
                <Label>
                  Business bucket<span className="text-destructive">*</span>
                </Label>
                <Select value={bucketId} onValueChange={setBucketId}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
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
                <Label>Amount sign</Label>
                <Select
                  value={signConvention}
                  onValueChange={(v) =>
                    setSignConvention(v as typeof signConvention)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="negative_expense">
                      Negative = expense, positive = income
                    </SelectItem>
                    <SelectItem value="all_expense">
                      Everything is an expense
                    </SelectItem>
                    <SelectItem value="all_income">
                      Everything is income
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>3. Preview & import</CardTitle>
              <CardDescription>
                {mapped.valid.length} rows ready ({incomeCount} income,{" "}
                {expenseCount} expenses, net {formatCurrency(netTotal)})
                {mapped.skipped > 0 && ` · ${mapped.skipped} skipped as invalid`}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    {headers.slice(0, 6).map((h) => (
                      <TableHead key={h}>{h}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.map((row, i) => (
                    <TableRow key={i}>
                      {headers.slice(0, 6).map((h) => (
                        <TableCell
                          key={h}
                          className="max-w-48 truncate text-muted-foreground"
                        >
                          {row[h]}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <div>
                <Button
                  onClick={submit}
                  disabled={pending || mapped.valid.length === 0}
                >
                  {pending
                    ? "Importing…"
                    : `Import ${mapped.valid.length} transactions`}
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Import history</CardTitle>
          <CardDescription>Your last 20 imports</CardDescription>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No imports yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>File</TableHead>
                  <TableHead>Rows</TableHead>
                  <TableHead>Imported</TableHead>
                  <TableHead>Skipped</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell className="max-w-56 truncate font-medium">
                      {h.fileName}
                    </TableCell>
                    <TableCell>{h.rowCount}</TableCell>
                    <TableCell>
                      <Badge variant="success">{h.importedCount}</Badge>
                    </TableCell>
                    <TableCell>
                      {h.skippedCount > 0 ? (
                        <Badge variant="warning">{h.skippedCount}</Badge>
                      ) : (
                        <span className="text-muted-foreground">0</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(h.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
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
