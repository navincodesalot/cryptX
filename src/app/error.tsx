"use client";

import { useEffect } from "react";
import Link from "next/link";

import { StatusScreen } from "@/components/status/status-screen";
import { Button, buttonVariants } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusScreen
      line1="Host error"
      line2="Nothing sent"
      title="This page hit an error."
      actions={
        <>
          <Button onClick={reset}>Try again</Button>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            Back to home
          </Link>
        </>
      }
    >
      Nothing was signed or sent. If it keeps happening, reload the page and
      reconnect your ledger.
      {error.digest && (
        <span className="mt-3 block font-mono text-xs">ref {error.digest}</span>
      )}
    </StatusScreen>
  );
}
