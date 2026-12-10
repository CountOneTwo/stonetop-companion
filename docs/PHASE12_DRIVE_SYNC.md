# Phase 12: Drive sync for the GM's own devices

> **Status:** being built, started 2026-12-09 late evening. The user said: "you can start, but document everything well in case the tokens run out." So this file is the plan **and** the hand-over: what is decided, the design, the build steps with their state, and a progress log at the end. Anyone (or any Claude session) picking this up: read this file first, then `SYNC_CONCEPT.md` (5.1–5.9, "Prototype results", "Decided").

## 1. Goal

A GM's campaign is kept in a file in **their own Google Drive** and synced automatically between **their own devices** (laptop and phone), with the same merge the file imports use (Phase 11). This is `SYNC_CONCEPT.md` 5.10 phase 4. Players (invites, sharing, joining, the Picker) are phase 5, not here.

For the user it is: "☁ Sync with Google Drive" on a campaign, then the app saves to Drive by itself; on the other device "Open a campaign from Drive"; a chip shows the state; after about an hour "☁ Tap to reconnect".

## 2. What the prototype proved (2026-12-09, details in SYNC_CONCEPT 5.10 "Prototype results")

- Sign-in with only `drive.file` + `drive.appdata` works on PC (Firefox, Edge) and in the installed Android app (pop-up, ~4–12 s).
- A file the app created is readable and writable from every device signed in with the same account, without the Picker (by id). Read, merge, write, read back: ~3–4 s.
- **Renewal never works without a tap** (the pop-up needs a user gesture), and even with a tap a window flashes. **Decided (the user):** a clear "☁ Tap to reconnect", no hidden renewal.
- Links opened inside Discord etc. can't sign in (Google blocks embedded browsers).

## 3. Decisions for this phase

Made by Claude while building (the user was not asked again, so the build could start); each is marked **to review** and listed again in the review sheet at the end. The user's earlier decisions (SYNC_CONCEPT "Decided") are followed as they are.

1. **Only campaigns you run (role *run*)** sync in this phase. A player's campaign syncs in phase 5, when it comes from the GM's Drive. *To review.*
2. **One file per campaign, in a folder** "Stonetop – <campaign name>" in My Drive, file `campaign-gm.json`. Its content is the existing **campaign file** (`stonetop-companion/campaign`, `core/exports.ts`, the same as ⇩ Export campaign, with stamps), plus the **deleted records** (tombstones, as in the backup), so a deletion on one device reaches the other. Phase 5 adds `campaign.json` (what players see; the "Send to players" content) and the character files to the same folder, so this layout grows without moving anything. The file carries `appProperties` (`stonetopKind: campaign-gm`, `campaignId`), so the app can find it again. *To review.*
3. **Opening on the second device:** "☁ Open a campaign from Drive" on the start screen lists the campaign files this app made in your Drive (a Drive search, allowed under `drive.file`); one tap imports it (the existing campaign import, merging if it's already here) and links it. No Picker needed for your own devices. *To review.*
4. **The link between a campaign and its Drive file is per device** (device prefs: file id, folder id, last synced Drive version, last sync time). Linking is a choice on each device, never synced. *To review.*
5. **When it syncs:** 2 s after a change saved on this device; every 10 s while the app is visible (tightened from 5 s / 30 s on 2026-12-09, the user: "can we make those syncs tighter?") (a cheap check of the file's version first; the full read only if it changed); at once when the app comes back to the foreground; on "Sync now". Never while hidden. *To review.*
6. **The loop** (SYNC_CONCEPT "Decided": direct writing): wait until nothing is still saving here → read the Drive file → merge it in (the campaign import with no window: a record deleted here stays deleted; a custom library entry that differs keeps yours; new ones are added) → build the file from this device → write it → read back the version, and on the next round re-send what a near-simultaneous write lost (stamps make it repeatable). Nothing is written to Drive if the Drive file can't be read or is damaged (then the chip says so); nothing local is changed then either.
7. **The access token is kept on the device for its hour** (localStorage, with its end time), so reopening the app within the hour needs no tap. After that: "☁ Tap to reconnect". The Google account's address is kept to pre-select it (`login_hint`). *To review* (the alternative, memory only, would mean a tap every time the app is opened).
8. **The chip** on the campaign's card (start screen) and in the campaign's top bar: "☁ Synced · 2 min ago", "☁ Syncing …", "☁ Waiting" (offline or a change not yet sent), "☁ Tap to reconnect", "☁ Problem" (with the reason in the dialog), "☁ Update the app" (newer file format). A tap opens the sync dialog (existing `Dialog`): account, last sync, **Sync now**, **Open in Drive**, **Stop syncing on this device**.
9. **Deleting a synced campaign** on a device deletes it there and stops syncing it there; the Drive file stays (and the other devices keep it). Deleted characters and notes inside it travel as tombstones. *To review.*
10. **Safety:** before the first sync of a campaign that already exists on this device, nothing is replaced: the merge keeps the newer value per field, as an import does. Drive itself keeps old versions of the file (about 30 days). No automatic backup download (it would pop up a file on every connect). *To review.*
11. **The test page** `#/drive-test` and its Settings link stay until this phase is live, then go (or stay hidden). *To review.*
12. **Several tabs:** only the tab that's visible syncs; after a sync that took changes, the open screens reload what changed (the same mechanism as another tab's save, `otherTabs.ts`).

## 4. Design (code)

| Piece | File | What |
|---|---|---|
| Drive calls | `src/drive/driveApi.ts` (exists) | + `findFiles(query)`, `createJsonFile` with `appProperties`, `fileInfo` (version) |
| Sign-in | `src/drive/google.ts` (exists) | token client; `src/drive/driveAuth.svelte.ts` (new): token kept for its hour, account, `connected` / `needsReconnect` state, `connect()` (tap) |
| File content | `src/core/driveCampaign.ts` (new, pure) | the Drive file = campaign file + `deleted` tombstones; read/make; which tombstones belong to a campaign |
| Applying | `src/ui/campaignFiles.ts` | `campaignFileText(campaignId)` (export without download), `applyCampaignImport` used without a window; tombstones from the file applied through the merge engine (`mergeDeletion`) |
| Sync loop | `src/ui/driveSync.svelte.ts` (new) | per-campaign links (device prefs), the schedule (2 s after a change, 10 s check, foreground), read → merge → write → read back, status per campaign for the chip |
| UI | `src/ui/screens/DriveChip.svelte`, `DriveDialog.svelte`, `OpenFromDrive.svelte` (new) | chip, dialog, list of campaign files; texts in `en.json` and `de.json` (`drive.*`) |
| Hooks | `otherTabs.ts` | `announceChange` also tells this tab's sync (`onLocalChange`), and a sync that took changes reloads the open screens |

## 5. Build steps and state

- [x] 12.1 Drive file content + applying tombstones (core, tests) — `core/driveCampaign.ts`, `syncStore.applyTombstone`, `mergeInto({ byStamps })`, `campaignFileText`; tests `tests/ui/driveCampaign.test.ts`
- [x] 12.2 Auth state (token kept, reconnect) — `src/drive/driveAuth.svelte.ts`
- [x] 12.3 Sync loop (tests with a fake Drive) — `src/ui/driveSync.svelte.ts` (`syncRound`, `driveSync`), `fingerprintOf` in `core/driveCampaign.ts`, `onLocalChange`/`reloadEverywhere` in `otherTabs.ts`; tests `tests/ui/driveSync.test.ts`
- [x] 12.4 UI: connect, chip, dialog, open from Drive (phone and PC, light and dark) — `DriveChip.svelte`, `OpenFromDrive.svelte`, the reconnect bar in `SaveBanner.svelte`, `driveSync.start()` in `main.ts`; texts `drive.*`
- [x] 12.5 Spec docs (SYNC.md 6, INTERFACE.md A1, DATA_MODEL.md 11), review sheet (section 7 below), deploy
- [ ] 12.6 The user tries it on PC + phone (needs the user)

## 6. Progress log

- 2026-12-09, late evening: plan written (this file). Branch `drive-prototype` in worktree `D:\Claude\StonetopCompanion-drive`; main is deployed from it by `git push origin drive-prototype:main` (fast-forward; check `git log HEAD..origin/main` first).
- 12.1 done: the Drive file is a campaign file plus `deleted` tombstones. A deletion merges like any copy: nothing newer here → deleted here; a newer change here → kept (and written back). A record deleted here that the file changed *after* the deletion comes back (`byStamps`), so two devices never ping-pong a deleted record. Not on main yet (branch only) until the UI is there.
- 12.2–12.3 done. **How a round decides to write:** it compares a *fingerprint* of what this device would write with the fingerprint of what Drive holds (from the last read or write). The fingerprint leaves out what differs between devices by design (fields in `notMerged`, `seen`/`base`, writer and time, the custom library entries, stamps about to be pruned). Without that, two devices would rewrite the file back and forth every 30 s. A write that a near-simultaneous write by the other device overwrote heals itself: that device sees a new version, reads, finds its stamps missing (its fingerprint differs) and writes again. **Known limits:** a custom library entry changed on one device only travels with the next write of something else, and the other device keeps its own version of an entry it already has (as Import campaign does).
- 12.4 done. Changed while checking on a 375 px phone: the chip sits **on its own line under the campaign's name** (in the header a long state squeezed the name), in the campaign's top bar it is **just a coloured ☁** (words in its label), and **"Tap to reconnect" is a bar at the bottom of every screen** (as the save problem and update bars), so it's seen wherever the GM is. Checked in the browser (phone and PC, light and dark): the not-synced chip and its window, a linked campaign whose token Google refuses (401 → token dropped → "☁ Tap to reconnect" chip and bar). Test data deleted by id. **Not checked:** a real sign-in and sync (Google's window can't be opened from my side), "Open from Drive", and two devices — that's 12.6 with the user.
- 12.5 done: SYNC.md 6, INTERFACE.md A1, DATA_MODEL.md 11, and the review sheet below.

## 7. Review sheet (for the user)

**Try it (12.6):**
1. Reload or reopen the app on PC and phone (the new version).
2. PC: on a campaign you run, tap **☁ Drive** → **Sign in and sync**. The chip becomes "☁ Synced 14:32"; **Open the folder in Drive** shows "Stonetop – <name>" with `campaign-gm.json`.
3. Phone: start screen → **☁ Open from Drive** → tap the campaign. It opens and says it's synced.
4. Change something on one device (HP, a note, a board card); within about 2–15 s it shows on the other (the other device looks every 10 s while open; reopening it looks at once).
5. Change the same value on both while one is offline; when both are online, the later change stays, with the usual "Use mine" bar.
6. Delete a character on one device: it disappears on the other.
7. After about an hour: the bar "☁ Google Drive: tap to reconnect" → **Reconnect**.

**Decisions to review** (section 3): 1 only campaigns you run · 2 one file `campaign-gm.json` per campaign in its own folder · 3 Open from Drive by a Drive search, no Picker · 4 links per device · 5 2 s / 10 s / foreground · 6 the loop (nothing written over a file that can't be read) · 7 the token kept on the device for its hour · 8 the chip, its window, and the bottom bar · 9 deleting a synced campaign only unlinks that device · 10 no automatic backup download before the first sync · 11 the test page stays for now · 12 only visible tabs sync.

**Known limits:**
- A custom library entry changed on one device travels only with the next write of something else, and a device keeps its own version of an entry it already has (as Import campaign does).
- While the chip says "Tap to reconnect", tapping it reconnects at once; "Stop syncing here" is reachable only after reconnecting (or by deleting the campaign on that device).
- Two copies of the app open on one device both sync while visible; they read and write the same file, which the merge handles, but it's more Drive traffic.
- iOS isn't tested; Google's window may behave differently in an installed app there.
- 2026-12-09, the user tried it on PC and phone: **it works**, but HP typed into the field reached the other device only after switching tabs on the phone. Cause: number fields (HP and other tracks, `StepTile`, `TrackView`; the steading's coins) saved only on `change`, which on a phone fires when the field loses focus. Fixed: `saveNumberWhileTyping` (`pendingSaves.ts`) saves a typed number after a 400 ms pause, like text fields since review finding 2; an emptied field saves nothing. The − / + buttons always saved at once.
- 2026-12-09, the user: "can we make those syncs tighter?" → 2 s after a change (was 5 s), a check every 10 s while visible (was 30 s). Cost: a check is one small metadata request (about 6 per minute per open device), far inside Drive's per-user limits; writes still happen only when this device has something the file lacks. A change now shows on the other device within about 2–15 s.

## 8. Reviewed by the user (2026-12-10)

Gone through with Claude on 2026-12-10.

- **Confirmed as built:** 1 only campaigns you run · 2 one folder with `campaign-gm.json` per campaign · 3 Open from Drive by a Drive search · 4 links per device · 6 the loop · 7 the token kept on the device for its hour · 8 the chip, its window and the bar · 9 deleting a synced campaign only unlinks that device · 10 no automatic backup download · 12 only visible tabs sync.
- **11 The test page** `#/drive-test` and its Settings link **stay as they are**.
- **5 Faster:** the user asked "can we make it even faster?". Drive can't push changes to a browser app without a server of ours, so devices keep asking. Now a change is sent **0.5 s** after it's saved and an open app checks **every 3 s** (was 2 s / 10 s), so a change shows on the other device in about 1–5 s. That is about 20 tiny metadata requests per minute per open device, far inside Drive's per-user limits. Background checks (the 3 s timer, coming back to the app) keep the chip on "☁ Synced" instead of flashing "Syncing …" every few seconds.
