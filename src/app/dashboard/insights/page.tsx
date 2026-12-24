"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDashed,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { OrbitLoader } from "@/components/cosmic/orbit-loader";
import { EmptyState, Notice, OfflineNotice } from "@/components/status/notice";
import { useOnline } from "@/hooks/use-online";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface RiskyBehavior {
  label: string;
  count: number;
  severity: "LOW" | "MEDIUM" | "HIGH";
  description: string;
}

interface NormalBehavior {
  label: string;
  description: string;
}

interface InsightsAnalysis {
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  summary: string;
  riskyBehaviors: RiskyBehavior[];
  normalBehaviors: NormalBehavior[];
  recommendation: "CLEAR" | "MONITOR" | "BLACKLIST";
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return (await res.json()) as T;
}

interface InsightsResponse {
  analysis: InsightsAnalysis;
  logCount: number;
}

interface LogEntry {
  id?: string;
  timestamp: string;
  deviceId: string;
  action: string;
  status: string;
  metadata: Record<string, unknown>;
}

interface LogsResponse {
  logs: LogEntry[];
  count: number;
}

/** Raw log table: page size between 10–20 for readability */
const LOGS_PAGE_SIZE = 15;

const RISK_COLORS = {
  LOW: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  MEDIUM: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  HIGH: "bg-destructive/10 text-destructive border-destructive/20",
} as const;

const RECOMMENDATION_LABELS = {
  CLEAR: { label: "Clear", icon: ShieldCheck, color: "text-emerald-400" },
  MONITOR: { label: "Monitor", icon: AlertTriangle, color: "text-amber-400" },
  BLACKLIST: {
    label: "Blacklist",
    icon: ShieldAlert,
    color: "text-destructive",
  },
} as const;

function SeverityBadge({ severity }: { severity: "LOW" | "MEDIUM" | "HIGH" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
        RISK_COLORS[severity],
      )}
    >
      {severity}
    </span>
  );
}

function MetadataPreview({ metadata }: { metadata: Record<string, unknown> }) {
  const [open, setOpen] = useState(false);
  const keys = Object.keys(metadata).filter(
    (k) => k !== "ingestion" && metadata[k] !== undefined,
  );
  if (keys.length === 0)
    return <span className="text-muted-foreground">—</span>;

  const preview = keys
    .slice(0, 2)
    .map((k) => `${k}: ${JSON.stringify(metadata[k])}`)
    .join(", ");

  return (
    <div className="max-w-[260px]">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-left text-[11px]"
      >
        {open ? (
          <ChevronDown className="size-3 shrink-0" />
        ) : (
          <ChevronRight className="size-3 shrink-0" />
        )}
        <span className="truncate">
          {preview}
          {keys.length > 2 ? ` +${keys.length - 2}` : ""}
        </span>
      </button>
      {open && (
        <pre className="bg-muted mt-1 max-h-40 overflow-auto rounded p-2 text-[10px]">
          {JSON.stringify(metadata, null, 2)}
        </pre>
      )}
    </div>
  );
}

export default function InsightsPageWrapper() {
  return (
    <Suspense
      fallback={
        <main className="text-foreground flex min-h-0 flex-1 items-center justify-center bg-transparent">
          <OrbitLoader className="text-muted-foreground size-8" />
        </main>
      }
    >
      <InsightsPage />
    </Suspense>
  );
}

function InsightsPage() {
  const searchParams = useSearchParams();
  const deviceId = searchParams.get("deviceId") ?? "";

  const [analysis, setAnalysis] = useState<InsightsAnalysis | null>(null);
  const [logCount, setLogCount] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loadingAnalysis, setLoadingAnalysis] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [analysisFailed, setAnalysisFailed] = useState(false);
  const [logsFailed, setLogsFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const online = useOnline();
  const [logPage, setLogPage] = useState(0);

  useEffect(() => {
    if (!deviceId.startsWith("ledger-")) return;

    // Ignore answers for a ledger or attempt we've since moved on from.
    let stale = false;
    const query = `deviceId=${encodeURIComponent(deviceId)}`;

    setLoadingAnalysis(true);
    setLoadingLogs(true);
    setAnalysisFailed(false);
    setLogsFailed(false);
    setAnalysis(null);
    setLogs([]);
    setLogPage(0);

    getJson<InsightsResponse>(`/api/insights?${query}`)
      .then((data) => {
        if (stale) return;
        setAnalysis(data.analysis);
        setLogCount(data.logCount);
      })
      .catch(() => {
        if (!stale) setAnalysisFailed(true);
      })
      .finally(() => {
        if (!stale) setLoadingAnalysis(false);
      });

    getJson<LogsResponse>(`/api/logs?${query}&limit=200`)
      .then((data) => {
        if (!stale) setLogs(data.logs ?? []);
      })
      .catch(() => {
        if (!stale) setLogsFailed(true);
      })
      .finally(() => {
        if (!stale) setLoadingLogs(false);
      });

    return () => {
      stale = true;
    };
  }, [deviceId, attempt]);

  useEffect(() => {
    const retry = () => setAttempt((n) => n + 1);
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, []);

  const logPageCount = Math.max(1, Math.ceil(logs.length / LOGS_PAGE_SIZE));

  useEffect(() => {
    const lastPage = Math.max(0, Math.ceil(logs.length / LOGS_PAGE_SIZE) - 1);
    setLogPage((p) => Math.min(p, lastPage));
  }, [logs]);

  const logPageSafe = Math.min(logPage, logPageCount - 1);
  const paginatedLogs = useMemo(() => {
    const start = logPageSafe * LOGS_PAGE_SIZE;
    return logs.slice(start, start + LOGS_PAGE_SIZE);
  }, [logs, logPageSafe]);

  if (!deviceId.startsWith("ledger-")) {
    return (
      <main className="bg-background text-foreground flex min-h-[60vh] items-center justify-center p-6">
        <Card className="max-w-md">
          <CardContent className="space-y-4 py-10 text-center">
            <p className="text-muted-foreground text-sm leading-relaxed">
              Insights are per ledger. Open{" "}
              <span className="text-foreground font-medium">Wallet</span>,
              connect a ledger, and press{" "}
              <span className="text-foreground font-medium">Insights</span> on
              its card. You can also add{" "}
              <code className="bg-muted rounded px-1.5 py-0.5 font-mono text-xs">
                ?deviceId=ledger-A-…
              </code>{" "}
              to the URL.
            </p>
            <a
              href="/dashboard"
              className={buttonVariants({ variant: "default", size: "lg" })}
            >
              Go to Wallet
            </a>
          </CardContent>
        </Card>
      </main>
    );
  }

  // With no events there is nothing to analyse, so the empty event log says it all.
  const shownAnalysis = logCount > 0 ? analysis : null;
  const Rec = shownAnalysis
    ? RECOMMENDATION_LABELS[shownAnalysis.recommendation]
    : null;
  const retryButton = (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setAttempt((n) => n + 1)}
    >
      Try again
    </Button>
  );

  return (
    <main className="text-foreground bg-transparent p-6 pb-12 md:p-10">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
              Device insights
            </h1>
            <p className="text-muted-foreground font-mono text-xs break-all md:text-sm">
              {deviceId}
            </p>
          </div>
          {shownAnalysis && (
            <div className="flex items-center gap-2">
              <SeverityBadge severity={shownAnalysis.riskLevel} />
              {Rec && (
                <Badge variant="outline" className={cn("gap-1.5", Rec.color)}>
                  <Rec.icon className="size-3" />
                  {Rec.label}
                </Badge>
              )}
            </div>
          )}
        </header>

        {/* Loading */}
        {loadingAnalysis && (
          <Card>
            <CardContent className="flex items-center justify-center gap-3 py-12">
              <OrbitLoader className="text-muted-foreground size-5" />
              <p className="text-muted-foreground text-sm">
                Reading this device&rsquo;s event log…
              </p>
            </CardContent>
          </Card>
        )}

        {!online && <OfflineNotice />}

        {online && analysisFailed && (
          <Notice
            icon={AlertTriangle}
            tone={logsFailed ? "error" : "warning"}
            title={
              logsFailed
                ? "Couldn't load this ledger's activity"
                : "The analysis isn't available right now"
            }
            action={retryButton}
          >
            {logsFailed
              ? "The activity log can't be reached. Your wallet still works without it."
              : "The event log below is still complete."}
          </Notice>
        )}

        {/* AI Summary */}
        {shownAnalysis && !loadingAnalysis && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Summary</CardTitle>
                <CardDescription>
                  From the last {logCount} events · written by Gemini
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">
                  {shownAnalysis.summary}
                </p>
              </CardContent>
            </Card>

            {/* Risky Behaviors */}
            {shownAnalysis.riskyBehaviors.length > 0 && (
              <section className="space-y-3">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <ShieldAlert className="text-destructive size-5" />
                  Flagged
                </h2>
                <div className="grid gap-3">
                  {shownAnalysis.riskyBehaviors.map((b, i) => (
                    <Card key={i}>
                      <CardContent className="flex items-start gap-4 py-4">
                        <SeverityBadge severity={b.severity} />
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium">{b.label}</p>
                            <span className="text-muted-foreground text-xs tabular-nums">
                              {b.count} {b.count === 1 ? "time" : "times"}
                            </span>
                          </div>
                          <p className="text-muted-foreground text-xs leading-relaxed">
                            {b.description}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Normal Behaviors */}
            {shownAnalysis.normalBehaviors.length > 0 && (
              <section className="space-y-3">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <ShieldCheck className="size-5 text-emerald-400" />
                  Looks normal
                </h2>
                <Card>
                  <CardContent className="space-y-3 py-4">
                    {shownAnalysis.normalBehaviors.map((b, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                        <div className="space-y-0.5">
                          <p className="text-sm font-medium">{b.label}</p>
                          <p className="text-muted-foreground text-xs">
                            {b.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </section>
            )}
          </>
        )}

        {/* Raw Log Table */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Event log</h2>
            {loadingLogs && (
              <OrbitLoader className="text-muted-foreground size-4" />
            )}
          </div>

          {logs.length === 0 ? (
            loadingLogs ? (
              <Card>
                <CardContent className="text-muted-foreground py-10 text-center text-sm">
                  Loading events…
                </CardContent>
              </Card>
            ) : logsFailed ? (
              <EmptyState
                title="Events aren't available right now"
                action={!analysisFailed && retryButton}
              >
                This doesn&apos;t mean the ledger has no activity. The log just
                couldn&apos;t be loaded.
              </EmptyState>
            ) : (
              <EmptyState
                title="No events yet"
                action={
                  <a
                    href="/dashboard"
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    Go to Wallet
                  </a>
                }
              >
                Connect this ledger on the Wallet page or send a transfer. New
                events can take about 30 seconds to show up.
              </EmptyState>
            )
          ) : (
            <Card className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-8" />
                      <TableHead>Time</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedLogs.map((log, i) => (
                      <TableRow
                        key={log.id ?? `${logPageSafe * LOGS_PAGE_SIZE + i}`}
                      >
                        <TableCell>
                          {log.status === "SUCCESS" ? (
                            <CheckCircle2 className="size-3.5 text-emerald-400" />
                          ) : log.status === "FAIL" ? (
                            <AlertTriangle className="text-destructive size-3.5" />
                          ) : (
                            <CircleDashed className="text-muted-foreground size-3.5" />
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs tabular-nums">
                          <LogTimestamp iso={log.timestamp} />
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              log.action === "MALICIOUS_ACTIVITY"
                                ? "destructive"
                                : "secondary"
                            }
                            className="text-[10px]"
                          >
                            {log.action}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">{log.status}</TableCell>
                        <TableCell>
                          <MetadataPreview metadata={log.metadata ?? {}} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {logs.length > 0 && (
                <div className="bg-muted/30 border-border flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-muted-foreground text-xs tabular-nums">
                    Showing{" "}
                    <span className="text-foreground font-medium">
                      {logPageSafe * LOGS_PAGE_SIZE + 1}–
                      {Math.min(
                        (logPageSafe + 1) * LOGS_PAGE_SIZE,
                        logs.length,
                      )}
                    </span>{" "}
                    of <span className="text-foreground">{logs.length}</span>{" "}
                    {logs.length === 1 ? "entry" : "entries"}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={logPageSafe <= 0}
                      onClick={() => setLogPage((p) => Math.max(0, p - 1))}
                    >
                      Previous
                    </Button>
                    <span className="text-muted-foreground px-1 text-xs tabular-nums">
                      Page {logPageSafe + 1} of {logPageCount}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={logPageSafe >= logPageCount - 1}
                      onClick={() =>
                        setLogPage((p) => Math.min(logPageCount - 1, p + 1))
                      }
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          )}
        </section>
      </div>
    </main>
  );
}

function LogTimestamp({ iso }: { iso: string }) {
  const label = useMemo(() => {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "medium",
    });
  }, [iso]);
  return <span suppressHydrationWarning>{label}</span>;
}
