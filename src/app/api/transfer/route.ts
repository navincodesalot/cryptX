import { NextResponse } from "next/server";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import bs58 from "bs58";
import { z } from "zod";

import { safeIngestLedgerEvent } from "@/lib/logging/ingest";
import {
  getWalletA,
  getWalletB,
  sendTransfer,
  solToLamports,
} from "@/lib/solana";
import { getLedgerKey, isApprovalValid } from "@/lib/security/ledgerApproval";
import { getAuditDeviceId, isRequestBlocked } from "@/lib/security/requestGate";
import { canSendTransfers } from "@/lib/security/transferAccess";

const HARDWARE_MODE = process.env.NEXT_PUBLIC_HARDWARE_MODE === "true";

/** Without hardware: just the amount. */
const softwareSchema = z.object({
  from: z.enum(["A", "B"]),
  amount: z.number().positive().max(10),
});

/** With hardware: what /api/transfer/prepare returned, plus the device's approval. */
const hardwareSchema = z.object({
  from: z.enum(["A", "B"]),
  lamports: z
    .number()
    .int()
    .positive()
    .max(10 * LAMPORTS_PER_SOL),
  blockhash: z.string().regex(/^[0-9a-f]{64}$/i),
  approval: z.string().regex(/^[0-9a-f]{16}$/i),
});

export async function POST(req: Request) {
  const { ip, deviceId } = await getAuditDeviceId(req);
  if (await isRequestBlocked(ip, deviceId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!(await canSendTransfers())) {
    await safeIngestLedgerEvent(
      {
        ipAddress: ip,
        deviceId,
        action: "SEND_TX",
        status: "FAIL",
        metadata: { route: "/api/transfer", reason: "account_not_approved" },
      },
      { ingestion: "server" },
    );
    return NextResponse.json(
      { error: "Your account isn't approved to send transfers." },
      { status: 403 },
    );
  }

  try {
    const body: unknown = await req.json();
    let from: "A" | "B";
    let lamports: number;
    let blockhash: string | undefined;

    if (HARDWARE_MODE) {
      const approved = hardwareSchema.parse(body);
      const hash = Uint8Array.from(Buffer.from(approved.blockhash, "hex"));
      const valid = isApprovalValid(
        getLedgerKey(approved.from),
        {
          from: approved.from,
          lamports: BigInt(approved.lamports),
          blockhash: hash,
        },
        approved.approval,
      );
      if (!valid) {
        await safeIngestLedgerEvent(
          {
            ipAddress: ip,
            deviceId,
            action: "SEND_TX",
            status: "FAIL",
            metadata: { route: "/api/transfer", reason: "bad_approval" },
          },
          { ingestion: "server" },
        );
        return NextResponse.json(
          {
            error: `Ledger ${approved.from}'s approval didn't check out, so nothing was sent.`,
          },
          { status: 403 },
        );
      }
      ({ from, lamports } = approved);
      blockhash = bs58.encode(hash);
    } else {
      const parsed = softwareSchema.parse(body);
      from = parsed.from;
      lamports = solToLamports(parsed.amount);
    }
    const amount = lamports / LAMPORTS_PER_SOL;

    const walletA = getWalletA();
    const walletB = getWalletB();

    const sender = from === "A" ? walletA : walletB;
    const recipient = from === "A" ? walletB.publicKey : walletA.publicKey;

    const sig = await sendTransfer(
      sender,
      new PublicKey(recipient),
      lamports,
      blockhash,
    );

    await safeIngestLedgerEvent(
      {
        ipAddress: ip,
        deviceId,
        action: "SEND_TX",
        status: "SUCCESS",
        metadata: {
          route: "/api/transfer",
          from,
          amount,
          solanaSignature: sig,
          recipient: recipient.toBase58(),
          cluster: "testnet",
        },
        signatureMaterial: `solana:${sig}`,
      },
      { ingestion: "server" },
    );

    return NextResponse.json({ signature: sig, from, amount });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    await safeIngestLedgerEvent(
      {
        ipAddress: ip,
        deviceId,
        action: "SEND_TX",
        status: "FAIL",
        metadata: { route: "/api/transfer", error: message },
      },
      { ingestion: "server" },
    );
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
