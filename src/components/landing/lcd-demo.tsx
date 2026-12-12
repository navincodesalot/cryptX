"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Replica of the Grove 16x2 LCD + two buttons, replaying the firmware's real
 * screens (strings copied from firmware/ledger/ledger.ino) for one transfer:
 * idle -> wrong PIN -> correct PIN -> approved.
 */

type Frame = {
  line1: string;
  line2: string;
  /** Which physical button is held down on this frame, if any. */
  press?: 1 | 2;
  ms: number;
  caption: string;
};

const COLS = 16;

function pinFrames(pin: string, caption: string): Frame[] {
  const frames: Frame[] = [
    { line1: "Sign: Enter PIN", line2: "______", ms: 900, caption },
  ];
  for (let i = 0; i < pin.length; i++) {
    const filled = "*".repeat(i + 1) + "_".repeat(pin.length - i - 1);
    frames.push({
      line1: "Sign: Enter PIN",
      line2: filled,
      press: pin[i] === "1" ? 1 : 2,
      ms: 180,
      caption,
    });
    frames.push({
      line1: "Sign: Enter PIN",
      line2: filled,
      ms: 260,
      caption,
    });
  }
  return frames;
}

const FRAMES: Frame[] = [
  {
    line1: "Ledger A Ready",
    line2: "Awaiting TX...",
    ms: 2200,
    caption: "Paired over USB and idle.",
  },
  ...pinFrames(
    "122112",
    "Send was pressed in the dashboard. PIN goes in on the device.",
  ),
  {
    line1: "Bad PIN",
    line2: "Wrong! 2 left",
    ms: 2000,
    caption: "Wrong PIN. A third miss wipes the device.",
  },
  ...pinFrames("121122", "Second try."),
  {
    line1: "TX Approved!",
    line2: "",
    ms: 1800,
    caption: "Approved. Now the transfer is allowed to go out.",
  },
  {
    line1: "Ledger A Ready",
    line2: "Awaiting TX...",
    ms: 1400,
    caption: "Back to idle.",
  },
];

/** Frame shown when the user prefers reduced motion. */
const STATIC_FRAME: Frame = {
  line1: "Sign: Enter PIN",
  line2: "***___",
  ms: 0,
  caption: "Send was pressed in the dashboard. PIN goes in on the device.",
};

function LcdRow({ text }: { text: string }) {
  const cells = text.padEnd(COLS, " ").slice(0, COLS).split("");
  return (
    <div className="grid grid-cols-16 gap-[2px]">
      {cells.map((ch, i) => (
        <span
          key={i}
          className={cn(
            "flex aspect-[5/8] items-center justify-center rounded-[1px] text-[clamp(11px,2.6vw,19px)] leading-none",
            ch === " "
              ? "bg-[#1b2a3a]/[0.06]"
              : "bg-[#1b2a3a]/[0.06] text-[#132233]",
          )}
        >
          {ch === " " ? " " : ch}
        </span>
      ))}
    </div>
  );
}

/** The black bezel and backlit 16x2 panel on its own, for static screens. */
export function LcdPanel({
  line1,
  line2,
  monoClassName,
}: {
  line1: string;
  line2: string;
  monoClassName?: string;
}) {
  return (
    <div className="rounded-md bg-black p-2.5">
      <div
        className={cn(
          "space-y-[3px] rounded-[3px] bg-[#cfdde6] p-2 shadow-[inset_0_0_18px_rgba(40,70,100,0.35)]",
          monoClassName,
        )}
        role="img"
        aria-label={`LCD reads: ${line1} ${line2}`}
      >
        <LcdRow text={line1} />
        <LcdRow text={line2} />
      </div>
    </div>
  );
}

function HwButton({ n, down }: { n: 1 | 2; down: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span
        className={cn(
          "block size-9 rounded-full border border-zinc-950 transition-[transform,box-shadow] duration-75",
          "bg-[radial-gradient(circle_at_35%_30%,#3a3a40,#16161a)]",
          down
            ? "translate-y-[1px] scale-95 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"
            : "shadow-[0_2px_0_#000,inset_0_1px_0_rgba(255,255,255,0.08)]",
        )}
      />
      <span className="text-[10px] text-zinc-500">BTN {n}</span>
    </div>
  );
}

export function LcdDemo({ monoClassName }: { monoClassName?: string }) {
  const [i, setI] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(
      () => setI((n) => (n + 1) % FRAMES.length),
      FRAMES[i]!.ms,
    );
    return () => clearTimeout(t);
  }, [i, reduced]);

  const frame = reduced ? STATIC_FRAME : FRAMES[i]!;

  return (
    <figure className="w-full">
      <div className="rounded-xl border border-zinc-800 bg-[#141416] p-4 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] sm:p-5">
        <div className="mb-3 flex items-center justify-between text-[10px] tracking-wide text-zinc-500 uppercase">
          <span className={monoClassName}>Grove LCD 16x2</span>
          <span className={cn("flex items-center gap-1.5", monoClassName)}>
            <span className="size-1.5 rounded-full bg-emerald-500" />
            USB
          </span>
        </div>

        <LcdPanel
          line1={frame.line1}
          line2={frame.line2}
          monoClassName={monoClassName}
        />

        <div className="mt-4 flex items-end justify-center gap-10">
          <HwButton n={1} down={frame.press === 1} />
          <HwButton n={2} down={frame.press === 2} />
        </div>
      </div>
      <figcaption className="mt-3 min-h-10 text-sm text-zinc-400">
        {frame.caption}
      </figcaption>
    </figure>
  );
}
