# Bluma

**Offline international draughts (Dama) for Android.** Play the computer, pass the phone to a friend, play a friend over Bluetooth, or run a knockout tournament, all without an account or an internet connection.

Built with React Native (Expo) and TypeScript. All data stays on the device.

---

## Features

| | |
|---|---|
| **Play the computer** | Easy, Medium and Hard levels, with undo, hints and resign |
| **Pass and play** | Two players on one phone |
| **Bluetooth match** | Two phones, no internet |
| **Tournaments** | Knockout brackets with seeding and byes, on one phone or over Bluetooth |
| **Profiles and stats** | Local profiles, match history, win rate and a device leaderboard |
| **Resume** | Close the app mid-game and continue later |
| **Private by design** | No accounts, no ads, no tracking. Data export is available from Settings |

## Game rules

Bluma plays international draughts on an 8×8 board (known as Brazilian draughts):

- 12 pieces each, on the dark squares only.
- Capturing is mandatory, and you must take the sequence that captures the most pieces.
- Men move forward and capture forward or backward.
- A man reaching the far row becomes a king. Kings move any distance diagonally.
- A game is drawn after 25 moves by each player with no capture and no man move.
- Threefold repetition is not implemented yet.

The rules live in `src/domain/rulesets.ts` and the engine in `src/domain/engine.ts`.

## Tech stack

- **Expo SDK 58**, React Native 0.88, React 19
- **TypeScript** (strict) and **Zustand** for app state
- **expo-sqlite** for local storage
- **React Navigation** (stack and tabs)
- **react-native-bluetooth-classic** for Bluetooth (RFCOMM)
- **tsx** for running tests in Node

## Getting started

Requirements: Node 20 or newer, and Android Studio or a physical Android phone.

```bash
npm install
npx expo install --fix      # aligns Expo packages to one compatible set
npm run typecheck
npm test                    # engine, bracket, Bluetooth session and tournament tests
```

Run the app:

```bash
npm start                   # Expo Go: everything except real Bluetooth
npm run android             # development build: required for Bluetooth
```

Bluetooth uses native code, so it does **not** work in Expo Go. Use a development build or a release build.

Use `npm start` when Expo Go is installed on the phone. Do not use `npx expo start` for this project when testing with Expo Go: that may select the development-client link (`exp+bluma://`), which Expo Go cannot open. Use `npm run dev` only after installing the Android development build created by `npm run android`.

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Start the Metro dev server for Expo Go |
| `npm run dev` | Start the Metro dev server for the installed development build |
| `npm run android` | Build, install and open the Android development build |
| `npm run typecheck` | Run the TypeScript compiler without emitting |
| `npm test` | Run all tests (no phone needed) |

## Testing

The game logic is plain TypeScript with no React in it, so it is tested in Node:

- Rules, engine, AI and bracket logic: `tests/run.ts`
- Bluetooth 1v1 session (handshake, moves, reconnect, duplicates and gaps): `tests/run.ts`
- Bluetooth tournaments (lobby, full tournaments, byes, resign, forfeits, reconnect, retries): `tests/tournament.ts`

The UI and the real Bluetooth link need testing on physical phones (see the checklist below).

## Building a release

Create an `eas.json` with a `production` profile, then:

```bash
npm install -g eas-cli
eas login
eas build -p android --profile production   # produces an .aab for the Play Store
```

Before publishing, check `app.json` for `android.versionCode`, the icon files in `assets/`, and your privacy policy link.

## Architecture

```
src/
  domain/       Pure TypeScript: rules, engine, AI, tournament bracket (fully tested)
  data/         SQLite schema, migrations and repositories
  bluetooth/    Transport interface, message protocol, 1v1 session, classic Bluetooth links
  tournament/   Bluetooth tournament: hub (organizer) and client (player)
  screens/      One file per screen
  components/   Board, buttons, cards and shared UI
  store/        Zustand app state
  theme/        Colours, spacing and type
tests/          Node tests
```

### Bluetooth design

- **Protocol** (`bluetooth/protocol.ts`): one message envelope with validation, sequence numbers and state hashes.
- **1v1** (`bluetooth/session.ts`): handshake, move acknowledgements, resync and a reconnect window. Moves are validated by the engine on both phones.
- **Tournaments** (`tournament/`): a star network. The organizer's phone is the hub and the single source of truth. It validates every move, relays it to the opponent, records results and builds each round. Players only ever talk to the hub. A player who drops has 60 seconds to rejoin the same match before forfeiting. Up to 8 players, including the organizer.

## Testing Bluetooth on real devices

1. Build with `npx expo run:android` on 2 or 3 Android phones.
2. Pair the phones in Android Bluetooth settings. On Android 11 and older, turn location on.
3. 1v1: Play, Nearby, connect, play a full game, then turn Bluetooth off mid-game and rejoin.
4. Tournament: on one phone choose Tournaments, Host over Bluetooth. On the others choose Join over Bluetooth. Start, play a round, and drop a player to check the forfeit and rejoin.

## Known limitations

- Threefold repetition and special endgame draw rules are not implemented.
- Hosting several players at once relies on Android accepting multiple Bluetooth connections. This needs confirming on real devices.
- If the organizer closes the app, the Bluetooth tournament ends for everyone.
- Players in a Bluetooth tournament do not update their personal stats. Only the organizer's phone saves the tournament.
- No clocks, sounds, import of exported data or localisation (Amharic) yet.

## Privacy

Bluma works offline. Profiles, games and tournaments are stored only on the device in a local SQLite database. The app requests Bluetooth permissions (and location on older Android versions, which Android requires for Bluetooth scanning) only to find and connect to nearby phones for matches. Nothing is sent to any server.

## Roadmap

- Threefold repetition and draw rules
- Real-phone Bluetooth verification and fixes
- Amharic translation
- Game clocks
- Import of exported data

## Author

**Yared Aregayehu**. Follow the project on Telegram: [t.me/Techyada21](https://t.me/Techyada21)

## License

Copyright (c) 2026 Yared Aregayehu. All rights reserved.
(Replace this section if you choose an open-source license such as MIT.)
