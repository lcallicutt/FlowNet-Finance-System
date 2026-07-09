import "dotenv/config";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import * as schema from "./schema";
import {
  businessBuckets,
  debts,
  decisionHelperEntries,
  expenses,
  income,
  subscriptions,
  users,
  DEFAULT_BUCKETS,
} from "./schema";

/**
 * Seeds default business buckets plus realistic sample data.
 *
 * Usage:
 *   SEED_USER_ID=user_xxx npm run db:seed
 *
 * SEED_USER_ID should be your Clerk user id (visible in the Clerk dashboard,
 * or in the app after signing in once). Defaults to "user_demo" so you can
 * inspect the schema without Clerk.
 */
async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema });
  const userId = process.env.SEED_USER_ID ?? "user_demo";

  console.log(`Seeding data for user: ${userId}`);

  await db
    .insert(users)
    .values({ id: userId, email: "demo@flownet.local", name: "Demo Founder" })
    .onConflictDoNothing();

  const existing = await db
    .select()
    .from(businessBuckets)
    .where(eq(businessBuckets.userId, userId));

  let buckets = existing;
  if (buckets.length === 0) {
    buckets = await db
      .insert(businessBuckets)
      .values(DEFAULT_BUCKETS.map((b) => ({ ...b, userId })))
      .returning();
    console.log(`Created ${buckets.length} default business buckets`);
  }

  const bucket = (slug: string) => {
    const b = buckets.find((x) => x.slug === slug);
    if (!b) throw new Error(`Missing bucket ${slug}`);
    return b.id;
  };

  // Dates spread over the current and two prior months
  const now = new Date();
  const iso = (monthOffset: number, day: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() - monthOffset, day);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  await db.insert(income).values([
    { userId, bucketId: bucket("flownet-automation"), date: iso(0, 2), source: "Coastal Dental — automation retainer", amount: "2500.00", paymentMethod: "Stripe", category: "Retainer", status: "received", notes: "Monthly workflow maintenance" },
    { userId, bucketId: bucket("flownet-automation"), date: iso(0, 9), source: "Harbor Realty — CRM build", amount: "1800.00", paymentMethod: "Bank transfer", category: "Project", status: "received" },
    { userId, bucketId: bucket("flownet-automation"), date: iso(0, 20), source: "Bayline Law — intake automation", amount: "3200.00", paymentMethod: "Invoice", category: "Project", status: "pending" },
    { userId, bucketId: bucket("savvy-coastal-travel"), date: iso(0, 6), source: "Disney package commission", amount: "640.00", paymentMethod: "Direct deposit", category: "Commission", status: "received" },
    { userId, bucketId: bucket("savvy-coastal-travel"), date: iso(0, 15), source: "Sandals booking commission", amount: "410.00", paymentMethod: "Direct deposit", category: "Commission", status: "pending" },
    { userId, bucketId: bucket("ai-with-net"), date: iso(0, 4), source: "AI workshop — 12 seats", amount: "1140.00", paymentMethod: "Stripe", category: "Training", status: "received" },
    { userId, bucketId: bucket("net-threads-co"), date: iso(0, 11), source: "Etsy sales payout", amount: "385.00", paymentMethod: "Etsy", category: "Product sales", status: "received" },
    { userId, bucketId: bucket("digital-products"), date: iso(0, 13), source: "Notion template sales", amount: "290.00", paymentMethod: "Gumroad", category: "Digital sales", status: "received" },
    { userId, bucketId: bucket("flownet-automation"), date: iso(1, 5), source: "Coastal Dental — automation retainer", amount: "2500.00", paymentMethod: "Stripe", category: "Retainer", status: "received" },
    { userId, bucketId: bucket("flownet-automation"), date: iso(1, 18), source: "Pier 9 Fitness — booking bot", amount: "1500.00", paymentMethod: "Stripe", category: "Project", status: "received" },
    { userId, bucketId: bucket("savvy-coastal-travel"), date: iso(1, 12), source: "Cruise group commission", amount: "980.00", paymentMethod: "Direct deposit", category: "Commission", status: "received" },
    { userId, bucketId: bucket("ai-with-net"), date: iso(1, 22), source: "Consulting call bundle", amount: "600.00", paymentMethod: "Stripe", category: "Consulting", status: "received" },
    { userId, bucketId: bucket("digital-products"), date: iso(1, 25), source: "Ebook sales", amount: "175.00", paymentMethod: "Gumroad", category: "Digital sales", status: "received" },
    { userId, bucketId: bucket("flownet-automation"), date: iso(2, 6), source: "Coastal Dental — automation retainer", amount: "2500.00", paymentMethod: "Stripe", category: "Retainer", status: "received" },
    { userId, bucketId: bucket("net-threads-co"), date: iso(2, 16), source: "Pop-up market sales", amount: "540.00", paymentMethod: "Square", category: "Product sales", status: "received" },
    { userId, bucketId: bucket("ai-with-net"), date: iso(2, 27), source: "Webinar sponsorship", amount: "750.00", paymentMethod: "Invoice", category: "Sponsorship", status: "overdue" },
  ]);

  await db.insert(expenses).values([
    { userId, bucketId: bucket("flownet-automation"), date: iso(0, 3), vendor: "Make.com", amount: "59.00", category: "Software", paymentAccount: "Business checking", taxDeductible: true },
    { userId, bucketId: bucket("flownet-automation"), date: iso(0, 8), vendor: "Upwork contractor", amount: "420.00", category: "Contractors", paymentAccount: "Business checking", taxDeductible: true, notes: "Zapier migration help" },
    { userId, bucketId: bucket("flownet-automation"), date: iso(0, 14), vendor: "Google Workspace", amount: "14.40", category: "Software", paymentAccount: "Business credit card", taxDeductible: true },
    { userId, bucketId: bucket("savvy-coastal-travel"), date: iso(0, 7), vendor: "Facebook Ads", amount: "220.00", category: "Marketing", paymentAccount: "Business credit card", taxDeductible: true },
    { userId, bucketId: bucket("ai-with-net"), date: iso(0, 5), vendor: "Zoom", amount: "16.99", category: "Software", paymentAccount: "Business credit card", taxDeductible: true },
    { userId, bucketId: bucket("net-threads-co"), date: iso(0, 10), vendor: "Printful", amount: "310.00", category: "Cost of goods", paymentAccount: "Business checking", taxDeductible: true },
    { userId, bucketId: bucket("digital-products"), date: iso(0, 12), vendor: "Canva Pro", amount: "12.99", category: "Software", paymentAccount: "Business credit card", taxDeductible: true },
    { userId, bucketId: bucket("personal"), date: iso(0, 1), vendor: "Publix", amount: "480.00", category: "Groceries", paymentAccount: "Personal checking" },
    { userId, bucketId: bucket("personal"), date: iso(0, 5), vendor: "Duke Energy", amount: "185.00", category: "Utilities", paymentAccount: "Personal checking" },
    { userId, bucketId: bucket("personal"), date: iso(0, 15), vendor: "Chick-fil-A", amount: "64.00", category: "Dining out", paymentAccount: "Personal credit card" },
    { userId, bucketId: bucket("flownet-automation"), date: iso(1, 4), vendor: "Make.com", amount: "59.00", category: "Software", paymentAccount: "Business checking", taxDeductible: true },
    { userId, bucketId: bucket("savvy-coastal-travel"), date: iso(1, 9), vendor: "Travel agent E&O insurance", amount: "45.00", category: "Insurance", paymentAccount: "Business checking", taxDeductible: true },
    { userId, bucketId: bucket("ai-with-net"), date: iso(1, 15), vendor: "Descript", amount: "24.00", category: "Software", paymentAccount: "Business credit card", taxDeductible: true },
    { userId, bucketId: bucket("net-threads-co"), date: iso(1, 20), vendor: "Printful", amount: "260.00", category: "Cost of goods", paymentAccount: "Business checking", taxDeductible: true },
    { userId, bucketId: bucket("personal"), date: iso(1, 3), vendor: "Publix", amount: "510.00", category: "Groceries", paymentAccount: "Personal checking" },
    { userId, bucketId: bucket("flownet-automation"), date: iso(2, 6), vendor: "Make.com", amount: "59.00", category: "Software", paymentAccount: "Business checking", taxDeductible: true },
    { userId, bucketId: bucket("personal"), date: iso(2, 8), vendor: "Publix", amount: "465.00", category: "Groceries", paymentAccount: "Personal checking" },
  ]);

  await db.insert(subscriptions).values([
    { userId, bucketId: bucket("flownet-automation"), serviceName: "Make.com", monthlyCost: "59.00", billingDay: 3, usageLevel: "daily", recommendation: "keep", notes: "Core automation platform" },
    { userId, bucketId: bucket("flownet-automation"), serviceName: "Google Workspace", monthlyCost: "14.40", billingDay: 14, usageLevel: "daily", recommendation: "keep" },
    { userId, bucketId: bucket("flownet-automation"), serviceName: "ChatGPT Plus", monthlyCost: "20.00", billingDay: 18, usageLevel: "daily", recommendation: "keep" },
    { userId, bucketId: bucket("ai-with-net"), serviceName: "Zoom Pro", monthlyCost: "16.99", billingDay: 5, usageLevel: "weekly", recommendation: "keep" },
    { userId, bucketId: bucket("ai-with-net"), serviceName: "Descript", monthlyCost: "24.00", billingDay: 15, usageLevel: "rarely", recommendation: "review", notes: "Only used for workshop recordings" },
    { userId, bucketId: bucket("digital-products"), serviceName: "Canva Pro", monthlyCost: "12.99", billingDay: 12, usageLevel: "weekly", recommendation: "keep" },
    { userId, bucketId: bucket("savvy-coastal-travel"), serviceName: "Travefy", monthlyCost: "39.00", billingDay: 21, usageLevel: "rarely", recommendation: "review" },
    { userId, bucketId: bucket("digital-products"), serviceName: "Kajabi", monthlyCost: "149.00", billingDay: 25, usageLevel: "unused", recommendation: "cancel", notes: "Course never launched — cancel or downgrade" },
    { userId, bucketId: bucket("personal"), serviceName: "Netflix", monthlyCost: "15.49", billingDay: 8, usageLevel: "weekly", recommendation: "keep" },
    { userId, bucketId: bucket("personal"), serviceName: "Planet Fitness", monthlyCost: "24.99", billingDay: 17, usageLevel: "unused", recommendation: "cancel" },
  ]);

  await db.insert(debts).values([
    { userId, name: "Chase Ink Business", type: "credit_card", balance: "4200.00", originalBalance: "6500.00", interestRate: "24.49", minimumPayment: "126.00", dueDay: 12, strategy: "avalanche", notes: "Highest APR — attack first" },
    { userId, name: "Amex Blue Business", type: "credit_card", balance: "1850.00", originalBalance: "3000.00", interestRate: "19.24", minimumPayment: "56.00", dueDay: 20, strategy: "avalanche" },
    { userId, name: "Federal student loan", type: "student_loan", balance: "12400.00", originalBalance: "18000.00", interestRate: "5.50", minimumPayment: "180.00", dueDay: 28, strategy: "avalanche" },
    { userId, name: "SoFi consolidation loan", type: "consolidation_loan", balance: "7600.00", originalBalance: "12000.00", interestRate: "11.99", minimumPayment: "245.00", dueDay: 5, strategy: "avalanche" },
  ]);

  await db.insert(decisionHelperEntries).values([
    { userId, bucketId: bucket("flownet-automation"), purchaseName: "Make.com Teams upgrade", cost: "34.00", isRequired: false, expectedRoi: "300.00", cashAvailable: "8500.00", recommendation: "buy_now", reasoning: "Low cost relative to cash on hand and directly supports paying client work." },
    { userId, bucketId: bucket("net-threads-co"), purchaseName: "Embroidery machine", cost: "1200.00", isRequired: false, expectedRoi: "150.00", cashAvailable: "8500.00", recommendation: "wait", reasoning: "Large optional purchase — revisit after two consecutive profitable months for Net Threads." },
  ]);

  console.log("Seed complete.");
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
