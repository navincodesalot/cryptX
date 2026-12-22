<h1 align="center">cryptX</h1>

<p align="center">
  A two-button hardware wallet built from an Arduino Uno.<br />
  No Solana transfer goes out until you enter your PIN on the device.
</p>

<p align="center">
  <a href="https://cryptx.work"><strong>cryptx.work</strong></a> ·
  <a href="https://www.youtube.com/watch?v=ckU2XB6r1WQ">Demo video</a> ·
  <a href="#getting-started">Run it locally</a>
</p>

<p align="center">
  🏆 <strong>Best Financial Hack</strong> (Capital One) and <strong>2nd place, App Dev track</strong> at Bitcamp 2026
</p>

<p align="center">
  <a href="https://www.youtube.com/watch?v=ckU2XB6r1WQ">
    <img src="https://img.youtube.com/vi/ckU2XB6r1WQ/hqdefault.jpg" alt="cryptX demo video on YouTube" width="640" />
  </a>
</p>

---

## What it is

cryptX pairs an Arduino Uno, a 16×2 LCD and two buttons with a Next.js dashboard. The dashboard holds two Solana testnet wallets, **Ledger A** and **Ledger B**. When you press **Send**, the transfer waits until the matching device approves it with a 6-press PIN. Three wrong PINs lock the device until you recover it with your 12-word seed phrase.

The name comes from the _cryptex_, a puzzle box that only opens with the right combination.

> [!IMPORTANT]
> **cryptX is an approval device, not a signer (yet).** The Arduino Uno can't run Ed25519, so the Solana keypairs live on the server and the server signs each transaction **after** the device approves it. The device controls _whether_ a transfer happens, not the key itself. Moving signing onto the device is the first item in [What's next](#whats-next). Testnet only; don't put real funds anywhere near it.

## Features

- **Hardware approval for every transfer.** The dashboard asks the device to sign; the device shows `Sign: Enter PIN` and nothing is sent until the PIN is right. Cancel on the device, or let it time out, and the transfer is dropped.
- **PIN and seed setup on the device.** First boot walks through setting a 6-press PIN (buttons 1 and 2) and generates 12 seed words from the BIP-39 English list, shown once in the dashboard to write down.
- **Lockout and recovery.** Three wrong PINs put the device in a wiped state. Recovery checks your seed words, then issues a new seed and PIN.
- **Device authentication.** Each time the dashboard connects, it challenges the device with a fresh nonce and checks a SipHash-2-4 response keyed from the chip's signature bytes and an EEPROM salt.
- **Tamper-evident activity log.** Connections, PIN results, approvals and transfers are written to MongoDB as an append-only, hash-chained log.
- **Automatic blocking.** Rule-based checks flag request floods, repeated auth failures, transfer spam and replayed nonces, and blacklist the IP or device.
- **AI risk report.** The Insights page sends a device's recent log to Gemini and shows a summary, flagged behaviors and a clear / monitor / blacklist recommendation.
- **Live wallet view.** Balances and on-chain history for both ledgers, with Solana Explorer links.

## How a transfer works

```
Dashboard (browser)            Ledger (Arduino, USB serial)         Server (Next.js API)
───────────────────            ────────────────────────────         ────────────────────
CHALLENGE  ─────────────────▶  NONCE:<8 bytes>
AUTH <SipHash response> ────▶  checks it, unlocks
Send pressed ───────────────▶  SIGN  →  LCD: "Sign: Enter PIN"
                               PIN entered on buttons
            ◀─────────────────  CONFIRMED  (or REJECTED / WIPED / timeout)
POST /api/transfer ─────────────────────────────────────────────▶  checks blacklist,
                                                                    signs with the
                                                                    wallet keypair,
            ◀─────────────────────────────────────────────────────  sends to testnet
```

The browser talks to the device over the [Web Serial API](https://developer.mozilla.org/docs/Web/API/Web_Serial_API) at 115200 baud, so use a Chromium browser (Chrome, Edge, Arc, Brave).

## Hardware

| Part                         | Notes                                        |
| ---------------------------- | -------------------------------------------- |
| Arduino Uno R3 (ATmega328P)  | One per ledger. Two for the full A ↔ B demo. |
| Grove Base Shield            | Optional, makes wiring plug-in.              |
| Grove LCD RGB Backlight 16×2 | I²C: SDA → A4, SCL → A5                      |
| 2 Grove Button modules       | Button 1 → D2, button 2 → D3                 |

## Security model

What cryptX does and doesn't protect against, as built:

| Claim                                    | Status | Detail                                                                                                                      |
| ---------------------------------------- | :----: | --------------------------------------------------------------------------------------------------------------------------- |
| A transfer needs the physical device     |   ✅   | The server only sends after the device returns `CONFIRMED`.                                                                 |
| A transfer needs the PIN                 |   ✅   | PIN is checked on the device. 3 misses lock it.                                                                             |
| Only a known device can connect          |   ✅   | Challenge-response with a fresh nonce on every connection.                                                                  |
| The private key never leaves the device  |   ❌   | Keys are server environment variables (`WALLET_A_SECRET`, `WALLET_B_SECRET`).                                               |
| Seed phrase is a real BIP-39 wallet seed |   ❌   | 12 words drawn from the BIP-39 list, used for device recovery only. No checksum, and it isn't the Solana key.               |
| EEPROM contents are secret               | Partly | Most state is XOR-masked with a device-derived key. Seed word indices are stored plainly so recovery works after a lockout. |

## Fraud detection

Every ledger event goes through `/api/log`, which checks it before storing it:

| Signal         | Trigger                                          |
| -------------- | ------------------------------------------------ |
| Request flood  | 120+ events from one IP in a minute              |
| Auth storm     | 10+ failed device authentications in 15 minutes  |
| Transfer spam  | 60+ sign/send events from one device in a minute |
| Replayed nonce | A challenge nonce the device already used        |

A hit blacklists the IP or device, and blacklisted requests are refused by the transfer, balance and history routes.

Separately, the **Insights** page (`/dashboard/insights`) asks Gemini to read a device's recent log and return a risk level, risky and normal behaviors, and a recommendation. That report is on demand; it doesn't block anything by itself.

## Tech stack

**Dashboard:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui · Solana web3.js · Vercel AI SDK + Gemini · MongoDB · Auth0

**Firmware:** Arduino C++ · `Wire` + `EEPROM` · Grove `rgb_lcd` · SipHash-2-4

## Getting started

### Prerequisites

- Node.js 20.9+ and [pnpm](https://pnpm.io) (the version is pinned in `package.json`)
- A MongoDB database (Atlas free tier works)
- An Auth0 **Regular Web Application**
- A [Gemini API key](https://aistudio.google.com/apikey) (only needed for Insights)
- Two Solana testnet keypairs, funded from a [faucet](https://faucet.solana.com)
- For hardware mode: Arduino IDE and the [Grove LCD RGB Backlight library](https://github.com/Seeed-Studio/Grove_LCD_RGB_Backlight)

### 1. Configure

```bash
cp .env.example .env.local
```

| Variable                                                 | What it is                                                                                    |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `WALLET_A_PUBLIC` / `WALLET_A_SECRET`                    | Ledger A's testnet keypair (secret in base58)                                                 |
| `WALLET_B_PUBLIC` / `WALLET_B_SECRET`                    | Ledger B's testnet keypair                                                                    |
| `SOLANA_RPC_URL`                                         | Defaults to `https://api.testnet.solana.com`                                                  |
| `NEXT_PUBLIC_HARDWARE_MODE`                              | `true` requires the Arduinos; `false` runs without hardware                                   |
| `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET` | From your Auth0 app                                                                           |
| `AUTH0_SECRET`                                           | Any long random string (`openssl rand -hex 32`)                                               |
| `APP_BASE_URL`                                           | `http://localhost:3000` locally, your real domain in production (also used for link previews) |
| `MONGODB_URI`, `MONGODB_DB_NAME`                         | Your MongoDB connection                                                                       |
| `GOOGLE_GENERATIVE_AI_API_KEY`                           | Gemini key for Insights                                                                       |

In Auth0, set the callback URL to `{APP_BASE_URL}/auth/callback` and the logout URL to `{APP_BASE_URL}`.

### 2. Run the dashboard

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

### 3. Flash the ledger (hardware mode)

1. Open `firmware/ledger/ledger.ino` in the Arduino IDE.
2. Install the Grove LCD RGB Backlight library.
3. Select **Arduino Uno** and upload. Repeat for the second board.
4. In the dashboard, click **Connect a ledger**, pick the board's serial port, and follow the setup on the LCD.

## Scripts

| Command             | Does                      |
| ------------------- | ------------------------- |
| `pnpm dev`          | Dev server with Turbopack |
| `pnpm build`        | Production build          |
| `pnpm check`        | ESLint and TypeScript     |
| `pnpm format:write` | Format with Prettier      |

CI runs Prettier, ESLint and TypeScript on every pull request.

## Project structure

```
cryptX/
├── firmware/ledger/ledger.ino   Arduino firmware: PIN, seed, auth, LCD
└── src/
    ├── app/
    │   ├── page.tsx             Landing page
    │   ├── dashboard/           Wallet and Insights pages
    │   └── api/                 Server routes (below)
    ├── components/
    │   ├── landing/             LCD demo on the landing page
    │   ├── status/              404 and error screens
    │   └── ui/                  shadcn/ui components
    └── lib/
        ├── solana.ts            Keypairs, balances, transfers
        ├── ledgerSipAuth.ts     SipHash auth (mirrors the firmware)
        ├── logs/ logging/       Hash-chained event log
        ├── security/            Threat rules and blacklist
        └── mongo/               Database client
```

## API

All routes except the landing page and `/auth/*` need an Auth0 session.

| Route                           | Method | Purpose                                        |
| ------------------------------- | ------ | ---------------------------------------------- |
| `/api/balance`                  | GET    | SOL balances for both ledgers                  |
| `/api/history`                  | GET    | Recent on-chain transfers for both ledgers     |
| `/api/transfer`                 | POST   | Sign and send an approved transfer             |
| `/api/log`                      | POST   | Record a ledger event (runs the threat checks) |
| `/api/session/log`              | POST   | Record a sign-out before the session ends      |
| `/api/logs`                     | GET    | A device's event log                           |
| `/api/logs/[id]`                | GET    | One log entry                                  |
| `/api/insights`                 | GET    | Gemini risk report for a device                |
| `/api/audit/report`             | GET    | Plain-text export of recent log lines          |
| `/api/security/analyze`         | GET    | Recent log rows for review                     |
| `/api/security/blacklist`       | GET    | Blacklist entries                              |
| `/api/security/blacklist/check` | GET    | Whether an IP or device is blocked             |
| `/api/health/mongo`             | GET    | Database health check                          |

## What's next

- **On-device signing.** Move to an ESP32, which can run Ed25519, so the key is generated and kept on the device and the server only relays signed transactions.
- **Real BIP-39 seeds.** Derive the seed with entropy and a checksum, and derive the Solana key from it.
- **Shared blacklist.** Share threat signals across devices.
- **Mainnet.** Only once signing happens on the device.
