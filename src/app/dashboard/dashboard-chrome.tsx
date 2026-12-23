"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart2, LayoutDashboard, LogOut } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { href: "/dashboard", label: "Wallet", icon: LayoutDashboard },
  { href: "/dashboard/insights", label: "Insights", icon: BarChart2 },
];

export function DashboardChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const activeHref = pathname.startsWith("/dashboard/insights")
    ? "/dashboard/insights"
    : "/dashboard";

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
              className="hidden items-center gap-1 sm:flex"
              aria-label="Dashboard sections"
            >
              {SECTIONS.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={href === activeHref ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    href === activeHref
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  {label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1.5">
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
              Log out
            </a>
          </div>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>

      {/* Phones: bottom tab bar. globals.css reserves its height on <body>. */}
      <nav
        data-tab-bar
        className="bg-background fixed inset-x-0 bottom-0 z-40 grid h-(--tab-bar-height) grid-cols-2 border-t sm:hidden"
        aria-label="Dashboard sections"
      >
        {SECTIONS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={href === activeHref ? "page" : undefined}
            className={cn(
              "focus-visible:ring-ring flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset",
              href === activeHref ? "text-foreground" : "text-muted-foreground",
            )}
          >
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
