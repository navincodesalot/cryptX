import { readFile } from "node:fs/promises";
import path from "node:path";

import { ImageResponse } from "next/og";

export const alt =
  "cryptX: no transfer goes out until you press the button. A 16x2 LCD asks for the PIN.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FONT_DIR = path.join(process.cwd(), "node_modules/geist/dist/fonts");
const COLS = 16;

function LcdRow({ text }: { text: string }) {
  const cells = text.padEnd(COLS, " ").slice(0, COLS).split("");
  return (
    <div style={{ display: "flex", gap: 3 }}>
      {cells.map((ch, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 22,
            height: 36,
            borderRadius: 2,
            background: "rgba(27,42,58,0.07)",
            color: "#132233",
            fontFamily: "Geist Mono",
            fontSize: 28,
          }}
        >
          {ch}
        </div>
      ))}
    </div>
  );
}

function HwButton({ n }: { n: number }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
      }}
    >
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 999,
          border: "1px solid #09090b",
          background:
            "radial-gradient(circle at 35% 30%, #3a3a40 0%, #16161a 100%)",
          boxShadow: "0 3px 0 #000",
        }}
      />
      <div style={{ fontSize: 14, color: "#71717a", fontFamily: "Geist Mono" }}>
        {`BTN ${n}`}
      </div>
    </div>
  );
}

export default async function OpengraphImage() {
  const [sans, sansSemi, mono] = await Promise.all([
    readFile(path.join(FONT_DIR, "geist-sans/Geist-Regular.ttf")),
    readFile(path.join(FONT_DIR, "geist-sans/Geist-SemiBold.ttf")),
    readFile(path.join(FONT_DIR, "geist-mono/GeistMono-Regular.ttf")),
  ]);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#0d0d0f",
        color: "#f4f4f5",
        fontFamily: "Geist",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: "Geist Mono",
          fontSize: 22,
        }}
      >
        <div style={{ display: "flex", color: "#f4f4f5" }}>cryptX</div>
        <div style={{ display: "flex", color: "#71717a" }}>
          Arduino Uno · Solana testnet
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 40,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 24,
            width: 520,
          }}
        >
          <div
            style={{
              fontSize: 60,
              fontWeight: 600,
              lineHeight: 1.08,
              letterSpacing: -1.5,
            }}
          >
            No transfer goes out until you press the button.
          </div>
          <div style={{ fontSize: 24, color: "#a1a1aa", lineHeight: 1.4 }}>
            A hardware wallet built from an Arduino. Every Solana transfer waits
            for a PIN on the device.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 24,
            padding: 24,
            borderRadius: 16,
            border: "1px solid #27272a",
            background: "#141416",
          }}
        >
          <div
            style={{
              display: "flex",
              padding: 12,
              borderRadius: 8,
              background: "#000",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
                padding: 10,
                borderRadius: 4,
                background: "#cfdde6",
              }}
            >
              <LcdRow text="Sign: Enter PIN" />
              <LcdRow text="****__" />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 56 }}>
            <HwButton n={1} />
            <HwButton n={2} />
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          fontFamily: "Geist Mono",
          fontSize: 18,
          color: "#52525b",
        }}
      >
        Open source · github.com/navincodesalot/cryptX
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Geist", data: sans, weight: 400, style: "normal" },
        { name: "Geist", data: sansSemi, weight: 600, style: "normal" },
        { name: "Geist Mono", data: mono, weight: 400, style: "normal" },
      ],
    },
  );
}
