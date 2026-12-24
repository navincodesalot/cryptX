// Gives a ledger its secret key: node firmware/make-key.mjs A   (or B)
//
// Keeps the key in .env.local (making one the first time) and writes it to
// firmware/ledger/secrets.h, so flash that board right after running this.
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const id = process.argv[2]?.toUpperCase();
if (id !== "A" && id !== "B") {
  console.error("Usage: node firmware/make-key.mjs <A|B>");
  process.exit(1);
}

const name = `LEDGER_${id}_KEY`;
const envPath = fileURLToPath(new URL("../.env.local", import.meta.url));
const secretsPath = fileURLToPath(
  new URL("./ledger/secrets.h", import.meta.url),
);

const env = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
const line = new RegExp(`^${name}=(.*)$`, "m").exec(env);
let key = line?.[1]?.trim().replace(/^"|"$/g, "") ?? "";

if (key && !/^[0-9a-f]{32}$/i.test(key)) {
  console.error(`${name} in .env.local should be 32 hex characters.`);
  process.exit(1);
}
if (!key) {
  key = randomBytes(16).toString("hex");
  if (line) {
    writeFileSync(envPath, env.replace(line[0], `${name}=${key}`));
  } else {
    appendFileSync(envPath, `${env && !env.endsWith("\n") ? "\n" : ""}${name}=${key}\n`);
  }
}

const bytes = key.match(/../g).map((b) => `0x${b}`);
writeFileSync(
  secretsPath,
  `// Ledger ${id}. Made by firmware/make-key.mjs. Don't commit or share this file.\n#pragma once\n#define LEDGER_KEY { ${bytes.join(", ")} }\n`,
);

console.log(`secrets.h now holds the key for Ledger ${id}.
1. Flash firmware/ledger/ledger.ino to Ledger ${id} now, before running this for the other one.
2. Copy ${name} from .env.local to your hosting provider's environment variables.`);
