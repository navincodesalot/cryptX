# Flashing a ledger

Each ledger has its own secret key. The device uses it to sign every transfer you approve, and the server uses the same key to check that signature before it sends anything.

You need the Arduino IDE and the [Grove LCD RGB Backlight library](https://github.com/Seeed-Studio/Grove_LCD_RGB_Backlight). Do **one board at a time**:

1. From the project folder, run `node firmware/make-key.mjs A`. It saves `LEDGER_A_KEY` in `.env.local` and writes `firmware/ledger/secrets.h`.
2. Open `firmware/ledger/ledger.ino` and upload it to Ledger A.
3. Run `node firmware/make-key.mjs B`, then upload to Ledger B.
4. Add `LEDGER_A_KEY` and `LEDGER_B_KEY` to your hosting provider's environment variables and redeploy.

Uploading keeps the PIN and seed already on the board. Running the script again reuses the same key. To change a key, clear its line in `.env.local` first, then flash the board and update the host.

Never commit or share `secrets.h` or `.env.local`.

## What this protects, and what it doesn't

- The server refuses a transfer unless the right ledger approved that exact amount. An approval stops working after about a minute and can't be used to send twice.
- The LCD shows the amount before you enter your PIN.
- Someone holding the board can copy its key out of flash over USB unless you set the lock bits (see the notes at the top of `ledger.ino`).
- The wallets' private keys are still on the server.

A device with a PIN can't be factory reset unless its seed phrase was just entered. If you lose both, clear the EEPROM with the Arduino IDE's `eeprom_clear` example, then flash it again.
