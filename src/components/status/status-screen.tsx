import { GeistMono } from "geist/font/mono";

import { LcdPanel } from "@/components/landing/lcd-demo";

/** Full-height message screen with the device LCD, used by 404 and error pages. */
export function StatusScreen({
  line1,
  line2,
  title,
  children,
  actions,
}: {
  line1: string;
  line2: string;
  title: string;
  children: React.ReactNode;
  actions: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="rounded-xl border border-zinc-800 bg-[#141416] p-4">
          <LcdPanel
            line1={line1}
            line2={line2}
            monoClassName={GeistMono.className}
          />
        </div>
        <h1 className="mt-8 text-xl font-semibold tracking-tight">{title}</h1>
        <div className="text-muted-foreground mt-2 text-sm leading-relaxed">
          {children}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>
      </div>
    </main>
  );
}
