"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart2, LayoutDashboard, LogOut } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function DashboardChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isWallet = pathname === "/dashboard" || pathname === "/dashboard/";
  const isInsights = pathname.startsWith("/dashboard/insights");

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-transparent">
      <header className="bg-background/90 sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:gap-4">
            <Link
              href="/dashboard"
              className="shrink-0 text-lg font-semibold tracking-tight"
            >
              cryptX
            </Link>

            <nav
              className="flex items-center gap-1"
              aria-label="Dashboard sections"
            >
              <Link
                href="/dashboard"
                className={cn(
                  "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  isWallet
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutDashboard className="size-4 shrink-0" />
                Wallet
              </Link>
              <Link
                href="/dashboard/insights"
                className={cn(
                  "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  isInsights
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <BarChart2 className="size-4 shrink-0" />
                Insights
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="hidden gap-1.5 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              Testnet
            </Badge>
            <a
              href="/auth/logout"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "inline-flex gap-1.5",
              )}
              onClick={() => {
                void fetch("/api/session/log", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ event: "logout" }),
                });
              }}
            >
              <LogOut className="size-3.5" />
              <span className="hidden sm:inline">Log out</span>
            </a>
          </div>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
