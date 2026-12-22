"use client";

import "@/styles/globals.css";

import { useEffect } from "react";
import { GeistSans } from "geist/font/sans";

import { StatusScreen } from "@/components/status/status-screen";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Replaces the root layout when the layout itself throws, so it must render
 * its own <html> and <body> and load the global styles again.
 */
export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className={cn("dark", GeistSans.variable)}>
      <head>
        <title>Error · cryptX</title>
      </head>
      <body
        className={cn(
          GeistSans.className,
          "bg-background text-foreground flex min-h-svh flex-col antialiased",
        )}
      >
        <StatusScreen
          line1="Host error"
          line2="Nothing sent"
          title="cryptX failed to load."
          actions={
            <>
              {/* A layout error usually survives reset(), so do a full reload. */}
              <Button onClick={() => window.location.reload()}>Reload</Button>
              {/* Plain link on purpose: client navigation needs the layout that just failed. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a
                href="/"
                className="text-muted-foreground hover:text-foreground text-sm transition-colors"
              >
                Back to home
              </a>
            </>
          }
        >
          Nothing was signed or sent. Reload the page; if it keeps happening,
          reconnect your ledger and try again later.
          {error.digest && (
            <span className="mt-3 block font-mono text-xs">
              ref {error.digest}
            </span>
          )}
        </StatusScreen>
      </body>
    </html>
  );
}
