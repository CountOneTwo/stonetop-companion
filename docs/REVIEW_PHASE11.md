# Review: Phase 11, sync part 1 (merging without accounts)

> Built in an unattended run on 2026-12-09, from `BUILD_PLAN.md` Phase 11 and `SYNC_CONCEPT.md` ("Decided (2026-12-09)" first). Live on GitHub Pages: `74bb579` (11.1), `30877f3` (11.2–11.3). Nothing Google-related was built: no sign-in, no Drive, no client ID.

## 1. What changed

**11.1 Merge engine** (`src/core/merge.ts`, `src/core/syncState.ts`, `src/storage/syncStore.ts`; `DATA_MODEL.md` 10)
- Every value that can change now has a **stamp** (time and device). Plain objects merge key by key. Lists with ids (gear, steading lines, residents, board cards, opponents, …) merge item by item and field by field.
- A **hybrid clock**: a phone with a wrong clock can't stay ahead once others have seen its stamps.
- **Tombstones** keep removed items from coming back, for 8 weeks.
- `merge()` is pure, repeatable and order-independent. A randomized test runs 150 rounds of three devices editing and exchanging in random orders; they always end up equal.
- The stamps are kept in a new table `sync`. That's database **version 3**; nothing else in the database changed. They are updated after every save. The first stamps come from the change log.
- `notIn()` finds own changes that a near-simultaneous write lost, so they can be sent again. Drive sync will use it; nothing calls it yet.

**11.2 Imports merge instead of replacing** (`SYNC.md` 5, `INTERFACE.md` A1, B5, C0)
- Character, campaign and steading files now carry the stamps. Importing one whose records are already here **merges** them:
  - for each value, the newer one stays;
  - gear, steading lines and residents from both sides stay;
  - a campaign keeps this device's role (GM or player).
- The message says "Merged: 12 change(s) from the file, 2 kept from this device."
- **Clash** (both sides changed one value since they last met): the newer value stays, and the bottom bar offers **Use mine**.
- On a player's device, the **GM's changes** to their character show at the bottom: "Changed by the GM · GM: HP 11 → 9".
- Imports still ask first, write all or nothing, and tell other tabs.
- **Old files and backups import as before.** A file without stamps counts as changed when it was last saved.

**11.3 Smoother file exchange** (`SYNC.md` 5, `INTERFACE.md` A1, B3)
- **⇪ Send to GM**: on the start screen, next to 🏘 Steading, for a campaign you play in.
- **⇪ Send to players**: on the campaign screen. On a PC it sits next to ⇩ Export campaign; on a phone it's in the top bar's ⋯.
- Both open a small window (the existing Dialog) listing what goes, each part marked "changed" or "unchanged". From the second send on, a tick offers **Only what changed since the last send**.
- **Send** opens the phone's share sheet. Where the browser can't share files (most PCs), the file is downloaded.
- **The players' version:**
  - it holds the campaign's name, the steading and every character;
  - custom entries come as a player gets them (`forPlayer`);
  - it never holds boards, the fight, notes, the role or the improvements the GM hid.
- **Import file** recognises a sent file and asks once: who sent it, which campaign it goes into, which characters merge, which come in as other players' sheets.
- **Other players' sheets** are view only. Their card shows a small "view only" chip. The sheet can't be changed unless you choose **Change it here anyway**.

## 2. Try it with two browser profiles (or a PC and a phone)

Use two browser profiles (e.g. Edge: Profile → Add profile), or the PC and your phone. Open the app in both. Profile **A** is the GM, profile **B** the player. Reload first if the update bar shows.

1. **B:** make a campaign "I play" with a character, e.g. Brannoc. Use ⋯ → ⇩ Export on its card and send the file to A.
2. **A:** make a campaign "I run". **Import file** → Brannoc comes into it.
3. **B:** set Brannoc's HP to 11.
4. **A**, after that: set Brannoc's HP to 9. Add a second character (Wren). Change the steading's Surplus.
5. **A:** open the campaign → **⇪ Send to players** → **Send**. On a PC this saves `…to-players.json`; on a phone pick a messenger.
6. **B:** **Import file** with that file. The window should say:
   - "From the GM of …";
   - "Into: <your campaign>";
   - "Merged into the ones here: Brannoc";
   - "Other players' sheets, view only: Wren".
   
   Then **Merge**.
7. **B** should now see:
   - HP 9;
   - at the bottom, "Changed by the GM · GM: HP 11 → 9";
   - "Changed on both sides (1) … HP: 9 (newer) · yours was 11" with **Use mine**.
   
   Tap **Use mine** → HP 11 again.
8. **B:** Wren's card has "view only"; open it, nothing can be ticked. The steading shows A's Surplus.
9. **B:** change the steading (e.g. Surplus) → **⇪ Send to GM** (lists the steading and Brannoc, not Wren) → **Send** → send the file to A.
10. **A:** **Import file** → **Merge**. Brannoc has HP 11 (B's "Use mine" is newer); the steading has B's Surplus; A's boards and fight are untouched.
11. **A:** import the same file again → "Merged: 0 change(s) from the file, 0 kept from this device."
12. **Old files:** import a character or campaign file you exported before today. It imports and merges.
13. **Two tabs on one device:** keep the start screen open in a second tab while importing; it follows.

This scenario (steps 1–11) ran automatically in two throwaway headless Edge profiles, phone 375×812 and PC 1280×800: 19 of 19 checks passed, with no errors in either page.

## 3. Decided in the run, please confirm

1. **The players' campaign takes the GM's campaign name** on the first exchange, unless the player renamed it afterwards. Players get the name (`campaignPartsForPlayers`); before any stamps, the copy saved later wins. A player's own campaign name is never sent to the GM.
2. **"Only the changes" means whole records.** A changed character or the changed steading goes as a whole, not as single values. A single value can't be merged safely into a device that lacks the part around it.
3. **Files keep version 1** and carry the stamps in an optional `sync` part. An older app still reads them, but replaces as before. Only the new sent file (`stonetop-companion/sync`) is refused by an older app ("Update the app").
4. **A deleted character or note still comes back** when a file holding it is imported, as before. Tombstones for whole records come with Drive sync.
5. **A character file's question stays the browser's yes/no box**, as before: OK = merge, Cancel = keep both (as a copy). The sent-file import uses the app's own window.
6. **Hidden improvements** (the GM's Hide on the steading) are left out of the players' version, to be safe.
7. **Lists without ids merge as one value.** These are debilities, an improvement's requirement ticks, inserts and a choice's picks. If two people tick different requirements of one improvement in the same round, the newer list wins and "Use mine" offers the other.
8. **A merged character stays in its own campaign**, even if the import asked "into which campaign?".
9. **View only** goes on characters that arrive with the GM's file and weren't on the device before. A player whose phone is new, re-importing their own character, uses "Change it here anyway".
10. **The player sends** their own characters and the steading, never other players' sheets.
11. **Changes made before this update** count as made when the record was last saved. The change log gives exact times where it still matches.
12. **Where this device's value is newer**, the file's value is counted in "kept from this device" but not offered back. "Use mine" only appears where the file's newer value won.
13. **The GM notice** appears only for files sent from a campaign you run, and only on the player's own characters (not on view-only sheets).
14. **Tombstones are kept 8 weeks.**
15. **A send counts as sent** once the share sheet completes or the download starts. Cancelling the share sheet doesn't count.
16. **A player's sent file at a GM with several campaigns** asks which one. With none, a new campaign you run is made.
17. **Browser check:** the built-in browser preview was declined in this unattended run, so the check used a script driving headless Edge with two throwaway profiles. The profiles were deleted afterwards. No data of yours was touched.

## 4. Not checked

- **The share sheet on a real phone** (Web Share with files). Headless Edge can't share files, so only the download path ran. Please try **Send** on your phone: Android Chrome and iOS Safari, in the browser and as the installed app.
- iOS Safari and the installed PWA in general for these screens.
- **German:** all new texts are in `de.json`, but the browser check ran in English.
- **Theme:** only the dark theme was looked at (screenshots); the light theme wasn't.
- A real PC and a real phone exchanging through a messenger (the files are plain JSON, so this should work). **Tested by the user 2026-12-10: works.**
- Large campaigns: the speed of stamping after each save with many boards. The check is per save and small, but wasn't measured on a big campaign.

## 5. Next

- The Google prototype (`SYNC_CONCEPT.md` 5.10 phase 3), with the Google registration under your account (decided).
- Then Drive sync, using `merge`, `notIn` and the sync file envelope unchanged.

## 6. Confirmed by the user (2026-12-09)

Gone through with Claude on 2026-12-09.

| # | Decision | Answer |
|---|---|---|
| 1 | Players' campaign name | **Changed: always follows the GM's name** (a player's rename is overwritten by the next file from the GM). ✅ **Built** 2026-12-09: every file from the GM sets the name (also an "only the changes" file); the import window says so. |
| 2 | Only whole changed records are sent | Confirmed. |
| 3 | Files stay version 1 with an optional `sync` part | Confirmed. |
| 4 | A deleted character or note comes back from an older file | **Changed: deleted stays deleted now.** Keep a deletion marker (tombstone) for whole records; an imported file holding it doesn't bring it back, and the import window offers to restore it anyway. ✅ **Built** 2026-12-09: deleting a character, note or campaign keeps a whole-record tombstone in the merge engine's format (a stamp at the root path), which `merge()` handles unchanged for Drive sync. Every import window (character, campaign, sent file, backup) lists what stays deleted with a tick "Bring back anyway". Decided in the build: whole-record tombstones are kept as long as the device keeps its data (not 8 weeks); backups carry them; restoring a backup leaves deleted records deleted unless ticked; a deleted campaign takes its characters and notes with it under one tick. |
| 5 | Character-file question in the browser's yes/no box | **Changed: the app's own window**, as for the sent-file import: Merge / Keep both / Cancel. ✅ **Built** 2026-12-09: one window for the file (campaign choice, "Already on this device", Cancel · Keep both · Merge), on the start screen and the campaign screen. The other `confirm()` boxes the imports still had are gone too: "replace my versions" of custom entries is a tick in each import window, and Import steading asks in a window. |
| 6 | Hidden steading improvements left out of the players' version | Confirmed. |
| 7 | Lists without ids merge as one value ("Use mine" for the other) | Confirmed. |
| 8 | A merged character stays in its own campaign | Confirmed. |
| 9 | Characters arriving with the GM's file are view only | **Changed: ask which is mine.** On import of the GM's file, the player picks their own character (if any), which stays editable; the others are view only. "Change it here anyway" stays as the way out. ✅ **Built** 2026-12-09: the GM's file asks "Which character is yours?" (each character, or None of them; one of yours already here is picked already). Yours stays editable, the others new here come in view only, ones already here stay as they are. |
| 10 | A player sends only their own characters and the steading | Confirmed. |
| 11 | Changes before the update count as made at the last save | Confirmed. |

### Built (2026-12-09, evening)

The four changed decisions are live: `36c1d65` (#1 campaign name, #5 the import windows), `ca4c908` (#9 which character is yours), `e7194d5` (#4 deleted stays deleted). Tests: `tests/ui/runDecisions.test.ts`, the whole-record tombstone cases in `tests/core/merge.test.ts`; 532 tests, `svelte-check` and the build pass.

Checked in the browser (one profile standing in for the player's device; files fed to the import as a GM or character file would arrive): the character window (Merge, Keep both) on a phone 375×812 in light and on a PC; "Which character is yours?", the GM's name and a deleted character held back on a phone in dark; brought back on a PC 1280×800 in light; Import steading's window. German texts were on.

Not checked:
- Two real devices exchanging the files (only one browser profile, with files made by the app's own code). **Tested by the user 2026-12-10: the exchange between two devices and the app's own import window work.**
- The backup window's "Bring back anyway" and the library screen's "Replace my versions" tick in the browser (both covered by tests only).
- English texts in the browser (both languages are in `en.json` / `de.json`).
