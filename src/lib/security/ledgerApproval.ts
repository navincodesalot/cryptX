import { timingSafeEqual } from "node:crypto";

import { siphash24, u64ToLe } from "@/lib/siphash";

export type LedgerId = "A" | "B";

export interface TransferToApprove {
  from: LedgerId;
  lamports: bigint;
  /** 32 bytes. Ties the approval to one transaction, which expires with it. */
  blockhash: Uint8Array;
}

/** The key `firmware/make-key.mjs` gave this ledger. */
export function getLedgerKey(id: LedgerId): Uint8Array {
  const name = `LEDGER_${id}_KEY`;
  const hex = process.env[name]?.trim() ?? "";
  if (!/^[0-9a-f]{32}$/i.test(hex)) {
    throw new Error(`${name} is missing or isn't 32 hex characters`);
  }
  return Uint8Array.from(Buffer.from(hex, "hex"));
}

/** What the device returns after the right PIN. Keep in sync with loadTransfer in ledger.ino. */
export function computeApproval(
  key: Uint8Array,
  { from, lamports, blockhash }: TransferToApprove,
): Uint8Array {
  const message = new Uint8Array(42);
  message[0] = 0x01;
  message[1] = from.charCodeAt(0);
  message.set(u64ToLe(lamports), 2);
  message.set(blockhash, 10);
  return u64ToLe(siphash24(key, message));
}

export function isApprovalValid(
  key: Uint8Array,
  transfer: TransferToApprove,
  approvalHex: string,
): boolean {
  if (!/^[0-9a-f]{16}$/i.test(approvalHex)) return false;
  return timingSafeEqual(
    Buffer.from(approvalHex, "hex"),
    computeApproval(key, transfer),
  );
}
