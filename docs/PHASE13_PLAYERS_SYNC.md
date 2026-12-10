# Phase 13: Drive sync with the players

> **Status:** plan, 2026-12-10. The user said "start" on the next sync step, inviting players (`SYNC_CONCEPT.md` 5.10 phase 5). It builds on Phase 12 (`PHASE12_DRIVE_SYNC.md`; reviewed and confirmed 2026-12-10, timing 0.5 s / 3 s). This file is the plan **and** the hand-over: decisions, open questions for the user, build steps with their state, a progress log, and a review sheet at the end. Whoever picks it up: read this file, then `SYNC_CONCEPT.md` ("Decided", 5.5–5.9), then `PHASE12_DRIVE_SYNC.md` sections 3–4.

## 1. Goal

The GM invites each player from the Overview. The player opens the link, signs in with Google and picks the file in Google's own window. From then on, their campaign (role *play*) syncs through the GM's Drive:
- the player's own character, editable by them and by the GM (a GM change shows "GM: HP 14 → 9");
- the other characters, view only;
- the steading, editable by everyone.

Nothing GM-only ever leaves `campaign-gm.json`.

## 2. What is already decided (followed as is)

From `SYNC_CONCEPT.md` "Decided" (2026-12-09) and the Phase 12 review (2026-12-10):
- **Direct writing:** every device reads, merges by stamps and writes. A write lost to a near-simultaneous one heals on the next round (Phase 12 fingerprints).
- **Players see each other's sheets, view only,** and each edits only their own character. Players may change the steading. The GM's changes to a player's sheet apply at once, with a short notice on the player's device.
- **Secrets:** nothing hidden and nothing from `campaign-gm.json` ever reaches what players can open. The players' view is exactly today's **Send to players** content (`syncFiles.ts`: the name, the steading without hidden improvements, every character, custom entries cut by `forPlayer`; never boards, the fight or notes).
- **File exchange stays** for anyone without a Google account (Send to players / Send to GM, unchanged).
- **Players' private notes:** an optional private copy in the player's own Drive (`drive.appdata`). This is the last piece of the phase and may come later.
- **"Which character is mine?"** (run decision 9, Phase 11): asked when joining, as in the sync file import.
- Each GM uses their own Drive. The app's Google registration stays under the user's account.

## 3. Design

### 3.1 Files (see question 1)

The GM's campaign folder "Stonetop – <name>" gets a second file next to `campaign-gm.json`:

| File | Who can open it | Holds |
|---|---|---|
| `campaign-gm.json` (exists) | the GM's own devices only, never shared | everything (Phase 12) |
| `campaign.json` (new) | GM: owner; each invited player: **can edit** (the steading is theirs to change too) | the players' view: the Send to players content (the name, the steading without hidden improvements, every character, custom entries cut by `forPlayer`) with stamps and tombstones for characters |

**Recommended: one shared players' file** (question 1, option A). The concept's first draft had one `character-<id>.json` per character, which was a way to have one writer per file. Direct writing (decided) removes that need, and one file is much simpler:
- **One pick:** a player picks one file once in Google's window. With `drive.file`, the app may open only files it made or that were picked. Per-character files would mean picking every other player's file too, and again for each new character.
- **New characters arrive by themselves:** whether the GM adds one or a player makes one on their own device, everyone sees it, with no relay through the GM's open app.
- **Every device writes its part:** each player's app writes its own character and the steading into it; the GM's app writes everything players may see.

The cost: anyone with edit rights could, outside the app (in Drive itself), change another player's sheet. Inside the app, the other sheets are view only, and every edit is stamped with the device that made it. Option B (per-character files, as in the concept's draft) is kept as the alternative.

### 3.2 The GM's round (extends Phase 12)

1. `campaign-gm.json` as now.
2. Then, if the campaign has players, `campaign.json`: read it if its version changed, and merge the players' changes in. Characters merge whole. Of the campaign, only the parts players may change come in (`campaignPartsFromPlayer`: the steading). A player's view can never overwrite GM-only parts, because they aren't in the file.
3. Build the players' view from this device with `planSend`'s content (the same code as Send to players), and write it only when this device has something the file lacks (fingerprint).

### 3.3 The player's round

1. The campaign (role *play*) is linked to the GM's `campaign.json` (a device pref, as in Phase 12).
2. Read it if its version changed, and merge it in with `applySyncImport`'s logic:
   - the name follows the GM;
   - other characters arrive view only;
   - the GM's changes to my character come with the notice.
3. Build my part: my characters (not the view-only ones) and the steading, i.e. the "Send to GM" content (`campaignPartsFromPlayer`), plus the rest of the file as read, so nothing of the others' is dropped.
4. Write when my part has something the file lacks.

### 3.4 Invite (GM)

1. **Overview → player card ⋯ → Invite:**
   - The GM types the player's Google address. Phase 12 sync must be on for the campaign; if it's off, the window offers to turn it on first.
   - The app makes `campaign.json` if it isn't there yet.
   - It shares the file with that address as **can edit** (Drive permission; Google emails the player).
   - It remembers the address and the permission id on the character (a device pref of the GM's devices, `drive-invite/<character id>`).
2. **The invite link,** to send by messenger: `…/stonetop-companion/#/join/<file id>/<character id>`.
   - It holds only ids; access comes from Drive's sharing.
   - The character id pre-answers "which one is yours?".
3. The card shows "invited · address" and, once the player's app has written, "synced 1 min ago".

### 3.5 Join (player)

1. Open the link. It's best opened in the browser or the installed app, not inside a messenger: the page warns if it is (as the test page does).
2. **Sign in with Google.** The account must be the invited one.
3. **Google's window (the Picker) shows exactly that file** (`setFileIds`) → **Select**. Now the app may open it.
   - The Picker needs the **API key** (question 2).
   - Once picked, the same Google account never needs to pick it again, on any device. A lost device re-joins with the link, and the app skips the Picker when it can already read the file.
4. The app reads the file and shows the import window's look: the campaign, the characters, **"Which one is yours?"** (pre-set from the link), then **Join**.
   - It merges into the campaign of the same id if it's already here (players who used files before).
   - Otherwise it makes a new *play* campaign.
   - It links the campaign, and the first round runs.
5. **Wrong account:**
   - The Picker shows nothing, or the read fails (404).
   - The app says "This Google account wasn't invited: ask your GM to share with it", and shows which account is signed in.

### 3.6 Remove a player (GM)

**Player card ⋯ → Stop sharing with them** removes that address's permission on `campaign.json`. Their character stays in the campaign; the GM can delete it as before. The player's copy stays on their device as a normal campaign without sync. Their app shows "☁ No longer shared" and stops.

### 3.7 Players' private notes (last, optional)

A player's own notes for the campaign as one file in their hidden app folder (`drive.appdata`), synced between their own devices with the same loop. Never shared, never in `campaign.json`.

### 3.8 What changes in code (sketch)

- `core/playersFile.ts` (new, pure): the players' file format (the sync file's records plus `deleted` and the campaign id), reading, the fingerprint, and "my part" for a player.
- `ui/driveSync.svelte.ts`: two kinds of links: `gm` (Phase 12, plus the players' file id) and `player` (the players' file only). It gets the GM's second file and the player's round.
- `drive/driveApi.ts`: `listPermissions`, `deletePermission`. `shareFile` returns the permission id (it exists).
- `drive/google.ts`: `pickFile` exists (Picker with `setFileIds`). It needs `googleApiKey` filled in.
- Screens:
  - `InviteDialog.svelte` (Overview player card ⋯);
  - `JoinScreen.svelte` (`#/join/<file>/<character>`), reusing the sync import window's parts ("Which one is yours?", `TickLine`);
  - the play campaign's card and steading get the Phase 12 chip.
- Texts `drive.invite.*`, `drive.join.*` in en.json and de.json.

## 4. Questions for the user (asked 2026-12-10, before building)

**Answered by the user, 2026-12-10:** 1 **A**, one shared players' file `campaign.json` that all invited players can edit. 2 **B**, publish the app: Claude writes the homepage (`public/home.html`) and privacy page (`public/privacy.html`); the user clicks Publish, creates the API key and enables the Picker API, with exact step-by-step instructions when it's their turn (section 7). 3 **A**, the GM types the player's Google address and the app shares the file.

The questions as asked:

1. **Files:**
   - **A (recommended):** one shared players' file `campaign.json` that every player can edit.
   - **B:** one file per character, as in the concept's first draft.

   A means one pick per player and new characters arriving by themselves, but a player could change another's sheet outside the app, in Drive itself. B keeps sheets locked per player, but each player must pick every other player's file, again for each new character, or the GM's app must be open to pass them on.
2. **Google setup.** The Picker needs an **API key** (you create it in Google Cloud: Credentials → Create API key, limited to the two addresses and to the Picker API, and enable the "Google Picker API").
   - **A (recommended for now):** stay in **Testing**. You add each player's Google address as a test user (up to 100). Google asks them to agree again every 7 days, which is one tap more on top of the hourly reconnect.
   - **B:** **publish** the app ("In production"). With only non-sensitive scopes, Google needs no review, but it wants a homepage and a privacy page. I'd write both as pages of the app; you click Publish. Then no test-user list is needed and there's no 7-day expiry.
3. **How a player gets access:**
   - **A (recommended):** the GM types the player's Google address in the app; the app shares and Google emails the player.
   - **B:** Drive's "anyone with the link". No address is needed, but anyone who gets the link could open the file, and Testing mode still needs the address as a test user.

## 5. Build steps and state

- [x] 13.0a The user's answers (section 4); homepage and privacy page (`public/home.html`, `public/privacy.html`, linked from Sources & license)
- [ ] 13.0b The user publishes the app and sends the API key (section 7); the key in `googleConfig.ts`; the Picker tried with a player
- [x] 13.1 Players' file format and merge parts (core, tests) — `core/playersFile.ts`, `ui/playersSync.ts` (`gmPlayersFile`, `playerPlayersFile`, `applyPlayersFileAtGm`, `applyPlayersFileAtPlayer`); `applySyncImport` gained `byStamps`, `gmBy`, `campaignParts`; Campaign gained `playersFile`, `invites` (GM-only); tests `tests/ui/playersSync.test.ts`
- [x] 13.2 The GM's round writes and reads `campaign.json` (tests with a fake Drive) — `ui/playersRound.ts` (`playersRound` for both roles: skips reading when neither the file's version nor this device's own part changed); hooked into `driveSync.sync` (GM: after the campaign file, when `campaign.playersFile` is set; player: `link.kind === 'player'`); tests `tests/ui/playersRound.test.ts`
- [x] 13.3 Invite: share by address, the invite link, the card states; Stop sharing — `InviteDialog.svelte` (player card ⋯ → Invite player; the ☁ Invited chip opens it again), `driveSync.invite` / `stopSharing` / `joinLink`, `deletePermission` in driveApi
- [x] 13.4 Join: `#/join`, sign-in, Picker, "which one is yours?", the player's round, wrong account — `JoinScreen.svelte` (route `#/join/<file>/<character>`), `driveSync.readForJoin` / `join`
- [x] 13.5 The player's chip, reconnect, "no longer shared"; a lost device re-joins — chip state `unshared` ("☁ No longer shared"; background checks stop, Sync now still tries); linked play campaigns show the chip on the start card and in the top bar
- [ ] 13.6 Players' private notes in the hidden app folder (optional, last)
- [ ] 13.7 Spec docs (SYNC.md, INTERFACE.md, DATA_MODEL.md), review sheet, the user and a player try it

Each piece: vitest, svelte-check, build, a browser check (phone 375 px and PC, light and dark), live on main. Branch `drive-prototype` in worktree `D:\Claude\StonetopCompanion-drive`. Deploy with `git push origin drive-prototype:main` after `git fetch` and a check that it's a fast-forward.

## 6. Progress log

- 2026-12-10: plan written (this file), questions in section 4 sent to the user. Nothing built yet.
- 2026-12-10: answers in (1 A, 2 B, 3 A). Homepage and privacy page written as static pages (`public/`, kept out of the app's offline fallback in `vite.config.ts`), so Google can read them. Building 13.1 on.

## 7. The user's steps in Google Cloud (13.0b)

Open https://console.cloud.google.com and pick the project **Stonetop Companion** at the top.

**A. Turn on the Picker** (Google's window where a player picks the shared file)
1. Menu ☰ → **APIs & Services** → **Library**.
2. Search **Google Picker API** → open it → **Enable**.

**B. Make the API key** (public by design, like the client ID; it only works from the app's addresses)
1. Menu ☰ → **APIs & Services** → **Credentials** → **+ Create credentials** → **API key**. Copy it when it's shown, then **Edit API key** (or click the new key in the list).
2. Name: `Stonetop Picker`.
3. **Application restrictions:** **Websites**, then **Add** each of:
   - `https://countonetwo.github.io/*`
   - `http://localhost:5173/*`
4. **API restrictions:** **Restrict key**, then tick **Google Picker API** and **Google Drive API**.
5. **Save**, and send the key to Claude.

**C. Branding** (what players see in Google's sign-in window)
1. Menu ☰ → **Google Auth Platform** (or "OAuth consent screen") → **Branding**.
2. App name `Stonetop Companion`; user support email: yours.
3. **App home page:** `https://countonetwo.github.io/stonetop-companion/home.html`
4. **App privacy policy link:** `https://countonetwo.github.io/stonetop-companion/privacy.html`
5. Terms of service: leave empty. **App logo: leave empty** (a logo makes Google review the brand).
6. **Authorized domains:** `countonetwo.github.io`. If Google refuses it or asks to verify the domain, stop and tell Claude.
7. Developer contact email: yours. **Save**.

**D. Check the permissions:** **Data access** should list only `.../auth/drive.file` and `.../auth/drive.appdata`. Nothing else.

**E. Publish**
1. **Audience** → Publishing status **Testing** → **Publish app** → **Confirm**.
2. Status: **In production**. Because both permissions are non-sensitive, Google needs no review. If it asks for verification anyway, stop and tell Claude.
3. The test-user list doesn't matter any more.

Players will still see Google's normal sign-in window with the app's name. If Google shows "Google hasn't verified this app" to them, tell Claude: that shouldn't happen with these permissions.
- 13.1 done. The players' file is the sync file for players plus `deleted` (characters the GM deleted) and `gmDevices` (so the "GM: HP 14 → 9" notice is decided per change by the device that made it, whoever wrote the file last). A player writes back the file as read with their steading and characters merged in; they never write deletions and never change the name. At the GM only characters and the steading come in (tested: a player's rename of the campaign and GM-only parts stay out). The fingerprint ignores placeholder stamps without a device (found by the "no endless rewriting" test).
- 13.2 done. DriveLink gained `kind` and `players` (PlayersState: version, local fingerprint, syncedAt). The players' file id lives on the campaign record (`playersFile`), so the GM's other devices learn it through campaign-gm.json.
- 13.3 done. Changed from the sketch: the invites are kept on the campaign record (`invites`: address, permission id, time), not as a device pref, so the GM's other devices see them through campaign-gm.json; they never go into the players' file. The players' file is made on the first invite, in the campaign's Drive folder, labelled `stonetopKind: campaign-players`. Checked in the browser at 375 px and on PC (dark), with test data deleted by id. Until 13.4 the link opens the start screen.
- 13.4–13.5 done. Join: sign in → "Open the shared file" (tries reading first; Picker only if it can't) → "Which character is yours?" pre-set from the link → Join (merges into the same campaign id if here, else a new play campaign; a campaign you run with that id is refused). A player's link: `kind: player`, fileId = the players' file. A 404 or a non-rate-limit 403 on a player's round = unshared. Checked in the browser at 375 px with Google faked out (sign-in and reading patched in the dev build); the real flow needs the API key (13.0b) and a second Google account.
- Docs updated (SYNC.md 7, INTERFACE.md, DATA_MODEL.md 12); review sheet `docs/REVIEW_PHASE13.md`. 13.6 (private notes in appdata) not built, left to the review. Waiting for: the user's Google Cloud steps (section 7) and the API key, then a test with a second Google account.
- 2026-12-10: the user sent the API key (step B); it is in `googleConfig.ts`. Checked: Google accepts it from https://countonetwo.github.io and refuses it from other addresses. Whether steps A (Picker API on), C, D and E (publish) are done shows in the first real join.
- 2026-12-10: the user couldn't find Invite behind the card's ⋯ and asked for it on the start screen: **☁ Invite players** next to the Drive chip of a campaign you run (`screens/start/InvitePlayers.svelte`), listing the characters; the ⋯ entry stays. The Phase 12 text "players aren't invited this way yet" now points to the button.
- 2026-12-10: the user asked to see who joined. The players' file gained `joined` marks (written once by a player's device when it joins; the fingerprint counts them without their time, so it is written once and then never again); the GM's round keeps per character the join time and the newest change from a non-GM device (`seats`), shown in the Invite players list, the Invite window and the card chip (**☁ ✓ Joined**). The GM's quick check now counts who is invited, so Stop sharing drops the mark (a test found that it didn't). Fixed with it: on a phone the compact rows' names were squeezed away by the ⋯ added in 13.3; compact rows have no ⋯ now and the ☁ sits after the name.
