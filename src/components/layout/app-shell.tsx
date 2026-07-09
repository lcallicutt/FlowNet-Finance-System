"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  BarChart3,
  Briefcase,
  CreditCard,
  FileText,
  LayoutDashboard,
  Menu,
  Receipt,
  RefreshCw,
  Scale,
  TrendingUp,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/income", label: "Income", icon: TrendingUp },
  { href: "/expenses", label: "Expenses", icon: Receipt },
  { href: "/subscriptions", label: "Subscriptions", icon: RefreshCw },
  { href: "/debts", label: "Debt", icon: CreditCard },
  { href: "/buckets", label: "Business Buckets", icon: Briefcase },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/import", label: "CSV Import", icon: Upload },
  { href: "/decide", label: "Decision Helper", icon: Scale },
  { href: "/reports", label: "Reports", icon: BarChart3 },
];

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5 px-2">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <Zap className="size-4" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-sm font-semibold text-white">
          FlowNet Finance
        </span>
        <span className="text-[11px] text-sidebar-foreground/60">
          Cash flow command center
        </span>
      </span>
    </Link>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {NAV.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-sidebar-accent font-medium text-white"
                : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-white"
            )}
          >
            <item.icon
              className={cn(
                "size-4",
                active ? "text-sidebar-primary" : "text-sidebar-foreground/50"
              )}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-6 bg-sidebar py-5 lg:flex">
        <Brand />
        <NavLinks />
        <div className="flex items-center gap-3 border-t border-sidebar-border px-5 pt-4">
          <UserButton />
          <span className="text-xs text-sidebar-foreground/60">
            Your account
          </span>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b bg-sidebar px-4 py-3 lg:hidden">
        <Brand />
        <div className="flex items-center gap-2">
          <UserButton />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle navigation"
            className="text-white hover:bg-sidebar-accent hover:text-white"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col gap-6 bg-sidebar py-5 shadow-xl">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close navigation"
                className="text-white hover:bg-sidebar-accent hover:text-white"
                onClick={() => setOpen(false)}
              >
                <X className="size-5" />
              </Button>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <main className="min-h-screen lg:pl-64">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
