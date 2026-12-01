# Bluma

Offline International Draughts (Dama) game. React Native (Expo) + TypeScript, Android-first, all data in local SQLite.
The game uses the 10×10 International Draughts ruleset and a dark emerald + gold theme.

## Run it

```bash
npm install
npx expo install --fix      # aligns every Expo/React Native package to one compatible version set
npx expo start --android    # opens in Expo Go or an emulator
npm test                    # engine + bracket tests (no phone needed)
```

Expo Go is enough for everything except real Bluetooth. For Bluetooth you will need a development build
(`npx expo run:android`) because it uses native code.

## What works now

- Splash, local profile create/select/rename/delete (no accounts, no passwords)
- Home, Play modes, Profile, Settings (rules text, data export via the share sheet, delete profile)
- Game board: pass-and-play and vs Computer (easy / medium / hard), undo, hint, resign, resume after app close
- Match history, device-local leaderboard (labelled "on this device")
- Knockout tournaments on one phone: deterministic bracket, byes, transactional + idempotent result recording
- Bluetooth screens (discovery, connection request) running on a simulated transport

## What is NOT done

1. **International Draughts draw adjudication is simplified.** The app supports the 10×10 board, flying kings,
   backward captures, maximum-capture requirement, promotion during captures, and the 25-move progress rule.
   Threefold repetition and specialized endgame draw rules are not implemented.
2. **Real Bluetooth.** `src/bluetooth/transport.ts` defines the `Transport` interface; `MockTransport` fakes peers.
   `protocol.ts` already has the message envelope, validation and sequence handling. Next step is the proof of
   concept with Google Nearby Connections (or a classic-Bluetooth module), then implement `Transport` and call `setTransport()`.
3. Timers/clocks, sound, profile photos, import of exported data, localisation (Amharic), app icon and splash images.
4. This code was written and its engine tested outside a phone. The UI has not been run on a device yet, so expect
   to fix small type or layout issues on first run.

## Structure

```
src/domain      pure TypeScript: rules, engine, AI, tournament bracket (no React, fully tested)
src/data        SQLite schema + migrations, repositories
src/bluetooth   transport interface, protocol envelope, mock transport
src/screens     one file per screen
src/components  gold buttons, cards, avatar, board
src/theme       colours and spacing
tests           npm test
```
