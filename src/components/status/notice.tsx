import { type LucideIcon, WifiOff } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** One-row banner: something is wrong, and here is what to do about it. */
export function Notice({
  icon: Icon,
  tone = "warning",
  title,
  children,
  action,
}: {
  icon: LucideIcon;
  tone?: "warning" | "error";
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Card
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "py-3",
        tone === "error" ? "ring-destructive/50" : "ring-amber-500/40",
      )}
    >
      <CardContent className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Icon
          className={cn(
            "size-5 shrink-0",
            tone === "error" ? "text-destructive" : "text-amber-400",
          )}
        />
        <div className="min-w-0 flex-1 basis-52">
          <p className="text-sm font-medium">{title}</p>
          <p className="text-muted-foreground text-xs leading-relaxed">
            {children}
          </p>
        </div>
        {action}
      </CardContent>
    </Card>
  );
}

export function OfflineNotice() {
  return (
    <Notice icon={WifiOff} title="You're offline">
      What you see may be out of date. This page refreshes when your connection
      comes back.
    </Notice>
  );
}

/** Centered card for a list with nothing in it, or one that failed to load. */
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-1 py-8 text-center">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
          {children}
        </p>
        {action && <div className="mt-3">{action}</div>}
      </CardContent>
    </Card>
  );
}
