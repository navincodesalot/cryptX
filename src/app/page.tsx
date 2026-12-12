import { GeistMono } from "geist/font/mono";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LcdDemo } from "@/components/landing/lcd-demo";
import { auth0 } from "@/lib/auth0";
import { cn } from "@/lib/utils";

const POST_LOGIN = "/dashboard";
const SIGNUP_HREF = `/auth/login?screen_hint=signup&returnTo=${encodeURIComponent(POST_LOGIN)}`;
const LOGIN_HREF = `/auth/login?returnTo=${encodeURIComponent(POST_LOGIN)}`;
const REPO_HREF = "https://github.com/navincodesalot/cryptX";
const DEMO_HREF = "https://www.youtube.com/watch?v=ckU2XB6r1WQ";

const mono = GeistMono.className;

/** What actually crosses the USB cable when you press Send (see dashboard/page.tsx + ledger.ino). */
const SEND_TRACE: { dir: "out" | "in" | "net"; line: string; note: string }[] =
  [
    {
      dir: "out",
      line: "SIGN",
      note: "Dashboard asks the ledger to approve a transfer.",
    },
    {
      dir: "in",
      line: "STATE:SIGNING",
      note: "LCD switches to the PIN prompt. A 30 second window starts.",
    },
    {
      dir: "in",
      line: "PIN_PROGRESS:1 … 6",
      note: "One line per button press. The PIN itself never goes over USB.",
    },
    {
      dir: "in",
      line: "CONFIRMED",
      note: "Correct PIN. Otherwise REJECTED, WIPED, or a timeout.",
    },
    {
      dir: "net",
      line: "POST /api/transfer",
      note: "Only now is the transfer sent to Solana testnet.",
    },
  ];

const SAFEGUARDS: { when: string; what: string }[] = [
  {
    when: "3 wrong PINs",
    what: "The device erases its EEPROM. Getting back in takes the 12-word BIP-39 phrase it showed you at setup.",
  },
  {
    when: "Every connection",
    what: "The ledger has to answer a fresh SipHash-2-4 challenge keyed to its own chip, so a recorded session can't be replayed.",
  },
  {
    when: "Mid-signing",
    what: "Hold a button for five seconds to cancel. The LCD counts it down.",
  },
  {
    when: "Every event",
    what: "Connects, PIN failures and signings are logged. Gemini reads the log, and a device it flags is blacklisted before its next transfer.",
  },
];

function TraceDir({ dir }: { dir: "out" | "in" | "net" }) {
  if (dir === "out") return <span className="text-sky-400">host →</span>;
  if (dir === "in") return <span className="text-emerald-400">← ledger</span>;
  return <span className="text-zinc-500">server</span>;
}

const sectionGrid =
  "mx-auto grid w-full max-w-5xl gap-8 px-5 py-16 md:grid-cols-[15rem_1fr] md:gap-10 md:px-8 md:py-20";

export default async function LandingPage() {
  const session = await auth0.getSession();
  if (session) {
    redirect(POST_LOGIN);
  }

  return (
    <main data-landing className="flex-1 bg-[#0d0d0f] text-zinc-100">
      <div className="mx-auto w-full max-w-5xl px-5 md:px-8">
        <nav className="flex items-center justify-between py-5">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            cryptX
          </Link>
          <div className="flex items-center gap-5 text-sm">
            <a
              href={REPO_HREF}
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-400 transition-colors hover:text-zinc-100"
            >
              Source
            </a>
            <a
              href={LOGIN_HREF}
              className="text-zinc-400 transition-colors hover:text-zinc-100"
            >
              Log in
            </a>
          </div>
        </nav>

        <section className="grid items-center gap-12 pt-8 pb-16 md:grid-cols-[1.05fr_1fr] md:gap-14 md:pt-16 md:pb-24">
          <div>
            <p className={cn("text-xs text-zinc-500", mono)}>
              Arduino Uno · Solana testnet
            </p>
            <h1 className="mt-4 text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-5xl md:text-[3.4rem]">
              No transfer goes out until you press the button.
            </h1>
            <p className="mt-6 max-w-[34rem] text-[17px] leading-relaxed text-zinc-400">
              cryptX is a hardware wallet we built from an Arduino Uno, a 16×2
              LCD and two push buttons. Press Send in the dashboard and the
              device asks for your 6-digit PIN. Get it wrong three times and it
              wipes itself.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <a
                href={SIGNUP_HREF}
                className="inline-flex h-11 items-center rounded-md bg-zinc-100 px-5 text-sm font-medium text-zinc-950 transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0d0f] focus-visible:outline-none"
              >
                Create an account
              </a>
              <a
                href={DEMO_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-zinc-300 underline decoration-zinc-600 underline-offset-4 transition-colors hover:text-white hover:decoration-zinc-300"
              >
                Watch the demo
              </a>
            </div>
          </div>

          <LcdDemo monoClassName={mono} />
        </section>
      </div>

      <section className="border-t border-zinc-800/80">
        <div className={sectionGrid}>
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              What happens when you press Send
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              The browser talks to the ledger over Web Serial: plain text lines
              at 115200 baud, no driver or desktop app.
            </p>
          </div>
          <ol className="divide-y divide-zinc-800/80 self-start overflow-hidden rounded-lg border border-zinc-800/80 bg-[#111113]">
            {SEND_TRACE.map((row) => (
              <li
                key={row.line}
                className="grid gap-1 px-4 py-3 sm:grid-cols-[5.5rem_10.5rem_1fr] sm:gap-4"
              >
                <span className={cn("text-[13px]", mono)}>
                  <TraceDir dir={row.dir} />
                </span>
                <span className={cn("text-[13px] text-zinc-100", mono)}>
                  {row.line}
                </span>
                <span className="text-sm text-zinc-400">{row.note}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-zinc-800/80">
        <div className={sectionGrid}>
          <h2 className="text-xl font-semibold tracking-tight">
            When something goes wrong
          </h2>
          <dl className="space-y-7">
            {SAFEGUARDS.map((s) => (
              <div
                key={s.when}
                className="grid gap-1 sm:grid-cols-[9.5rem_1fr] sm:gap-6"
              >
                <dt className={cn("pt-0.5 text-[13px] text-zinc-500", mono)}>
                  {s.when}
                </dt>
                <dd className="leading-relaxed text-zinc-300">{s.what}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-t border-zinc-800/80">
        <div className={sectionGrid}>
          <h2 className="text-xl font-semibold tracking-tight">
            Where it stands
          </h2>
          <div className="max-w-2xl space-y-4 leading-relaxed text-zinc-300">
            <p>
              Testnet only. The Uno approves every transfer, but it can&apos;t
              do Ed25519, so for now the server holds the key and signs once the
              device says yes. Porting to an ESP32 moves signing onto the device
              itself.
            </p>
            <p className="text-zinc-400">
              Built at Bitcamp 2026: Best Financial Hack (Capital One) and 2nd
              place in the App Dev track.
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-3 pt-2 text-sm">
              <a
                href={SIGNUP_HREF}
                className="text-zinc-100 underline decoration-zinc-600 underline-offset-4 hover:decoration-zinc-300"
              >
                Create an account
              </a>
              <a
                href={REPO_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-400 underline decoration-zinc-700 underline-offset-4 hover:text-zinc-100 hover:decoration-zinc-400"
              >
                Firmware and dashboard source
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
