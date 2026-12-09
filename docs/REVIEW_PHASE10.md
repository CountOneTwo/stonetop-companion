# Review: Phase 10, screen space and visual clarity (built 2026-12-09)

Built from `BUILD_PLAN.md` → Phase 10, as decided in `SCREEN_SPACE.md` → "Decided (2026-12-09)". Only the "Yes" items were built. Not built, as decided: sticky PC columns (4a), a phone Sheet reorder (3b), moving the roll result (3c), showing the load card once (2c), uses in the name line (2b), phone choices side by side (7a/7b), line-length caps (4b).

Each piece was checked with vitest, `svelte-check` and the build, and in the browser at phone 375×812 and PC 1280×800 / 1920×1080, in light and dark mode. Each piece is live (GitHub Pages deploy watched to the end).

## What changed

| Step | Commit | What |
|---|---|---|
| 10.1 Moves | `8d08fd7` | One filter line: search, **Show n of m ▾** (unfolds the drag-ordered category chips), **Names only** (half-filled when only some categories are folded), **Taken only**, the move count as one short chip that unfolds the full warning. Each category heading has its own small **Names only** chip. New characters start with basic, special and expedition moves in Names only. |
| 10.2 Gear | `1883f64` | The Inventory's two item lists show only what's marked; **From the book's list (n) ▸** unfolds the book's whole list unchanged. With nothing marked, the book's list starts open. |
| 10.3 Character frame | `6fa9333` | Name in the top bar with the playbook in a small line under it; the Sheet's own heading is gone. PC columns stand 14px apart with edge lines. The bottom tab bar fades at the edge that has more tabs. A stat's × has its own row. The range table starts folded on a phone and turns into short rows where it's narrow. |
| 10.4 Campaign | `0c1553c` | Board cards: 📎 ⇩ ✕ behind one ⋯. Each board remembers its zoom and position on this device (fits everything on first open). **Compact** player rows (name, HP, armor, ☠ in one line; marked debilities as red chips), default on a phone. Overview uses the full width with one column and splits into halves at ≥1100px. Phone tabs in one scrolling row; Export behind ⋯ in the top bar. |
| 10.5 Actions | `5141335` (start-screen card in `a408103`) | One action style: start-screen character cards have one ⋯ (export, copy, delete in red). Library: **+ New ▾**; own entries **Edit** plus ⋯; book entries ⋯. |
| 10.6 Clarity | `0077d46` | Headings in ink (brown rules stay where there was a line). Untaken moves dashed and 75% faded, "not taken" at the end of the folded line. Light-mode muted text darkened to `#6e685a` (passes 4.5:1, measured 4.8:1 for "/ 20" and 5.2:1 for EN·DE). **ⓘ** on the Load card (where the total comes from, the limits, what doesn't count) and on follower cards (max HP, armor, damage, load). "⧉ Copy" label on the opponent card on a PC. |

## What to look at

**On the phone**
- Moves: the filter line; tap **Show 6 of 11 ▾** and drag a chip; a category's **Names only** chip; untaken moves (dashed, "not taken").
- Sheet: the name / playbook in the top bar; the Load card's ⓘ; the Crew's ⓘ; the range table folded.
- Gear: only carried items, then **From the book's list ▸**.
- Bottom tab bar: the fade at the right edge.
- Campaign: Compact player rows; the tab row; Export behind ⋯.
- Start screen and Library: the ⋯ menus, **+ New ▾**.

**On the PC**
- Character: the gap and lines between columns; headings in ink.
- Campaign: a board's ⋯ menu; reopen a board (it keeps its zoom); the Overview halves at a wide window; the opponent card's "⧉ Copy".

## 10.7: screens the concept run hadn't seen (findings only, nothing built)

**Tablet sizes**
1. **768 wide with three chosen columns breaks the stat tiles:** each column is ~245px, the stat pairs overlap ("STRDEX") and debility names are cut. The column count isn't capped by width (the default is 2 under 1024, but a chosen 3 stays 3). Suggest: cap at 2 columns below ~1000px, or let the stats wrap.
2. **At 768 the top bar is 12px too wide:** the ⚙ settings button is cut off (eight tab pills plus 📜 🔍 EN·DE ⚙ don't fit). The page scrolls sideways a little.
3. **1024 with three columns fits**, but the stat tiles are tight and in Gear the possessions text gets squeezed beside the "choose 2 · 2/2" gutter.

**Character tabs (phone)**
4. **Inserts:** the "To do from your moves" card uses a **browser-grey button** ("Do it: allow 2 more tags") and **plain browser checkboxes** for "Done", instead of the brown buttons and Tick. The only browser-look controls left on the character screen.
5. **Story:** the "choose 1 · 1/1" gutter takes ~50px of a 375px screen, so the text column is narrow; the picked background prints its full text again (the Moves tab already shows it under "From background").
6. **Notes:** a linked chip's × has a full 44px touch box, so the chip is bulky; the date is the browser's own date field (works, looks different).

**Campaign (phone)**
7. **Top bar:** the campaign name is cut to "Test GM …" by ⋯ 🔍 EN·DE ⚙.
8. **Tab row:** the fifth tab (Steading) is off-screen with no fade hint; the character's bottom bar got that fade in 10.3, this row didn't.
9. **Notes tab:** same as 6; otherwise fine.
10. **Reference tab:** 4,600px tall on a phone; seven sections (Contents, Agenda, Principles, GM moves, expedition, home, threat moves) with no jump list or fold, so getting to the GM moves means a long scroll.
11. **Board on a phone:** shows as a list (good). The board picker is a browser `<select>`; every card starts unfolded, so the list is long. Folding cards by default on a phone would match the Compact player rows.

**Level Up (phone)**
12. The first step is clear. The dialog sits flush at the top edge, and the line above the box ("Only during a quiet stretch at home") repeats what the box says.
13. **Pick a new move:** every move in full text, about two per screen, no search or Names only. With Names only (as on the Moves tab), the pick would fit on one or two screens.

**Entry editor (phone)**
14. Each block splits into two columns ("Shown as" | Text), so the EN/DE text fields are ~120px wide. On a phone the columns could stack.
15. Browser checkboxes ("Translate", "hidden") and a browser `<select>` ("Paragraph"); the block's ↑ ↓ ✕ buttons crowd its header; **Delete** wraps to a line of its own at the bottom.
16. The top bar title is cut ("Eintrag bearbe…").

## Not checked, or worth a decision

- **The Inventory's full list includes the marked items**, so a row doesn't jump away while you tick it. When unfolded, a marked item shows twice (above and in the list), and some DOM ids repeat. Harmless for now.
- **The Inserts tab never shows the Inventory** (it isn't an attachable insert), so 10.2 shows on the Gear tab only.
- **Compact player rows:** on a phone a long name gets cut short; the HP ± buttons keep their 44px touch size, which is what makes the row 54px tall.
- **The per-category Names only chip is `compact`** (no 44px minimum on touch), to keep the heading one line. Small to hit on a phone; say if it should grow.
- **Board-view prefs** (zoom and position per board) are removed when a board is deleted, but not when the whole campaign is deleted (they stay as small orphaned keys in localStorage).
- **The start-screen card change of 10.5 went in with the other session's commit `a408103`** (same checkout); the rest of 10.5 is in `5141335`.
- 10.7 checks were done in light mode only; tablet sizes at 768×1024 and 1024×768 only, on the character screen.

Test data (characters, campaigns, notes, a library entry, localStorage keys with the `p10-test-` ids) was deleted by id after the checks; the column preferences were put back.
