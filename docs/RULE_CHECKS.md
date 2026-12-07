# Rule Checks

> **Status:** Agreed in principle 2026-12-05 (warnings only). **Built 2026-12-06 (step 4.1)** for moves (requires, level, stat, all marks, replaces, times taken) and stats; starting moves and level-up come with 4.2/4.3 (`OPEN_QUESTIONS.md` 60). The exact list of checks is confirmed when the content is imported.

## 1. Feasibility
Most of Stonetop's character-building rules follow a few repeating patterns, and those patterns can be checked from data. Some rules are free text ("if you have a companion, …", situational effects) and can't be checked automatically. So the plan is: **check the common patterns, show the rest as plain text.** That covers most of what goes wrong when filling in a sheet, without a rule engine that tries to understand all of Stonetop.

## 2. What gets checked (proposed)
| Pattern | Example | Check |
|---|---|---|
| Pick N | "Special possessions (pick 2)" | Count of ticks vs. N |
| Requires a move | "Requires: Battle Joy" | Is that move ticked? |
| Requires a level | "Requires level 6+" | Character level |
| Requires all marks | "Requires all 6 marks in Potential for Greatness" | Are all boxes of that move ticked? |
| Taken more than once | Improved Stat (3 boxes), "Each time you take this move" | Not ticked more often than its boxes |
| Starting moves | "You start with Ambush OR Skill at Arms; …; and 1 of your choice" | At creation: the fixed moves, 1 of each OR group, the background's moves, and the right number of free picks |
| Stat assignment | The playbook's set of stat values | Stats use exactly that set |
| Level up | Level Up move (Homefront): needs a quiet stretch at home and XP ≥ 6 + 2 × level; then XP − (6 + 2 × level), level +1, **one new move** from your playbook or an unlocked insert; on even levels the Blessed (or a sacred pouch) gets +1 max Stock and the Lightbearer (or Invoke the Sun God) a new invocation; finally review Instinct and Appearance | XP threshold, one new move per level, the even-level extras (offered in the level-up dialog: an Invocation to tick; the pouch's Stock boxes grow with the level) |
| Move count (step 8.1) | Starting moves + 1 per level after the first | Red warning when more playbook moves are taken than that; a quiet note "N moves left to pick" when fewer are taken (playbook and level-picked insert moves; see `LEVEL_AUDIT.md`) |
| Derived numbers | Max HP from the playbook's base + CON | Shown as calculated, editable |

The exact rules are checked against the book when the content is imported (`CONTENT.md`). Each rule is **data in the content files** (e.g. `"requires": ["battle-joy"]`, `"pick": 2`), never written into the code (FEATURES N4).

## 3. How a broken rule shows (proposed)
- **A warning, not a block**: the item gets a small warning mark with the reason ("Requires: Battle Joy"). The player can still tick it, since GMs and tables bend rules.
- In the guided creation flow (`CHARACTER_SHEET.md` 3), "Next" shows a reminder if a step is incomplete (e.g. 1 of 2 picked), but doesn't stop you.

**Decided 2026-12-05: warnings only, never blocks.** Stonetop isn't a rigid game. The warning tells you that you're stepping outside the original rules, and a player may still do it after talking to the GM.
