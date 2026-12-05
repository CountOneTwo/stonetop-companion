# Interface: what you see

> **Status:** In discussion (started 2026-12-05). Walks through the screens step by step: first the player, then the GM. Built from what's already agreed in the other documents.

---

## Part A: The player

### A0. Campaigns (decided 2026-12-05)
Everything is grouped by **campaign**. A campaign holds:
- the **characters** playing in it (your own and, for the GM, imported ones),
- the GM's **boards** (`GM_SCREEN.md`), which can be grouped further under **named groups** inside the campaign (e.g. "Session 4", "The Ford"),
- later the **scenarios** (`SCENARIOS.md`).

The custom library is **shared across all campaigns** (decided 2026-12-05), so a homebrew arcanum can be used anywhere.

**Book vs. custom mark** (decided 2026-12-05): everywhere an entry appears (gear picker, moves, cards, inventory), a small mark shows where it comes from: book entries show their source (e.g. "Book I"), custom entries a distinct **Custom** badge.

### A1. Start screen *(proposal)*
What you see when you open the app:
- **Your campaigns**, each showing its characters as cards: name, playbook, level, HP. Tap one to open it. With only one campaign, its characters are shown directly.
- **New campaign**, **new character** (→ guided creation, `CHARACTER_SHEET.md` 3).
- **Import** a character or campaign file.
- A **⚙ settings** button: language (English/German), backup/export everything, GM mode switch, about & attribution (CC BY-SA).
- A gentle **backup reminder** if nothing was exported for a while (`TECHNICAL.md` 5).

### A2. The character: playbook view plus tabs
On a phone, a character is split into **tabs** along the bottom of the screen (like many phone apps). On a PC or tablet, the aspect tabs can sit **side by side** as columns.

| Tab | What's on it |
|---|---|
| **Playbook** (decided 2026-12-05) | The playbook **as it's designed in the book**: the whole sheet in its original order, with its inserts in their original form below it. Fully clickable; it's the same data as the other tabs, just laid out like the paper version. |
| **Sheet** | Name and playbook at the top; **stats** (tap to roll); **HP, armor, XP, level**; **debilities**; **damage die** (tap to roll); load level. Everything you look at during play. |
| **Moves** | **Every move a player can make** (decided 2026-12-05): basic, special, your playbook's, your inserts'. A row of **checkboxes on top** shows/hides each category (remembered per character). Taken playbook moves first, untaken greyed out. Roll buttons. |
| **Gear** | Inventory with use boxes and the load total; **+ Add** opens the gear picker (`GEAR.md`). Arcana appear here too. |
| **Story** | What doesn't change often: background, origin, look, drive, the playbook's other fill-ins, notes. Inserts' non-move parts (e.g. an animal companion's details) appear here as their own sections. |

A **dice button** is always visible in the corner: it opens the roll history (`DICE.md` 4).

### A2b. Inserts (agreed 2026-12-05)
Inserts are entries like everything else (`DATA_MODEL.md`), attached to a character. In the **Playbook** tab they appear whole, as in the book; in the aspect tabs their parts are spread as below.
- **Getting one**: during creation when the playbook calls for it, or later with **+ Add insert** (e.g. when something in play gives a character a new insert).
- **Where its parts appear**, so nothing needs a separate place:
  | Part of the insert | Shows up in |
  |---|---|
  | Moves (e.g. invocations) | **Moves** tab, as its own category named after the insert |
  | Things tracked in play (a companion's or crew's HP, loyalty, …) | **Sheet** tab, as a collapsible card below the character's own tracks |
  | Gear (the Inventory insert) | **Gear** tab |
  | Descriptions, fill-ins, background | **Story** tab, as its own section |
- An insert can be removed again (asks first).

### A3. Rolling *(proposal)*
- Tapping a stat, a damage die or a move's Roll button opens a **result panel** sliding up from the bottom: dice, total, band, and (for a move) that band's text.
- **Advantage/disadvantage** (decided 2026-12-05): a three-way switch **normal / advantage / disadvantage** above the stats. It applies to the next roll and then resets to normal. A marked debility preselects disadvantage for the affected stats.
- The panel stays until you close it or roll again, so the table can read it.
- On a miss, the panel has a **Mark XP** button.

### A4. Open questions
See the questions in the current discussion round; answers get folded in here.

---

## Part B: The GM
*Follows after Part A.*
