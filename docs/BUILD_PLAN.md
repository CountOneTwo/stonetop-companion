# Build Plan

> **Status:** Agreed v0.2 (2026-12-05). Updated with the interface decisions (`INTERFACE.md`). The order in which v1 gets built. Each step ends with something you can **see and check** before the next step starts (guideline G9), and with one git commit, pushed to GitHub.
> **⛔ Gate** = a checkpoint where we decide whether to continue as planned.

> **Where we stopped (2026-12-05):** step 1.1 built (48 automated tests pass). Steps 0.1 and 0.2 checked.
> **Next:** ⛔ Gate 1, your look at the content preview: convert everything automatically (step 1.2), or more hand work first?

---

## Phase 0: Foundation
| # | Step | You can check |
|---|---|---|
| 0.1 | Project skeleton: Vite + Svelte + TypeScript, folders and READMEs from `GUIDELINES.md`, installable/offline setup, automatic publishing to GitHub Pages | An empty app opens at its web address on your phone and PC, and can be added to the home screen |

> **0.1 status (2026-12-05):** built. Vite 8 + Svelte 5 + TypeScript; folders with READMEs (`src/ui`, `core`, `storage`, `content`, `texts`, `theme`); interface texts in English/German (language follows the browser until step 2.4); installable and offline (vite-plugin-pwa, placeholder icon); every push to `main` is checked and published by GitHub Actions to https://countonetwo.github.io/stonetop-companion/. Checked locally: opens on a phone-sized screen, offline worker and manifest active, no errors.
| 0.2 | Data model in code: entries, blocks, campaigns, characters, notes (`DATA_MODEL.md`); saving on the device | Automated tests: a test character is saved, reloaded and unchanged |

> **0.2 status (2026-12-05):** built. Data shapes in `src/core/model/` (entries with all ten block types incl. hidden parts, campaigns with role, characters storing only references + values + inventory + last tab, notes with owner and links, changes with before/after). Rules in `src/core/` (characters, campaigns, notes) return the new data plus a recorded change; the change log keeps a guaranteed order. Saving in `src/storage/` with IndexedDB (Dexie): campaigns, characters, notes, library (custom entries only), change log, settings; deleting a campaign removes its characters and notes. 30 automated tests (`npm test`), also run before every publish. Nothing visible in the app yet; screens use this from step 2.2.

## Phase 1: Content
| # | Step | You can check |
|---|---|---|
| 1.1 | Converter for **one playbook (The Heavy) + the basic moves**, English | The generated content file, shown as a readable preview page |

> **1.1 status (2026-12-05):** built. Converter in `tools/converter/` (TypeScript, run with `npm run content:convert`) reads the source files, copied in at a fixed version (`tools/converter/source/`). Output: `src/content/book1/basic-moves.json` (10 moves) and `the-heavy.json` (playbook + 27 moves), and the preview page https://countonetwo.github.io/stonetop-companion/content-preview.html. Read automatically: background/instinct/origin/possessions/history choices (incl. "pick 1 or 2", "Weapons of war: up to 3"), stats and debilities, introductions steps, every move's text, trigger, roll, results per band, Defend's hold, own marks (Unstoppable ◇◇◇◇◇), starting moves, "(Requires …)" (moves, level, playbook, stat) and "can be taken 3×". Hand corrections needed: where each basic move ends (that chapter mixes the move with GM advice) and the four appearance lines. Three spots to check are listed on the preview page (Storm-marked write-in line, ◇ on weapons, the "Armored OR Uncanny Reflexes" starting choice). XP needed per level comes from the Level Up move: 6 + 2 × level (an app rule for step 4.3). Data model got small additions (text styles, results "either way" and list, choice "pick at least", options with their own blocks, entry lists, more rule fields).

**⛔ Gate 1:** is the source data good enough to convert automatically, or does it need more hand work than expected? Decide before converting everything.

| # | Step | You can check |
|---|---|---|
| 1.2 | All playbooks, inserts, special moves, gear, arcana, monsters, GM moves; English + German | Preview pages for every kind; a list of spots the converter flagged as uncertain |
| 1.3 | Hand corrections and rule data (pick N, requires, load, …) added where the source text doesn't say it in a structured way | The list of flagged spots is worked through |

## Phase 2: Character sheet
| # | Step | You can check |
|---|---|---|
| 2.1 | Drawing the blocks (text, checkbox, choice, track, fill-in, stats): a playbook shown read-only | Each playbook looks right on phone and PC |
| 2.2 | Campaigns and the start screen (role per campaign: play / run); a real character: ticking, filling in, tracks; saved automatically; new, duplicate, delete | Close the browser, reopen: everything is still there |
| 2.2b | The tabs: **Playbook** (as in the book, with a sub-tab per insert), Sheet, Moves, Gear, **Inserts**, Story; inserts also spread over the tabs; last open tab remembered; on PC/tablet selectable columns (toggles, remembered per device), Playbook as a two-page spread | Same tick shows in the Playbook tab and the aspect tab |
| 2.3 | Export / import a character; backup reminder | Move a character from PC to phone by file |
| 2.4 | Language switch (English / German) and "show English original" | Switch language: text changes, ticks stay |

## Phase 3: Dice and moves
| # | Step | You can check |
|---|---|---|
| 3.1 | Dice: stat rolls, result bands, advantage/disadvantage three-way switch, debility preselection, roll history, damage die | Tap stats and see correct results; tests for the dice rules |
| 3.2 | Move reference: categories with show/hide checkboxes, search, greyed-out untaken moves | Find any move in a few taps |
| 3.2b | The finder (`SEARCH.md`): search as you type, typo-tolerant, both languages, filter chips, recently used; 🔍 in the top bar | Find "battel joy" and "almtaker" with typos |
| 3.3 | Rolling from a move, with the result text for the band | Roll Defy Danger and read the 7–9 text in the result |

## Phase 4: Rule checks and creation flows
| # | Step | You can check |
|---|---|---|
| 4.1 | Rule checks as warnings (pick N, requires move/level, stats, derived HP) | Break a rule on purpose: a warning with the reason appears, nothing is blocked |
| 4.2 | Creation flow engine + **character creation** with "pick for me" | Create a full character step by step; leave halfway and continue later |
| 4.3 | Levelling up with the level-up checks | Level a character up; warnings when going beyond the rules |

**⛔ Gate 2:** a player can create and play a character at the table with dice and moves. Test it in a real session before building the gear and GM parts.

## Phase 5: Gear and the library
| # | Step | You can check |
|---|---|---|
| 5.1 | Gear picker and inventory with use boxes; equipped weapons with tags on the Sheet; book/custom marks | Pick special possessions and outfit items; equip a weapon |
| 5.2 | Load level and load warning | Go over the chosen load: warning |
| 5.3 | Arcana, including hidden parts | Give a character an arcanum with a hidden secret |
| 5.4 | Your library: custom entries from templates, "Copy and change", export/import | Create your own arcanum and give it to another character by file |

## Phase 6: GM mode
| # | Step | You can check |
|---|---|---|
| 6.1 | Campaigns you run: import characters, flip through, edit; Players overview (key numbers + equipped weapons) as the first screen | Import three characters and flip through them |
| 6.2 | GM moves and principles in the reference (GM mode only) | They appear in GM mode, not otherwise |
| 6.3 | GM board: pin entries as cards, free board, lines between cards, several named boards in named groups; simple list view on phones | Build a "fight" board with a monster and some moves |
| 6.4 | Opponents panel: compact rows with HP, attacks with tags, and notes | Run a fight with three opponents |
| 6.5 | Monster creation flow | Build a monster step by step |
| 6.6 | Export a single entry for a player; campaign export/import (characters, boards, library in one file) | Move a whole campaign to another device |

## Phase 6b: Notes
| # | Step | You can check |
|---|---|---|
| 6.7 | Session notes for players (Story tab) and GM (campaign); dated entries | Write a note per session |
| 6.8 | Linking notes to entries; note icons on entries with hover/tap popup; privacy (GM notes never exported to players) | Link a note to a monster and see its icon on the board card |

## Phase 7: Finish v1
| # | Step | You can check |
|---|---|---|
| 7.1 | Phone usability pass (tap targets, one-handed use), attribution page | A full session played on a phone |
| 7.2 | v1 release | — |
