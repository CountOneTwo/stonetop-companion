# Keeping GM and players in sync, without hosting anything

> **Status:** Concept, 2026-12-09 (unattended run, nothing built). The user asked to work out "how we can keep data between different players in the campaign and the GM synchronized, and really flesh out a solution how we could do that without hosting anything ourselves, but getting along with Google Docs, for example." It builds on `SYNC.md` (sync is **Later**, decided 2026-12-05; options A–C and the user's link-shared folder idea of 2026-12-06) and `DATA_MODEL.md`. Facts about Google were checked on the web on 2026-12-09 (sources at the end). Points marked **to prove** must be tried in a small prototype before anything is built on them.

## 1. Short answer

- **Recommended:** sync through **Google Drive**, with the app talking to Drive straight from the browser. The GM's Drive holds one folder per campaign. Every file in it has **exactly one writer**: the GM writes the campaign files, and each player writes only their own character file. Each app reads the others' files and **merges them field by field** ("the newer change of this one value wins").
- **Access level:** the app asks Google only for **`drive.file`**: access to the files it created or the user picked, never the rest of the Drive. Google classes `drive.file` as **non-sensitive**, so no costly review and no 100-user cap for sensitive scopes.
- **Offline:** play stays offline-first, as today. Changes wait on the device and go up when there is a connection and a valid sign-in.
- **Before Drive:** the same merge first improves today's file exchange. A player's file is then **merged** on import instead of replacing the GM's copy, and it can be sent from the phone's share sheet. That works without any account and stays the fallback.
- **Later, optional:** a **table mode** over a direct device-to-device link (WebRTC) for truly live HP during a session.

---

## 2. What exists today (start point)

| Piece | Today | File:line |
|---|---|---|
| Storage | IndexedDB per device: `campaigns`, `characters`, `notes`, `library`, `changes`, `settings` | `src/storage/database.ts:26-33` |
| Character | References book entries; its own state is `values` (keyed `entry#block[/option]`) plus `inventory` (items with their own ids) | `src/core/model/character.ts:23-46` |
| Campaign | Name, role (`play`/`run`), `opponents`, `boards`, `steading`, all inside one record | `src/core/model/campaign.ts:12-22` |
| Change log | Each character change is recorded with path, before and after. It's kept with the character, trimmed to 2,000 per character, and **nothing reads it yet** | `src/core/model/change.ts`, code review #10 |
| Files | Character file; campaign file (`*.campaign.json`: campaign, characters, notes, used library); steading file; library / "give to player" file; full backup (`stonetop-companion/backup` v1) | `src/core/exports.ts:57-88`, `src/core/backup.ts` |
| Importing | A newer character file **replaces** the GM's copy as a whole (GM_MODE 1); imports ask first, then write all or nothing | `INTERFACE.md` A1 |
| Secrets | Hidden blocks; ⇩ Give to player strips them (`forPlayer`); GM notes never go into a player file | `src/core/exports.ts:30-39`, `DATA_MODEL.md` 7–8 |
| Two tabs on one device | A BroadcastChannel tells other tabs to read again | code review #4 |

**Already decided:** local-first; sync is Later; the GM may edit imported characters (GM_MODE 2, "later sync will merge changes from both sides"); a player's notes are private; the GM's notes are never sent to players; every device keeps its own steading for now (B5).

**Left open in SYNC.md 4:** which technology; can players see each other's sheets; may the GM edit a player's sheet directly.

---

## 3. Who owns what

| Data | Owner (who writes) | Who reads |
|---|---|---|
| A character's sheet (values, inventory, inserts, level) | **The player** | The GM; other players, if the group wants it (question 2) |
| The GM's changes to a character (damage dealt, a revealed arcanum, a fixed mistake) | **The GM**, written as *changes to apply* (section 5.3) | The player's app applies them |
| A player's session notes | The player, **kept on the device** (decided 2026-12-06) | Nobody else. Optionally a private copy in their own Drive (section 6.5) |
| Steading, season, content lists | **The GM** | Players read |
| Players' changes to the steading (if allowed) | Each player, as changes to apply | The GM's app applies them |
| Boards, fight, GM notes, hidden improvements, secrets | **The GM** | Nobody else |
| Entries given to players (an arcanum, a place) | The GM | The players they're given to |

---

## 4. Options compared

Every option below needs only an account the people already have, and no server of ours.

| Option | How | Live? | Accounts | Works on phones | Secrets | Verdict |
|---|---|---|---|---|---|---|
| **Google Drive API from the browser** | Sign in with Google (Google Identity Services, token in the browser); read and write JSON files in a campaign folder | Near-live: the app checks every 15–30 s while open | A Google account each | Yes | Unshared files stay private; sharing is Drive's own | **Recommended** |
| Google Sheets / Docs as storage | Same sign-in; a sheet per campaign, one row per value with a time | Near-live | Google | Yes | As Drive | **Worse than Drive files**, see 4.1 |
| Dropbox / OneDrive | The same pattern with their APIs (PKCE sign-in in the browser) | Near-live | Dropbox / Microsoft account each | Yes | As Drive | Works, but fewer players have these; a possible second backend later |
| GitHub Gist | A JSON gist per campaign | Near-live | GitHub account each, plus a personal token pasted into the app | Yes | "Secret" gists are only unlisted | **No**: GitHub's sign-in flows need a server to swap the code; tokens pasted by hand are a security risk; players rarely have GitHub |
| Peer-to-peer (WebRTC) with a public signalling service | Devices connect directly; a free public relay only introduces them | **Truly live** | None | Yes | Data goes only between the devices | **Good for the table, not between sessions**: everyone must be online at the same time; some networks block direct links without a relay of our own. Optional phase 6 |
| Plain files (share sheet, messenger) | Today's export/import, made smoother | Manual | None | Yes | As today | **Keep as the fallback**, improved in phase 1 |

### 4.1 Why not Google Sheets or Docs
- **Docs** is formatted text. Keeping JSON in a document is fragile, and anyone opening it can break it.
- **Sheets** could hold one row per value (reference, value, time, device), which fits the merge well. But:
  - the Sheets API has its own, much lower request limits;
  - every value becomes a cell write;
  - a GM who edits a cell by hand creates states the app must defend against.
- The one gain is that the GM can read the sheet in Google's own app. A read-only export to Sheets could do that later without being the store.
- Drive JSON files are simpler, faster and safer.

### 4.2 Facts checked (Google, 2026-12-09)
- **`drive.file`** lets the app see and change only the files it created or that the user opened with it, through the **Google Picker** or the app's own picker. Google lists it as a recommended, **non-sensitive** scope with a streamlined review. The 100-new-user cap applies to unverified apps that ask for **sensitive or restricted** scopes.
- **The "unverified app" screen** still appears when the scopes in the code differ from those on the consent screen. Ask for exactly `drive.file` (and nothing else) in both.
- **Testing vs. production:** while the Google project is in *Testing*, only up to **100 named test users** can sign in, and their consent **expires after 7 days**. *Publishing* the app (In production) lifts both. Some forum reports say the change takes hours to reach the consent screen.
- **The token in the browser** (Google Identity Services, token model): the browser gets a short-lived access token (about 1 hour) and **no refresh token**. Automatic refresh was removed. A new token comes from `requestAccessToken()`, which Google says should be triggered by a user action (a tap). Whether it can renew without any window when the user is still signed in is **to prove**.
- **The Picker can offer exactly the files you want:** `DocsView.setFileIds` (since November 2024) shows only the given file ids. Picking them grants the app access to those files. **This is the key to joining a campaign.**
- **A picked folder does *not* reliably give access to the files inside it.** Community answers disagree and the docs are silent. Treat it as **not working**: design so that each file is granted on its own (section 6.1).
- **Quotas** are far above what this needs: per user per minute hundreds of thousands of "quota units", with a metadata read costing 5 units.
- **`appDataFolder`** (the `drive.appdata` scope, also non-sensitive) is hidden and **can't be shared**. It's good only for a player's private copy of their own things (section 6.5).

---

## 5. The recommended solution in detail

### 5.1 Files and who writes them

One Drive folder per campaign, in the GM's Drive, named "Stonetop – <campaign>". **The GM's app creates every file in it**, so the GM's app always has `drive.file` access, and the GM owns the files: a player leaving or losing a phone never loses the campaign.

| File | Written by | Shared with | Holds |
|---|---|---|---|
| `campaign.json` | GM | every player: **can view** | Name; the list of characters with their file ids; the steading as players see it (content lists only once shared, B5); the season and its reminders; entries given to players (already stripped by `forPlayer`); the GM's changes to apply to characters (5.3) |
| `campaign-gm.json` | GM | **nobody** | Boards, the fight, GM notes, hidden improvements, unrevealed parts, everything GM-only |
| `character-<id>.json` | **its player** (the GM's app creates it empty at the invite) | its player: **can edit**; GM: owner; other players: can view or not (question 2) | The character as today (values, inventory, inserts, level), plus the player's changes to apply to the steading (if allowed) |

**Single writer per file** is the main design choice. Two devices never write the same file, so Drive never has to settle a race. Drive v3 has no reliable "write only if unchanged" check, so this avoids the whole problem. The GM's edits to a character, and a player's edits to the steading, travel as *changes to apply* inside the writer's own file (5.3).

### 5.2 Data format and versions

Each file is the record as the app keeps it today, plus a small envelope:

```json
{
  "format": "stonetop-companion/sync",
  "version": 1,
  "appVersion": "1.1.0",
  "contentVersion": "a1b2c3d",
  "writer": { "device": "d-7f3e", "role": "player" },
  "writtenAt": "2026-12-12T20:14:03.120Z",
  "record": { "…": "the character or campaign as today" },
  "stamps": { "playbook/the-heavy#hp": "2026-12-12T20:13:59.800Z@d-7f3e", "…": "…" },
  "apply": [ { "target": "character:…", "path": "…", "value": 12, "stamp": "…" } ]
}
```

- **`stamps`**: for every value that can change, when it last changed and on which device. The time is a *hybrid clock*: the device time, but never earlier than the newest stamp already seen, so a phone with a wrong clock can't win forever. The character's `values` are already a flat map by reference, which is exactly the shape this needs. Lists whose items have ids (inventory, steading lines, residents, board cards, notes, opponents) are stamped per item and field. A removed item leaves a **tombstone** (its id and the time of removal) for some weeks, so it doesn't come back from an older copy.
- **`version`** of the format: a newer app reads older files. An older app that sees a newer version **stops syncing that campaign** and says "Update the app", instead of damaging the file.
- **`contentVersion`**: the book content the writer had. If it differs from the reader's, the app says "Someone has a newer version of the app" (relevant for `BOOK_VS_CAMPAIGN.md`: renamed ids are migrated by `renamedIds.json` before merging).
- The **change log** that exists today is a good source for the stamps: every character change already has a path and a time. It's turned into stamps when sync is switched on, and from then on the stamps are kept next to the record.

### 5.3 How changes merge

**Rule:** for each stamped value, the newer stamp wins. Merging is the same on every device, in any order, as often as needed. Applying the same file twice changes nothing.

- **Player ↔ GM on a character** (GM_MODE 2: the GM may edit). The GM's app never writes the character file. It writes "set `#hp` to 9, stamp T" into the `apply` list in `campaign.json`. The player's app reads it, applies it if T is newer than its own stamp for `#hp`, and writes the merged character back to its own file. The GM's app then sees the result there and drops the instruction once it's in. *GM and player both change HP within the same minute:* the later one wins. The other side gets a short notice in the style of the Undo bar: "HP was changed on two devices: kept 9 (GM), yours was 11 · Use mine".
- **GM ↔ player on the steading** (if players may edit it, question 3). Exactly mirrored: players' edits travel in their character file's `apply` list; the GM's app applies them to the steading and writes `campaign.json`. *Both change Fortunes:* the later one wins, with the same notice. Lists (resources, residents) merge per line, so two people adding a resident each keep both.
- **Numbers that add up** (HP, XP, uses, coins): plain "later wins" is right for a sheet where people *set* values ("HP 9"). Adding both changes would surprise more than it helps. The notice above covers the rare clash.
- **Text fields** (backstory, a board text card): later wins for the whole field, with the same notice offering the other text, so nothing typed is silently lost.
- **Why not full CRDTs** (Automerge, Yjs): they solve concurrent typing in one text, which this app doesn't need. They'd add a large library to a bundle already at 5 MB (the 6.5 MB guard, code review #7). Per-field last-writer-wins with stamps is a small, testable function in `core/` (G7).

### 5.4 Offline at the table, syncing afterwards

- Nothing changes at the table: every tap saves on the device first, as now.
- With a connection: changes go up in batches, a few seconds after the last tap (one file write per device per few seconds; well inside the quotas).
- Without a connection, or with an expired token: a chip shows **"☁ 7 changes waiting"**. Nothing is lost; the next sync sends them.
- After the session, the GM's app pulls every character file and merges. Because files have one writer each, the order doesn't matter.
- The app checks the other files every **15–30 s** while visible, with a cheap metadata read (modified time). It checks at once when the app comes back to the foreground, and not at all while hidden.

### 5.5 GM-only secrets
- Secrets live only in `campaign-gm.json`, which is **never shared**. Drive sharing is the only lock, and a player could open any file shared with them in Drive itself. So **nothing secret may ever be written to `campaign.json`**, not even "hidden but sent".
- **Revealing:** the GM reveals, and the entry goes into `campaign.json`'s given entries through `forPlayer` (the code that already strips hidden blocks for ⇩ Give to player).
- **Unrevealed parts:** the player sees "something is hidden" exactly as today (DATA_MODEL 7).
- A player's private notes are not synced at all (decided 2026-12-06); section 6.5 offers a private copy.

### 5.6 Setting up, joining, losing a device

**Connect (GM, once per campaign):**
1. On the campaign card: **☁ Sync with Google Drive** → Google's sign-in window → access to "files this app uses".
2. The app makes the folder, `campaign.json` and `campaign-gm.json`, and one `character-<id>.json` per character already imported.

**Invite a player:**
1. On the player's card on the Overview: **Invite** → the GM types the player's Google address (or shares the folder in Drive by hand).
2. The app shares that player's character file (can edit) and `campaign.json` (can view) through Drive.
3. It shows an **invite link** to send by messenger: `…/stonetop-companion/#/join?c=<campaign file id>&f=<character file id>`. The link holds only file ids, nothing secret; access comes from Drive's sharing.

**Join (player):**
1. Open the link → sign in with the invited Google account.
2. Google's Picker opens, **showing exactly those two files** (`setFileIds`) → **Select**. Now the app may read and write them.
3. The app downloads them and creates the campaign (role *play*) with the character.
4. A player who already has the character on the device (made before sync) is asked "Use the one on this phone / the one from the GM" and the two are merged.

**New player, new character:** the player creates it in the app as today and taps **Send to GM**. That uploads it as a one-off file the GM picks. Or the GM's app creates the empty file at the invite, and the player fills it.

**Lost device:**
- *Player:* on the new phone, open the invite link again (or **Join a campaign** → the Picker lists files shared with them) → everything is back, except device-only notes (6.5).
- *GM:* sign in on the new device → **Open a campaign from Drive** → pick the folder's files in the Picker → the whole campaign is back. Drive becomes the off-device copy the code review asked for (Safari's 7-day eviction).

**Leave or remove:** the GM removes a player → the app unshares the files. The player's local copy stays on their device as a normal campaign without sync.

### 5.7 Privacy
- No server of ours ever sees any data. The app talks straight from the browser to Google.
- Data lives in the users' own Google accounts: the campaign in the GM's Drive, shared with the players.
- Players' private notes stay on their devices.
- The app sees only files it created or that were picked. It can't read anything else in anyone's Drive (`drive.file`).
- **A Google account is optional.** Without sign-in the app works exactly as today, with files.
- The Google project's client id and API key are public in the app's code. That's normal for browser apps: restrict the key to the GitHub Pages address and to the Drive and Picker APIs.
- A short privacy page (required for publishing the Google project) can be a page of the app itself on GitHub Pages.

### 5.8 What the UI looks like (existing pieces only)
- **Campaign card, start screen:** a chip under the name, styled like today's role chip:
  - **☁ Synced · 2 min ago**
  - **☁ 7 waiting**
  - **☁ Tap to reconnect** (token expired)
  - **☁ Update the app** (newer file format)

  A tap opens a small dialog (the Settings dialog's style): the account, the last sync, **Sync now**, **Invite**, **Stop syncing**.
- **GM Overview:** each player card gets "synced 1 min ago" in the small grey text under the name, and **Invite** in its ⋯.
- **Notices** reuse the Undo/"Not saved" bar at the bottom: "HP was changed on two devices … · Use mine".
- **Joining** reuses the import dialog's look: what's coming, then **Join**.
- **Settings → Sync:** the Google account in use and **Sign out**.

### 5.9 When things go wrong

| Case | What happens |
|---|---|
| No internet | Saves locally; "☁ n waiting"; syncs later |
| Token expired (about every hour) | Sync pauses; "☁ Tap to reconnect"; one tap renews (a user action, as Google wants). At a 3-hour session that's about 2–3 taps for whoever keeps the app open. Whether renewal works silently while the Google session is alive is **to prove** |
| Player's Google account isn't the invited one | The Picker shows nothing; the app says "This Google account wasn't invited: ask your GM to share with it" |
| A file was deleted or unshared in Drive | Sync for it stops with a notice; the local copy stays; the GM can **Re-create files** |
| Someone edited a file by hand in Drive | Records are checked as on import (`core/records.ts`); a damaged file is ignored with a notice, never written over the local copy |
| Two devices of the same player (phone and tablet) | Each has its own device id; both write the same character file. This is the one place with two writers: the app reads, merges and writes in one step and re-reads after writing; a lost update is re-sent on the next round, because stamps make merging repeatable |
| Different app versions | Older format: read and upgraded. Newer format: the older app stops syncing that campaign and says "Update the app" |
| Content ids renamed by an update | `renamedIds.json` migration runs on every downloaded record before merging (code review #3) |
| Google changes its rules | File exchange keeps working; a second backend (Dropbox/OneDrive) can use the same files and merge |
| Quota or rate errors (403/429) | Back off and retry later; "☁ n waiting" |

### 5.10 Build phases

| Phase | What | Effort | Useful on its own |
|---|---|---|---|
| **1** | **Merge engine in `core/`** (stamps, hybrid clock, tombstones, merge per field), with tests; turn the change log into stamps; **character and campaign imports merge** instead of replacing ("merged: 12 changes from the file, 2 kept from this device") | M–L | Yes: file exchange no longer loses the GM's damage when the player's file comes in |
| **2** | **Smoother file exchange:** "Send to GM" / "Send to players" through the phone's share sheet (Web Share with files), a small "update" file holding only changes since the last send, and the player's version of the campaign file (SYNC 2a's missing piece) | M | Yes: no accounts, works today |
| **3** | **Google prototype:** Google Cloud project, consent screen with only `drive.file`, published (In production); sign-in, create a file, Picker with `setFileIds` on a second account; measure token renewal on a phone PWA and iOS Safari | S–M | Settles every **to prove** point before building on them |
| **4** | **Drive sync for the GM's own devices** (laptop + phone of the same GM): the files, the sync loop, the chips, reconnect | M–L | Yes: an off-device copy of the campaign |
| **5** | **Players:** invite, join, `apply` lists, sharing, the notices, remove player | L | The full solution |
| **6** *(optional)* | **Table mode:** live HP and ticks over WebRTC between devices on the same network, using the same merge; Drive stays the store | M | Truly live at the table |

Phases 1 and 2 need no account and are worth doing even if Drive never comes.

#### Prototype results (2026-12-09, the user, Windows: Firefox and Edge, one Google account)

Test page `#/drive-test` on branch `drive-prototype` (not deployed). Project in **Testing** mode with `drive.file` + `drive.appdata`.

| To prove | Result |
|---|---|
| Sign-in with only the two scopes | ✅ Google's window, "unverified app" step, then a 1-hour token with exactly `drive.file drive.appdata` |
| Create a folder and file in the user's Drive | ✅ about 2.7 s |
| Read, merge, write, read back (real merge engine) | ✅ about 3–4 s per round; nothing lost on read-back |
| Second device, same account, opens the file without the Picker | ✅ Edge opened Firefox's file from the invite link and merged 1 value from it; Firefox then merged Edge's visit |
| Hidden app folder | ✅ both browsers see the same folder (2 files) |
| **Renewal on its own (timer, no tap)** | ❌ `popup_failed_to_open`: Google's token request always goes through a pop-up, and browsers allow a pop-up only from a tap. **Renewal can never happen in the background.** |
| Renewal from a tap with `prompt: 'none'` | ✅ 0.8 s, new 1-hour token, no sign-in asked |
| Second Google account through the Picker | open: the user has no second account; test with a player later (needs the API key) |
| Android, installed app (Chrome) | ✅ pop-up sign-in 4.7 s, test file, sync 3.9 s; the hidden app folder is shared with the PC (3 files) |
| Link opened from Discord | ❌ white screen: Google refuses sign-in in other apps' built-in browsers. The page now warns and says to open it in the browser; a second sign-in on Google's own page (redirect) exists as a fallback, not needed so far |
| Phone (installed app) and PC (Firefox) on the same file | ✅ the phone joined through the invite link and synced; Firefox then merged the phone's visit (version 5 → 7) |
| Renewal from a tap with `prompt: 'none'` on the phone | ✅ works, but **a window flashes up briefly** (the pop-up opens and closes). Confirms the decision below: a clear "☁ Tap to reconnect", no renewal hidden behind other taps |
| iOS (Safari, installed app) | open |

**Consequence for phase 4:** the token is renewed only from a tap. **Decided (2026-12-09, the user):** a clear message that asks you to reconnect ("☁ Tap to reconnect", one tap renews in under a second) rather than renewing on any tap behind the scenes — "I would prefer a message that prompts one to reconnect over a badly implemented automatic version." A sync that's due while access has run out waits for that tap; nothing is lost meanwhile.

---

## 6. Risks

1. **Google verification and rules.** `drive.file` is non-sensitive today. Publishing still needs a consent screen with an app name, a homepage and a privacy page; showing a logo needs Google's brand check. Google can change rules, so the file exchange (phases 1–2) stays a first-class fallback.
2. **Token expiry on GitHub Pages.** There's no server to keep a refresh token, so sign-ins last about an hour. The design accepts this ("tap to reconnect" chip, nothing lost while paused). A server-side token swap would fix it but breaks "no hosting".
3. **iOS and installed apps.** The Google sign-in window opens as a pop-up. In an installed PWA on iOS, pop-ups behave differently (to prove in phase 3). The fallback is to sign in through Safari once and use the app in the browser.
4. **The user's data safety.** Sync mistakes copy themselves to every device. So:
   - every merge is a pure, tested function;
   - before the first sync of a campaign, the app makes a local **Back up everything** file automatically;
   - Drive keeps revisions of each file (about 30 days), which a "restore yesterday's version" button could use later.
5. **Backup gaps from the code review.** The full backup exists now (#1, `af2b03f`). Two gaps remain:
   - device-only things (roll history, column choices, players' private notes) are in neither the backup nor sync, by design;
   - the backup reminder must not treat a synced campaign as backed up unless Drive actually holds it. Sync itself must check records as imports do (#9) and must announce writes to other tabs (#4's BroadcastChannel), so a tab doesn't overwrite a merge.
6. **Bundle size.** Google's sign-in and Picker scripts load from Google at runtime, not bundled, so they work only online, which is fine for sync. The merge engine is small. Mind the 6.5 MB guard.
7. **Secrets by accident.** One rule protects them, so it needs a test: nothing marked hidden, and nothing from `campaign-gm.json`, ever reaches `campaign.json`.

## 7. Questions for the user

1. **Google Drive as the way?** Is a Google account for the GM and each player acceptable, with file exchange kept for anyone without one?
2. **Can players see each other's sheets** (view only), or only the GM? (SYNC.md 4)
3. **May players change the steading**, or only the GM, with players viewing it?
4. **The GM changing a player's sheet** (HP, a revealed arcanum): apply directly with a notice to the player (proposed), or send as a suggestion the player confirms?
5. **Order:** start with phases 1–2 (merging imports, share sheet; no accounts), then the Google prototype? Or the prototype first?
6. **Table mode (phase 6):** is truly live at the table worth it, or is near-live (15–30 s) enough?
7. **Whose Google project?** It needs a Google account to own the Cloud project and its consent screen (your own, or a separate one for the app).
8. **Players' private notes:** stay on the device only (as decided), or offer an optional private copy in the player's own Drive (hidden app folder)?

## Sources (checked 2026-12-09)
- Google, *Choose Google Drive API scopes*: https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- Google Cloud Help, *Unverified apps*: https://support.google.com/cloud/answer/7454865
- Google Cloud Help, *Manage App Audience* (testing: 100 test users, 7-day expiry): https://support.google.com/cloud/answer/15549945
- Google, *OAuth production readiness*: https://developers.google.com/identity/protocols/oauth2/production-readiness/overview
- Google Identity Services, *Using the token model*: https://developers.google.com/identity/oauth2/web/guides/use-token-model
- Google Picker, *DocsView.setFileIds*: https://developers.google.com/workspace/drive/picker/reference/picker.docsview.setfileids, and the Workspace Updates post of November 2024: https://workspaceupdates.googleblog.com/2024/11/new-file-picker-method-for-pre-selecting-google-drive-files.html
- On folders under `drive.file` (no official answer; community reports): https://discuss.google.dev/t/google-drive-sheets-api-with-drive-file-scope-on-shared-folder-files/402266
- Google, *Drive API usage limits*: https://developers.google.com/workspace/drive/api/guides/limits
- Google, *Store application-specific data* (`appDataFolder`): https://developers.google.com/workspace/drive/api/guides/appdata
- Dropbox, OneDrive, Gist and WebRTC statements are from general knowledge, not checked in this run. Check them before choosing any of those.

## Decided (2026-12-09, the user)

Reviewed with Claude on 2026-12-09.

- **Direct writing instead of one writer per file** (changes 5.1 and 5.3):
  - Every device may write every file it has access to. Before each write it **reads the file, merges by stamps, writes**, and afterwards checks on its next read that its changes are in. A change that a near-simultaneous write overwrote is written again, and the stamps decide which value is newest.
  - The `apply` lists (5.2, 5.3) go away. The GM's change to a character (HP, a revealed arcanum) is written straight into that character's file, and the player's app sees it on its next check.
  - Sharing: the GM gets **can edit** on the players' character files; players get write access to what they may change (see the open questions 2–3).
  - `campaign-gm.json` stays the GM's alone, never shared.
- **The app keeps its local copy** (offline, instant taps, working without Google or with an expired sign-in) and writes to Drive automatically a few seconds after each change. For the user it is "the app saves to Drive". (Explained, not changed: 5.4 stays.)
- **Sign-in about once an hour** is understood and accepted for now: one tap on "☁ Tap to reconnect"; nothing is lost meanwhile. The prototype checks whether renewal works without the tap. A small token-swap service would remove it, but counts as hosting.
- **Google Drive, with file exchange kept** for anyone without a Google account (question 1).
- **Players see each other's sheets, view only** (question 2; settles SYNC.md 4). Each player edits only their own character.
- **Players may change the steading** (question 3), merged by stamps like everything else. So `campaign.json` (nothing secret in it) is **can edit** for every player.
- **The GM's changes to a player's sheet apply at once, with a short notice** on the player's device, e.g. "GM: HP 14 → 9" (question 4).
- **Order:** build phases 1–2 first (merge engine, merging imports, share sheet; no accounts), then the Google prototype (question 5). Built as **Phase 11** (`BUILD_PLAN.md`).
- **Near-live (15–30 s) is enough**; no table mode planned (question 6).
- **Players' private notes:** an optional private copy in the player's own Drive (hidden app folder, `drive.appdata`) (question 8).
- **Each GM uses their own Drive** for their campaigns; players join by invite link. **The app's registration with Google** (client ID, needed by Google for any non-Google program that asks for Drive access; it is not a separate account or storage, everyone still signs in with their own Google account in Google's own window): **under the user's own Google account**, created at the prototype phase; its consent screen shows that account's support email. **Later, optional:** a "your Google client ID" field in Settings → Sync, so another GM can bring their own registration, with the invite link passing it on (question 7).
