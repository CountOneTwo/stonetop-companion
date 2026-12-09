# Technical Concept (plain language)

> **Status:** Explanation 2026-12-05, written for a non-programmer. The decisions themselves are in `GUIDELINES.md` 1.

## 1. Why a browser app
One set of code runs on a phone, a tablet and a PC, in any modern browser. No app store, no installation (but it can be "installed" to the home screen and then works offline, like a normal app).

## 2. What each piece does
Think of building a house:

| Piece | Role in the house | What it does in this project |
|---|---|---|
| **HTML / CSS** | Walls and paint | What you see: layout, colors, fonts. Every web page uses them. |
| **TypeScript** | The wiring | The logic: rolling dice, adding up load, checking rules, saving. It is JavaScript (the language every browser runs) plus *labels* that say what kind of data each thing is ("this is a number", "this is a move"). If something is mixed up, the tool complains while writing, not at the table. It's translated to plain JavaScript automatically. |
| **Svelte** | Prefabricated rooms | Splits the screens into reusable pieces (a checkbox, a track, a move card, a gear row) and keeps the screen in step with the data: tick a gear item, and the load number updates by itself. |
| **Svelte Flow** | A ready-made pinboard | The free board with cards and connecting lines for the GM screen (and later the scenario graph). Building this from scratch would be weeks of work. |
| **IndexedDB** (with Dexie) | The cupboard | The browser's own built-in storage on the device. Characters, your library and the GM boards live here. |
| **PWA plugin** | The front door key | Makes the app installable and usable without internet. |
| **Vite** | The workshop | During development: shows the app live and refreshes on every change. At the end: packs everything into a handful of files to put on the web. |
| **Vitest** | The building inspector | Automatic checks that dice, rule checks and load calculations are correct. |
| **Content converter** | The supplier | A small tool run on the developer's PC (not part of the app) that turns the Stonetop text from the source project into our content files. |

## 3. Alternatives considered
| Alternative | Why not (for now) |
|---|---|
| **React** instead of Svelte | The most popular choice, lots of help online. Needs more code per screen and is harder to read. Either would work. |
| **No framework**, plain JavaScript | Fewer tools, but an app of this size gets messy quickly, the same feature-creep trap as the old license tracker. |
| **Python desktop app** (like the license tracker) | Familiar, but doesn't run on phones. |
| **Native mobile app** (Flutter, Swift, …) | App stores, separate builds per platform. Much more effort for no real gain here. |

## 4. Hosting: what putting it online means
The app needs a web address so phones can open it. The candidates are free "static hosts": they only hand out the app's files, they run no code and store no player data.

**What is online:** the app's code and the book content (allowed by CC BY-SA).
**What is never online:** characters, your library, GM boards. They stay in the browser on each device.

| Option | Code visible to everyone? | Cost | Notes |
|---|---|---|---|
| **GitHub Pages** with a public repository | Yes | Free | Simplest: everything in one place. The code, docs and content are public. |
| GitHub Pages with a private repository | No | GitHub Pro (~4 $/month) | Free accounts can't publish Pages from private repositories. |
| **Private GitHub repository + Cloudflare Pages** (or Netlify) | No | Free | Cloudflare builds the site from the private repository. One extra account. |

Either way: after a change is uploaded, the site updates within a minute or two; installed apps pick up the new version the next time they're opened. If the hosting ever disappears, an installed app keeps working offline.

**Size of the app file (code review fix, 2026-12-09):** the book content ships inside the app, so its main file is large (about 5.0 MB, 1.5 MB compressed). The offline copy only stores files up to 8 MB and skips larger ones without a word, so the build stops with a message once a file passes 6.5 MB (`vite.config.ts`, `offlineSizeGuard`). Then the content should be split into its own files.

## 5. Important: data on the device
- Data lives **in that browser on that device**. Another browser or device doesn't see it (until sync, `SYNC.md`).
- **Clearing the browser's site data deletes it.** Safari on iPhone/iPad may also clear data of websites not used for a few weeks, unless the app is added to the home screen.
- So: the app should remind you to **export a backup** now and then, and installing it to the home screen is recommended.
