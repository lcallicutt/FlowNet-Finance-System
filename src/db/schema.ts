import {
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const incomeStatusEnum = pgEnum("income_status", [
  "pending",
  "received",
  "overdue",
]);

export const usageLevelEnum = pgEnum("usage_level", [
  "daily",
  "weekly",
  "rarely",
  "unused",
]);

export const subscriptionRecommendationEnum = pgEnum(
  "subscription_recommendation",
  ["keep", "review", "cancel"]
);

export const debtTypeEnum = pgEnum("debt_type", [
  "credit_card",
  "loan",
  "student_loan",
  "consolidation_loan",
  "auto_loan",
  "other",
]);

export const payoffStrategyEnum = pgEnum("payoff_strategy", [
  "snowball",
  "avalanche",
]);

export const documentTypeEnum = pgEnum("document_type", [
  "receipt",
  "invoice",
  "statement",
  "tax_document",
  "other",
]);

export const decisionRecommendationEnum = pgEnum("decision_recommendation", [
  "buy_now",
  "wait",
  "cancel",
  "find_cheaper",
]);

export const csvImportStatusEnum = pgEnum("csv_import_status", [
  "completed",
  "failed",
]);

/** Users — id is the Clerk user id so every row is scoped to the signed-in user. */
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email"),
  name: text("name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const businessBuckets = pgTable("business_buckets", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  color: text("color").notNull().default("#2a78d6"),
  isPersonal: boolean("is_personal").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const income = pgTable("income", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  bucketId: uuid("bucket_id")
    .notNull()
    .references(() => businessBuckets.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  source: text("source").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  paymentMethod: text("payment_method"),
  category: text("category"),
  notes: text("notes"),
  status: incomeStatusEnum("status").notNull().default("received"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const expenses = pgTable("expenses", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  bucketId: uuid("bucket_id")
    .notNull()
    .references(() => businessBuckets.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  vendor: text("vendor").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  category: text("category"),
  paymentAccount: text("payment_account"),
  taxDeductible: boolean("tax_deductible").notNull().default(false),
  receiptUrl: text("receipt_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  bucketId: uuid("bucket_id")
    .notNull()
    .references(() => businessBuckets.id, { onDelete: "cascade" }),
  serviceName: text("service_name").notNull(),
  monthlyCost: numeric("monthly_cost", { precision: 12, scale: 2 }).notNull(),
  billingDay: integer("billing_day").notNull().default(1),
  usageLevel: usageLevelEnum("usage_level").notNull().default("weekly"),
  recommendation: subscriptionRecommendationEnum("recommendation")
    .notNull()
    .default("keep"),
  active: boolean("active").notNull().default(true),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const debts = pgTable("debts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: debtTypeEnum("type").notNull().default("credit_card"),
  balance: numeric("balance", { precision: 12, scale: 2 }).notNull(),
  originalBalance: numeric("original_balance", { precision: 12, scale: 2 }),
  interestRate: numeric("interest_rate", { precision: 5, scale: 2 })
    .notNull()
    .default("0"),
  minimumPayment: numeric("minimum_payment", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  dueDay: integer("due_day").notNull().default(1),
  strategy: payoffStrategyEnum("strategy").notNull().default("avalanche"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expenseId: uuid("expense_id").references(() => expenses.id, {
    onDelete: "set null",
  }),
  name: text("name").notNull(),
  url: text("url").notNull(),
  type: documentTypeEnum("type").notNull().default("receipt"),
  sizeBytes: integer("size_bytes"),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
});

export const csvImports = pgTable("csv_imports", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  rowCount: integer("row_count").notNull().default(0),
  importedCount: integer("imported_count").notNull().default(0),
  skippedCount: integer("skipped_count").notNull().default(0),
  mapping: jsonb("mapping"),
  status: csvImportStatusEnum("status").notNull().default("completed"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const decisionHelperEntries = pgTable("decision_helper_entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  bucketId: uuid("bucket_id").references(() => businessBuckets.id, {
    onDelete: "set null",
  }),
  purchaseName: text("purchase_name").notNull(),
  cost: numeric("cost", { precision: 12, scale: 2 }).notNull(),
  isRequired: boolean("is_required").notNull().default(false),
  expectedRoi: numeric("expected_roi", { precision: 12, scale: 2 }),
  cashAvailable: numeric("cash_available", { precision: 12, scale: 2 }),
  recommendation: decisionRecommendationEnum("recommendation").notNull(),
  reasoning: text("reasoning"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const monthlyReports = pgTable("monthly_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  month: text("month").notNull(), // "YYYY-MM"
  data: jsonb("data").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type BusinessBucket = typeof businessBuckets.$inferSelect;
export type Income = typeof income.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type Subscription = typeof subscriptions.$inferSelect;
export type Debt = typeof debts.$inferSelect;
export type DocumentRow = typeof documents.$inferSelect;
export type CsvImport = typeof csvImports.$inferSelect;
export type DecisionEntry = typeof decisionHelperEntries.$inferSelect;
export type MonthlyReport = typeof monthlyReports.$inferSelect;

export const DEFAULT_BUCKETS: {
  name: string;
  slug: string;
  color: string;
  isPersonal: boolean;
}[] = [
  { name: "FlowNet Automation", slug: "flownet-automation", color: "#2a78d6", isPersonal: false },
  { name: "Savvy Coastal Travel", slug: "savvy-coastal-travel", color: "#1baf7a", isPersonal: false },
  { name: "AI With Net", slug: "ai-with-net", color: "#4a3aa7", isPersonal: false },
  { name: "Net Threads Co.", slug: "net-threads-co", color: "#e87ba4", isPersonal: false },
  { name: "Digital Products", slug: "digital-products", color: "#eda100", isPersonal: false },
  { name: "Personal", slug: "personal", color: "#898781", isPersonal: true },
];
