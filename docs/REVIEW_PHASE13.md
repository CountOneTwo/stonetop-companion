# Review: Phase 13, Drive sync with players (2026-12-10)

Built from `PHASE13_PLAYERS_SYNC.md` with the user's answers (1 A one shared players' file, 2 B publish the app, 3 A share by Google address). All live on main. Tests: 565 pass (`tests/ui/playersSync.test.ts`, `tests/ui/playersRound.test.ts` are new).

## What you can try now

- **GM:** open a campaign you run → Players → a card's **⋯ → Invite player** → type an address → **Share**. The window then shows the invite link with **Copy**. The card shows **☁ Invited**. Your Drive folder "Stonetop – <name>" gets a `campaign.json`.
- **Player:** the link opens **Join**. Sign-in works now. **Opening the shared file needs the Picker API key (your Google Cloud steps, section 7 of the hand-over doc).** Without the key the screen says that Google's file window isn't set up yet.
- **A real test needs a second Google account.** Ask a player to try it, or borrow a family member's account. Until the app is published, that account must be on the test-user list.

## Decisions I made while building (please check)

1. **Invites live on the campaign** (address, Drive permission id, time). The plan said "a device pref". On the campaign, your other devices see the invites too. They are GM-only: they're in `campaign-gm.json`, never in the players' file. They are also in your own ⇩ Export campaign file, which therefore holds your players' Google addresses.
2. **Players can't rename the campaign or delete for others.** A player's deletion stays on their device. A character a player creates arrives at the GM as editable (not view only).
3. **The "GM:" notice** ("GM: HP 14 → 9") is decided per change, by the device that made it, because many people write the one file.
4. **Joining when a campaign with that id is one you run** (your own link on your own device) is refused with a short message, so the GM's campaign never turns into a player's.
5. **"No longer shared":** a player's round that gets "not found" or "no access" shows **☁ No longer shared** and stops checking in the background. **Sync now** still tries. Their copy stays.
6. **Wording:** the German texts use "Spielleitung" and gender-neutral phrasing ("der spielenden Person", "an deine Spielerin oder deinen Spieler").
7. **Not built: 13.6, players' private notes in Drive** (optional in the plan). Players' notes stay on their device as before. Say if you want it.

## Known limits

- Two devices writing in the same second: the last write wins that moment. The other device's next round reads, merges and writes again, so nothing is lost; it can take one more round (a few seconds).
- Google's access lasts about an hour, for players too: "☁ Tap to reconnect".
- Checked in the browser (375 px and PC, dark) with Google faked out: the Invite window in both states, and Join's sign-in and "Which character is yours?" steps. The real Google path (sharing, Picker, a player's round) is tested only with a fake Drive in unit tests.

## Your turn

1. Google Cloud: Picker API, API key, branding, publish (exact steps: `PHASE13_PLAYERS_SYNC.md` section 7). Send me the key.
2. Then a test with a second Google account: invite → join → change HP on each side.
