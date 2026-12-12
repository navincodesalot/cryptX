import Link from "next/link";

import { StatusScreen } from "@/components/status/status-screen";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <StatusScreen
      line1="Error 404"
      line2="No such page"
      title="Nothing lives at this address."
      actions={
        <>
          <Link href="/" className={buttonVariants({ variant: "default" })}>
            Back to home
          </Link>
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "outline" })}
          >
            Open wallet
          </Link>
        </>
      }
    >
      The link may be old, or the URL has a typo.
    </StatusScreen>
  );
}
