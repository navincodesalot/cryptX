/** SipHash-2-4 with a 64-bit tag. Must match cx_siphash24 in firmware/ledger/ledger.ino. */

const MASK64 = (1n << 64n) - 1n;

export function u64ToLe(x: bigint): Uint8Array {
  const out = new Uint8Array(8);
  let v = x & MASK64;
  for (let i = 0; i < 8; i++) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return out;
}

function u8To64Le(p: Uint8Array, off: number): bigint {
  let v = 0n;
  for (let i = 0; i < 8; i++) v |= BigInt(p[off + i]!) << (8n * BigInt(i));
  return v & MASK64;
}

function rotl(x: bigint, b: number): bigint {
  return ((x << BigInt(b)) | (x >> BigInt(64 - b))) & MASK64;
}

function sipRound(
  v0: bigint,
  v1: bigint,
  v2: bigint,
  v3: bigint,
): [bigint, bigint, bigint, bigint] {
  let a = v0,
    b = v1,
    c = v2,
    d = v3;
  a = (a + b) & MASK64;
  b = rotl(b, 13);
  b ^= a;
  a = rotl(a, 32);
  c = (c + d) & MASK64;
  d = rotl(d, 16);
  d ^= c;
  a = (a + d) & MASK64;
  d = rotl(d, 21);
  d ^= a;
  c = (c + b) & MASK64;
  b = rotl(b, 17);
  b ^= c;
  c = rotl(c, 32);
  return [a, b, c, d];
}

/** SipHash-2-4, 64-bit tag (test: zero key, empty msg → 1e924b9d737700d7). */
export function siphash24(key16: Uint8Array, msg: Uint8Array): bigint {
  const k0 = u8To64Le(key16, 0);
  const k1 = u8To64Le(key16, 8);
  let v0 = k0 ^ 0x736f6d6570736575n;
  let v1 = k1 ^ 0x646f72616e646f6dn;
  let v2 = k0 ^ 0x6c7967656e657261n;
  let v3 = k1 ^ 0x7465646279746573n;
  let off = 0;
  const len = msg.length;
  const left = len & 7;
  const end = len - left;
  while (off < end) {
    const m = u8To64Le(msg, off);
    v3 ^= m;
    for (let i = 0; i < 2; i++) [v0, v1, v2, v3] = sipRound(v0, v1, v2, v3);
    v0 ^= m;
    off += 8;
  }
  let b = (BigInt(len) << 56n) & MASK64;
  for (let i = 0; i < left; i++) b |= BigInt(msg[off + i]!) << (8n * BigInt(i));
  v3 ^= b;
  for (let i = 0; i < 2; i++) [v0, v1, v2, v3] = sipRound(v0, v1, v2, v3);
  v0 ^= b;
  v2 ^= 0xffn;
  for (let i = 0; i < 4; i++) [v0, v1, v2, v3] = sipRound(v0, v1, v2, v3);
  return (v0 ^ v1 ^ v2 ^ v3) & MASK64;
}
