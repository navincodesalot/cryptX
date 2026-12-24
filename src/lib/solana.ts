import {
  clusterApiUrl,
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import type { PublicKey } from "@solana/web3.js";
import bs58 from "bs58";

export function getConnection(): Connection {
  const rpc = process.env.SOLANA_RPC_URL ?? clusterApiUrl("testnet");
  return new Connection(rpc, "confirmed");
}

function loadKeypair(secret: string): Keypair {
  return Keypair.fromSecretKey(bs58.decode(secret));
}

export function getWalletA(): Keypair {
  const secret = process.env.WALLET_A_SECRET;
  if (!secret) throw new Error("WALLET_A_SECRET not set");
  return loadKeypair(secret);
}

export function getWalletB(): Keypair {
  const secret = process.env.WALLET_B_SECRET;
  if (!secret) throw new Error("WALLET_B_SECRET not set");
  return loadKeypair(secret);
}

export async function getBalance(pubkey: PublicKey): Promise<number> {
  const connection = getConnection();
  const lamports = await connection.getBalance(pubkey);
  return lamports / LAMPORTS_PER_SOL;
}

export function solToLamports(sol: number): number {
  return Math.round(sol * LAMPORTS_PER_SOL);
}

/**
 * Pass the blockhash the device approved to send exactly that transaction. Sending
 * it twice gives the same signature, so Solana only ever processes it once.
 */
export async function sendTransfer(
  from: Keypair,
  to: PublicKey,
  lamports: number,
  approvedBlockhash?: string,
): Promise<string> {
  const connection = getConnection();
  const latest = await connection.getLatestBlockhash();
  const blockhash = approvedBlockhash ?? latest.blockhash;

  const tx = new Transaction({
    recentBlockhash: blockhash,
    feePayer: from.publicKey,
  }).add(
    SystemProgram.transfer({
      fromPubkey: from.publicKey,
      toPubkey: to,
      lamports,
    }),
  );

  tx.sign(from);

  const sig = await connection.sendRawTransaction(tx.serialize());
  await connection.confirmTransaction(
    {
      signature: sig,
      blockhash,
      lastValidBlockHeight: latest.lastValidBlockHeight,
    },
    "confirmed",
  );

  return sig;
}
