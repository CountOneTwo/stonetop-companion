# Stonetop Companion â€“ Feature Overview

> **Status:** Draft v0.1 (2026-12-05). This is the **entry point** to the specification: what the app is, the rules everything follows, and where each topic is described in detail. Nothing is built until the spec is agreed.

---

## 1. Purpose

A companion app for the tabletop RPG **Stonetop**. It replaces the paper playbook at the table:

1. **Character sheet**: a playbook plus its inserts, with clickable checkboxes, tracks and fill-ins that are saved automatically.
2. **Dice**: click a stat or a move to roll, and see the result band and the move's outcome text right away.
3. **Gear**: pick gear from the collections in the books instead of writing it out by hand.
4. **Move reference**: all basic and special moves (and the GM moves) easy to look up, with names and results at a glance.
5. **GM mode**: load the characters of the other players and flip through them, and pin what matters right now to a **GM screen**.

### Problems it solves
| # | Problem | Solution |
|---|---|---|
| P1 | Paper playbooks and inserts get messy (erasing, scattered sheets) | One digital sheet; checkboxes are clicks |
| P2 | Looking up what a move does interrupts play | Move reference with search; rolling a move shows its result text |
| P3 | Writing out gear from the book is slow | Gear picker from the books' lists |
| P4 | The GM can't easily see everyone's character | Players export a file, the GM imports it and flips between characters |

---

## 2. Users and platform
- **Mainly the player**, managing their own character(s).
- **The GM** as a secondary user (GM mode, move reference, later scenario prep).
- **Browser app**, works offline, usable on a phone or tablet at the table and on the desktop. Data is saved on the device; no login, no server.

---

## 3. Detail documents

| Topic | Document | Status |
|---|---|---|
| Character sheet: playbooks, inserts, stats, tracks, several characters | [`CHARACTER_SHEET.md`](CHARACTER_SHEET.md) | draft |
| Rule checks (pick N, requirements, stats, level up) | [`RULE_CHECKS.md`](RULE_CHECKS.md) | agreed (warnings only) |
| Dice: stat rolls, advantage/disadvantage, damage, history | [`DICE.md`](DICE.md) | agreed (basics) |
| Move reference and rolling from moves | [`MOVES.md`](MOVES.md) | agreed |
| Gear picker, inventory, load, custom items, arcana | [`GEAR.md`](GEAR.md) | agreed in principle |
| GM mode: import and flip through characters | [`GM_MODE.md`](GM_MODE.md) | agreed (basics) |
| GM screen: free board, pinned cards, lines, opponents panel | [`GM_SCREEN.md`](GM_SCREEN.md) | agreed in principle |
| Search: one finder for adding, pinning, linking and looking up | [`SEARCH.md`](SEARCH.md) | proposal |
| Interface: what player and GM see, screen by screen | [`INTERFACE.md`](INTERFACE.md) | in discussion |
| Data model: entries, blocks, templates, creation flows, hidden parts | [`DATA_MODEL.md`](DATA_MODEL.md) | agreed in principle |
| Campaign sync (live updates between players and GM) | [`SYNC.md`](SYNC.md) | **Later** (v1 prepares for it) |
| Game content: source, license, languages, how it gets into the app | [`CONTENT.md`](CONTENT.md) | draft |
| Accuracy: checking the app against the book; "Report a problem" | [`ACCURACY.md`](ACCURACY.md) | agreed |
| Scenario prep (monsters, maps, linked notes) | [`SCENARIOS.md`](SCENARIOS.md) | **Later** (not v1) |
| How the code is built | [`GUIDELINES.md`](GUIDELINES.md) | draft, technology proposed |
| Technical concept in plain language (stack, hosting, data on the device) | [`TECHNICAL.md`](TECHNICAL.md) | explanation |
| Build order and progress | [`BUILD_PLAN.md`](BUILD_PLAN.md) | draft |

---

## 4. Requirements every part must meet

| ID | Requirement |
|---|---|
| N1 | **Runs in the browser, works offline.** Can be added to a phone's home screen. |
| N2 | **Saves automatically** on the device after every change; nothing is lost when the page is closed. |
| N3 | **Usable on a phone at the table**: big tap targets, one-handed where possible. |
| N4 | **Content is data, not code.** Playbooks, inserts, moves and gear come from content files; the code only knows how to *show* a checkbox, a track, a move, a gear list. |
| N5 | **Attribution is shown in the app**: "Text from *Stonetop* by Jeremy Strandberg, CC BY-SA 4.0" (see `CONTENT.md`). |
| N6 | **Maintainable**: modular code a non-expert can find their way around (see `GUIDELINES.md`). |
| N7 | **Tight scope**: anything not in the spec goes to the Later list (section 6), not into the code. |
| N8 | **Linkable from the start**: every piece of content (move, monster, gear item, note) has a stable ID, so later features (scenario prep, graph view) can link to it without a rebuild. |

---

## 5. Out of scope (v1)
- Live sync, accounts, a server (Later, see `SYNC.md`)
- Book artwork, maps and tokens (not covered by the text license)

## 6. Later list
- **Scenario prep for the GM** (requested 2026-12-05): collect scenarios, attach relevant monsters, maps, notes; maybe a graph of linked nodes. See `SCENARIOS.md`.
- **Campaign sync** (requested 2026-12-05): a shared campaign where the GM sees players' changes live (Google Drive or a sync service). See `SYNC.md`. Decided 2026-12-05: after v1; v1 is local-first and campaign-aware so sync slots in.
- **More languages** (2026-12-05): the source has 19 more machine translations; v1 ships English and German only.
- Steading playbook, followers, animal companion and the other extra sheets (proposed; see the open question in `CHARACTER_SHEET.md`)
