"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const EXPLORER_TX = (sig: string) =>
  `https://explorer.solana.com/tx/${sig}?cluster=testnet`;

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** "just now", "2 min. ago", "yesterday"… from a unix-seconds timestamp. */
function relativeLabel(blockTime: number, nowMs: number) {
  const diff = Math.round(blockTime - nowMs / 1000);
  if (Math.abs(diff) < 45) return "just now";
  for (const [unit, secs] of UNITS) {
    if (Math.abs(diff) >= secs || unit === "minute") {
      return rtf.format(Math.round(diff / secs), unit);
    }
  }
  return "just now";
}

/** Re-renders every 30s so "2 min ago" stays current. */
function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Relative chain time; hover shows the full local date and time. */
export function TxRelativeTime({ blockTime }: { blockTime: number | null }) {
  const now = useNow();

  if (blockTime == null) {
    return <span className="text-muted-foreground">Pending</span>;
  }

  const full = new Date(blockTime * 1000).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "medium",
  });

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <time
            dateTime={new Date(blockTime * 1000).toISOString()}
            className="cursor-default whitespace-nowrap"
          />
        }
      >
        {/* Server and first client render skip the clock to avoid a hydration mismatch. */}
        {now == null ? full : relativeLabel(blockTime, now)}
      </TooltipTrigger>
      <TooltipContent side="top">{full}</TooltipContent>
    </Tooltip>
  );
}

/** Small status pill: green Confirmed / red Failed. */
export function TxStatusBadge({ status }: { status: "success" | "failed" }) {
  const ok = status === "success";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        ok
          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
          : "border-red-500/25 bg-red-500/10 text-red-300",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          ok ? "bg-emerald-400" : "bg-red-400",
        )}
      />
      {ok ? "Confirmed" : "Failed"}
    </span>
  );
}

/** Shortened signature linking to Solana Explorer, plus a copy button. */
export function TxSignatureCell({ signature }: { signature: string }) {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(signature);
      setCopied(true);
      toast.success("Signature copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy");
    }
  }, [signature]);

  return (
    <div className="flex items-center gap-1">
      <a
        href={EXPLORER_TX(signature)}
        target="_blank"
        rel="noopener noreferrer"
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex items-center gap-1 rounded px-1 py-0.5 font-mono text-xs whitespace-nowrap underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:outline-none"
        aria-label={`View transaction ${signature} on Solana Explorer`}
      >
        {signature.slice(0, 4)}…{signature.slice(-4)}
        <ExternalLink className="size-3" />
      </a>
      <button
        type="button"
        onClick={() => void copy()}
        className="text-muted-foreground hover:text-foreground hover:bg-muted/50 focus-visible:ring-ring inline-flex rounded p-1 transition-colors focus-visible:ring-2 focus-visible:outline-none"
        aria-label="Copy transaction signature"
      >
        {copied ? (
          <Check className="size-3 text-emerald-400" />
        ) : (
          <Copy className="size-3" />
        )}
      </button>
    </div>
  );
}
