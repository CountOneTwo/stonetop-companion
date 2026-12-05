# Development Guidelines

> **Status:** Draft 2026-12-05. *How* the app is built, so that someone who isn't an experienced programmer can find their way around the code. The **technology choice is still open**.

## 1. Technology (agreed 2026-12-05: one language, TypeScript; public GitHub repository with GitHub Pages)
A browser app that works offline (a "Progressive Web App").

| Purpose | Proposal | Why |
|---|---|---|
| Language | **TypeScript** | JavaScript with type checks: many mistakes show up while writing, not at the table. Matters with a data model this structured (entries, blocks). |
| Interface | **Svelte** | Its files read close to plain HTML; less boilerplate than React, easier to step into. |
| Free board with lines | **Svelte Flow** | A ready-made board for cards connected by lines (drag, zoom, connect): the GM screen and later the scenario graph. |
| Saving on the device | **IndexedDB** (via the small library Dexie) | The browser's built-in database; holds characters, library and boards offline. |
| Offline / home screen | **vite-plugin-pwa** | Makes the app installable and usable without internet. |
| Build tool | **Vite** | Fast, standard for Svelte. |
| Tests | **Vitest** | Same setup as the app; tests for `core/` (dice, rule checks, load). |
| Content converter | **TypeScript** (decided 2026-12-05) | Reads the source project's extracted files (`CONTENT.md` 3) and writes our JSON. Same language as the app, so the project has only one; runs only on the developer's PC, never in the app. |
| Hosting | **GitHub Pages, public repository** (decided 2026-12-05) | Free; gives a web address phones can open. Only the app and the book content are online; characters stay on each device (`TECHNICAL.md` 4–5). |

Alternative considered: React (bigger ecosystem, but more code per screen and harder to read for a non-programmer).

## 2. Architecture (proposed): three layers
```
┌───────────────────────────────┐
│  ui/       what you see       │  screens, building blocks (checkbox, track, move card, …)
├───────────────────────────────┤
│  core/     the rules          │  dice, result bands, character changes
├───────────────────────────────┤
│  storage/  saving             │  device storage, export/import files
└───────────────────────────────┘
        content/  the game text (JSON), read-only
```
- Each layer only talks to the one directly below it.
- `core/` contains no interface code, so every rule can be tested on its own.

## 3. Rules for the code (proposed, as in the license tracker)
| # | Rule |
|---|---|
| G1 | **One file, one job.** Files stay short (under ~300 lines). |
| G2 | **Every folder has a short `README.md`** saying what's in it and where to start. |
| G3 | **Every file starts with a plain-language comment**; every function has a one-line description. |
| G4 | **Names say what things are**, in English, no abbreviations. |
| G5 | **No game text in code**: always from `content/`. |
| G6 | **Building blocks are reused, never copied.** |
| G7 | **Every rule in `core/` has tests.** |
| G8 | **Spec first.** A change in behavior is first written into `docs/`, then built. Anything not in the spec goes to the Later list. |
| G9 | **Small steps.** Each step is small enough to check in the app before the next one starts; one git commit per step. |
