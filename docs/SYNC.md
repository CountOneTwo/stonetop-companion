# Campaign Sync

> **Status:** **Part 1 built (Phase 11, 2026-12-09):** files merge instead of replacing, with stamps per value (`DATA_MODEL.md` 10); "Send to GM" / "Send to players" through the share sheet (section 5). The technology for automatic sync is chosen: **Google Drive**, direct writing (`SYNC_CONCEPT.md`, "Decided (2026-12-09)"); its prototype comes next. Originally **Later** (decided 2026-12-05).

## 1. The wish
A shared **campaign**: every player's character and the GM's material live in one shared place. The GM sees changes to a playbook **the moment they happen** (HP, ticks, gear), and reveals (hidden arcana parts, `DATA_MODEL.md` 7) reach the player directly. Today's plan, exporting and importing files, stays as the fallback.

## 2. Options
| Option | How it works | Live? | Effort / catch |
|---|---|---|---|
| **A. Files in a shared Google Drive folder, via the Drive desktop app** | Each player saves their file into a shared folder; the app reads the folder | Near-live (seconds to minutes) | Browsers may read a local folder only on desktop Chrome/Edge, **not on phones**. |
| **B. Google Drive directly from the app** | The app signs in with Google and reads/writes the files in a shared folder | Near-live (the app checks every few seconds) | Works on phones; needs a Google sign-in for everyone and a registered Google app (setup, Google's approval rules). |
| **C. A small sync service** (e.g. a free tier of a hosted realtime database) | Each change is sent to the service and pushed to everyone in the campaign | **Truly live** | Simplest live result, works everywhere; needs an account at the service and a "join campaign" link/code. The source project behind stonetop.cc has such a sync worker too (`sync-worker/`, Cloudflare). |

### 2a. The user's idea: a link-shared Google Drive folder (noted 2026-12-06)
The GM makes a Drive folder shared by link and hands each player a small campaign file (or link) at the start; each player's app points at that folder and syncs from it. A variant of option B. What it can and can't do (to verify in detail when picked up):
- **GM → players, read-only: works without any sign-in for players.** Files in a folder shared "anyone with the link" can be read from the browser with a plain Google API key (no account). Reveals, arcana given to a player, campaign notes the GM publishes, and the GM's copy of everyone's sheets could flow down this way.
- **Players → folder (their own character): needs each player to sign in with Google.** "Anyone with the link can edit" doesn't let an app write without a signed-in user. With a sign-in, the app asks only for access to the files it is shown (`drive.file`); the player picks the campaign folder once in Google's own file picker. That access level needs no lengthy approval by Google; a small group can use the app while Google still marks it as unverified (a warning screen at sign-in).
- **Setup once:** a Google Cloud project for the app (API key and sign-in client), allowed for the GitHub Pages address.
- **Near-live, not live:** a page in the browser can't be told by Drive that something changed, so the app checks every few seconds while open. Each person writes only their own file (one per character, one for the GM), so two people never change the same file.
- **Fits v1:** the changes are already stored as small records with stable ids, and the character file format exists; the folder would hold those files.

## 3. What v1 does to prepare (agreed 2026-12-05)
- The app is built **local-first**: everything works offline on the device, and data is stored as small changes ("HP set to 14", "move ticked") on entries with stable ids. That's exactly what any of the options above needs, so sync can be added later without rebuilding.
- A **campaign** exists as a concept from the start: a group of characters, the GM's boards and (later) scenarios (`INTERFACE.md` A0). In v1, a campaign is exported/imported as files.

## 4. Open when picked up
- ~~Which option (A, B, C or another).~~ Google Drive (B), decided 2026-12-09.
- ~~Who sees what~~: players see each other's sheets, view only; the GM's changes to a player's sheet apply at once, with a notice (decided 2026-12-09).

## 5. As built: merging files (Phase 11, 2026-12-09)

- **Every import that meets a record already here merges it** (character file, campaign file, steading file, sync file): for each value the newer one stays (`DATA_MODEL.md` 10). The import still asks first and writes all or nothing; other tabs read again afterwards. The message says what happened: "Merged: 12 change(s) from the file, 2 kept from this device." Where both sides changed one value since they last met, the newer stays and the bar at the bottom offers **Use mine** (`INTERFACE.md` C0).
- **The GM's change to a player's character** arrives with the GM's file and applies at once; the player's device shows "Changed by the GM · GM: HP 14 → 9" at the bottom.
- **Send to GM** (a player, start screen) and **Send to players** (the GM, campaign screen) make a sync file and open the phone's share sheet (Web Share with files); where the browser can't share files (most PCs), the file is downloaded. The first send holds everything; later ones, with the tick on, only what changed since the last send (a whole record each: a character, the steading).
- **The players' version** holds the campaign's name, the steading (without the improvements the GM hid) and every character, and the custom entries they use as a player gets them (`forPlayer`: hidden parts left out unless an arcanum is revealed on a character). Never boards, the fight, notes or the campaign's role.
- **Where a sent file goes:** the campaign with its id, else the one holding its characters (a player's campaign and the GM's have different ids), else a new one (from the GM: a campaign you play in; from a player: you choose among the campaigns you run).
- **Which character is yours** (decided 2026-12-09, the user, run decision 9): the GM's file asks the player which of its characters is theirs, or none. That one stays editable; the others arriving new are other players' sheets, view only ("Change it here anyway" stays the way out).
- **The campaign's name always follows the GM's** (decided 2026-12-09, the user, run decision 1): every file from the GM sets the players' campaign to the GM's name, even if the player renamed it later (the sync file's envelope always holds the name, also when only the changes were sent). The import window says so ("It takes the GM's name for the campaign: …"). A player's own name for it is never sent to the GM.
- **Deleted stays deleted** (decided 2026-12-09, the user, run decision 4): a deleted character, note or campaign keeps a tombstone for the whole record (`DATA_MODEL.md` 10). A character, campaign, sent or backup file that still holds it doesn't bring it back: its import window lists it ("Deleted on this device, so it stays deleted: …") with a tick **Bring back anyway** each (off). A deleted campaign takes its deleted characters and notes with it under one tick; left unticked, nothing of that campaign's file comes in. The message says "Not brought back, deleted on this device: …" or "1 brought back". Tombstones are kept as long as the device keeps its data, and backups carry them.
- **Not yet:** automatic sync (Google Drive, `SYNC_CONCEPT.md` 5.10 phases 3–5), which will merge the same tombstones.

## 6. As built: Google Drive for the GM's own devices (Phase 12, 2026-12-09)

Plan, decisions to review and progress: `PHASE12_DRIVE_SYNC.md`. In short:
- A campaign you run can be synced through **your own Google Drive** (scopes `drive.file` + `drive.appdata` only). The app makes a folder "Stonetop – <name>" with `campaign-gm.json`: the campaign file (as ⇩ Export campaign, with stamps) plus the deleted records (tombstones). It is still importable by hand as a campaign file.
- **Sync round:** wait until nothing is still saving → check the file's version → if it changed, read it and merge it in (the campaign import without a window; deletions merge by stamps, so a newer change beats an older deletion on every device) → write only if this device has something the file lacks (a fingerprint that ignores what differs between devices by design). Rounds: 0.5 s after a change saved here, every 3 s while visible (background checks keep the chip on "Synced"), on coming back to the app, on **Sync now**; never while hidden.
- **Signed in for Google's hour:** the token is kept on the device until it runs out; then one tap (**Reconnect**). Nothing is lost meanwhile.
- **Each device links itself** (device prefs): **☁ Open from Drive** on the other device. **Stop syncing here** and deleting the campaign on a device only unlink that device; the file in Drive stays.
- Players are not part of it yet (phase 5: invites, sharing, the Picker). Their file exchange works as before.

## 7. As built: Google Drive with players (Phase 13, 2026-12-10, `PHASE13_PLAYERS_SYNC.md`)

- **One players' file per campaign** (the user's answer 1 A): `campaign.json` in the GM's campaign folder, shared with every invited player as **can edit**. It holds what "Send to players" holds (the campaign's name and steading without hidden improvements, every character, the custom entries they use; never boards, the fight, notes or anything GM-only), plus the characters the GM deleted and the GM's device ids.
- **Invite** (answer 3 A): player card ⋯ → **Invite player**: the GM types the player's Google address; the app makes the players' file on the first invite, shares it (Google emails the player) and shows the link `#/join/<file id>/<character id>` to send by messenger. **Stop sharing with them** takes the sharing away; the character stays.
- **Join:** the link → sign in with Google → Google's window (the Picker, `drive.file` rules: a file shared with you must be picked once) → **Which character is yours?** (pre-set) → **Join**: merges into the campaign of the same id if it is here, else makes a play campaign; linked from then on.
- **Rounds:** every device (the GM's and each player's) reads the file when its Drive version changed, merges it in by stamps, and writes back only when it holds something new. A round that finds neither the file nor this device's own part changed reads nothing. At the GM only characters and the steading come in; a player never changes the campaign's name or writes deletions. The GM's changes to a player's own character still show the "GM:" notice, decided by the device that made each change.
- **No longer shared:** when the player's account loses the file, their chip says **☁ No longer shared**; their copy stays as a normal campaign.
- **Needs** the app published in Google Cloud and a Picker API key (section 7 of the hand-over doc: the user's steps).
