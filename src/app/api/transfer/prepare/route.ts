import { NextResponse } from "next/server";
import bs58 from "bs58";
import { z } from "zod";

import { getLedgerKey } from "@/lib/security/ledgerApproval";
import { getAuditDeviceId, isRequestBlocked } from "@/lib/security/requestGate";
import { canSendTransfers } from "@/lib/security/transferAccess";
import { getConnection, solToLamports } from "@/lib/solana";

const schema = z.object({
  from: z.enum(["A", "B"]),
  amount: z.number().positive().max(10),
});

/** Step 1 of a hardware transfer: what the device has to approve. Nothing is sent. */
export async function POST(req: Request) {
  const { ip, deviceId } = await getAuditDeviceId(req);
  if (await isRequestBlocked(ip, deviceId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!(await canSendTransfers())) {
    return NextResponse.json(
      { error: "Your account isn't approved to send transfers." },
      { status: 403 },
    );
  }

  try {
    const { from, amount } = schema.parse(await req.json());
    getLedgerKey(from); // fail now rather than after the PIN
    const lamports = solToLamports(amount);
    if (lamports === 0) throw new Error("That amount is too small to send.");

    const { blockhash } = await getConnection().getLatestBlockhash();
    return NextResponse.json({
      lamports,
      blockhash: Buffer.from(bs58.decode(blockhash)).toString("hex"),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
