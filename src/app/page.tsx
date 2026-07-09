import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import {
  ArrowRight,
  BarChart3,
  CreditCard,
  FileUp,
  LayoutDashboard,
  Receipt,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function LandingPage() {
  const { userId } = await auth();
  if (userId) redirect("/dashboard");

  const features = [
    {
      icon: LayoutDashboard,
      title: "CEO-style dashboard",
      body: "Income, expenses, net cash flow, debt, and a financial health score at a glance.",
    },
    {
      icon: Receipt,
      title: "Six business buckets",
      body: "Track FlowNet Automation, Savvy Coastal Travel, AI With Net, Net Threads Co., Digital Products, and Personal — separately.",
    },
    {
      icon: CreditCard,
      title: "Debt & subscriptions",
      body: "See what to cancel, what's due next, and which debt to attack first.",
    },
    {
      icon: FileUp,
      title: "Receipts & CSV import",
      body: "Attach receipts to expenses and import bank transactions in bulk.",
    },
    {
      icon: BarChart3,
      title: "Monthly reports",
      body: "Profit by business, tax-deductible totals, and personal vs business spending.",
    },
    {
      icon: Zap,
      title: "Decision helper",
      body: "“Can I afford this?” answered with your real numbers, not vibes.",
    },
  ];

  return (
    <main className="min-h-screen w-full bg-sidebar text-sidebar-foreground">
      <div className="mx-auto flex max-w-6xl flex-col px-6 py-8">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-white">
            <span className="flex size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
              <Zap className="size-4" />
            </span>
            FlowNet Finance
          </div>
          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="ghost"
              className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-white"
            >
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button
              asChild
              className="bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
            >
              <Link href="/sign-up">Get started</Link>
            </Button>
          </div>
        </header>

        <section className="flex flex-col items-center py-24 text-center">
          <span className="mb-4 rounded-full border border-sidebar-border px-3 py-1 text-xs text-sidebar-foreground/80">
            Built for founders running more than one business
          </span>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-6xl">
            Your cash flow{" "}
            <span className="text-sidebar-primary">command center</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-sidebar-foreground/80">
            FlowNet Finance System tracks income, expenses, subscriptions, debt,
            and receipts across every business you run — and tells you what to
            focus on this week.
          </p>
          <Button
            asChild
            size="lg"
            className="mt-8 bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
          >
            <Link href="/sign-up">
              Open your dashboard <ArrowRight className="size-4" />
            </Link>
          </Button>
        </section>

        <section className="grid gap-4 pb-24 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-sidebar-border bg-sidebar-accent/40 p-6"
            >
              <f.icon className="size-5 text-sidebar-primary" />
              <h3 className="mt-3 font-semibold text-white">{f.title}</h3>
              <p className="mt-1 text-sm text-sidebar-foreground/70">{f.body}</p>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
