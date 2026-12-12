import "@/styles/globals.css";

import { type Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { AppProviders } from "@/components/providers/app-providers";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";

const SITE_URL =
  process.env.APP_BASE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

const DESCRIPTION =
  "A hardware wallet built on an Arduino Uno. Every Solana testnet transfer waits for a button press on the device.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "cryptX · Arduino hardware wallet",
    template: "%s · cryptX",
  },
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: "cryptX",
    title: "cryptX · Arduino hardware wallet",
    description: DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "cryptX · Arduino hardware wallet",
    description: DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={cn("dark", GeistSans.variable)}
      suppressHydrationWarning
    >
      <body
        className={cn(
          GeistSans.className,
          "bg-background text-foreground flex min-h-svh flex-col antialiased",
        )}
        suppressHydrationWarning
      >
        <AppProviders>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
          <Toaster richColors />
          <footer className="border-border shrink-0 border-t py-4 text-center">
            <a
              href="https://github.com/navincodesalot/cryptx/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground text-xs transition-colors"
            >
              built by moonshot
            </a>
          </footer>
        </AppProviders>
      </body>
    </html>
  );
}
