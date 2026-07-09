import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/server/user";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Bootstraps the user row + default business buckets on first visit
  await requireUser();
  return <AppShell>{children}</AppShell>;
}
