# Campaign Sync

> **Status:** **Later** (decided 2026-12-05). v1 works fully offline with file export/import; v1 is built so sync can be added (section 3). The sync technology is chosen when this is picked up.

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
- Which option (A, B, C or another).
- Who sees what: can players see each other's sheets? May the GM edit a player's sheet directly (e.g. apply damage)?
