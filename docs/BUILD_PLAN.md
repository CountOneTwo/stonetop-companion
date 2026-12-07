# Build Plan

> **Status:** Agreed v0.2 (2026-12-05). Updated with the interface decisions (`INTERFACE.md`). The order in which v1 gets built. Each step ends with something you can **see and check** before the next step starts (guideline G9), and with one git commit, pushed to GitHub.
> **⛔ Gate** = a checkpoint where we decide whether to continue as planned.

> **Where we stopped (2026-12-06, later):** phases 1 and 2 done, plus the user's answers to the open questions (115 automated tests pass, 0 spots to check). Since the answers: the introduction questions are fields to write in, each Appearance line has a write-in, no pronouns on the playbooks, stats start empty (pick from the scores still free), "Only taken moves" on the Moves tab, the exploration/homefront/threat GM move lists, and German for every text (own translation where the source had none). Second round: the Inserts tab shows inserts in full, one language button (EN · DE), full choices hide their other options, all text fields look alike, German debility names. Third round: text fields are framed boxes again, untaken moves greyed out on the Playbook tab, each choice's question or lead-in shown (the Earth Mother, "rites of…"), the 7 tag-typed monsters checked against the book. Fourth round: Servants of Daagon in two types, fields where you name something (ghost, revenant, arcana), "pick 2–3" lets you settle on a number, the count left of the options and short options side by side. Then: move lists with level headings, A–Z, needs-another indented, and a search box. Then, ahead of phase 5: load worked out from what is marked (Gear), weapons and picked followers on the Sheet (144 tests). Fifth round: the load card on the Sheet with uses to tick off, headings for the Inventory's item groups, every playbook's "(discuss with GM)" write-in line and the bows' ammo fixed (154 tests). Then: the load card on the Gear tab too, Prosperity on it in plain words, a range guide on the Sheet, and the Animal Companion's HP, armor and damage worked out from its picks, with a hint explaining Cost on the follower sheets (163 tests). Then: one follower card for the Animal Companion, the Initiates and the Crew on the Sheet tab, the Crew's gear counted as their own load, Crew individuals as picks, and Magnificent Specimen's extra trait picks (172 tests). Then: the Initiates of Danu as a "pick 2–3" that folds away the ones not picked (174 tests). Then: a picker for the four moves that take a move from another playbook, offering only moves the character qualifies for, the move picked shown indented under it (179 tests). On a PC the columns now scroll together as one page. XP past the level-up line is shown as extra, with Burn Brightly. The Initiates' lines to pick have lead-ins, and follower cards show instinct, moves, rites and cost (181 tests). HP, Armor and Level as three tiles on the Sheet; the Playbook tab uses the same XP row. **Step 3.1 (dice) built**, with a damage card offering the character's own extra damage by source (192 tests); switches and extra damage stay as set after a roll, damage has its own switch. **Step 3.2 done** (search reaches hidden categories). **Step 3.2b done**: the finder, 🔍 in the top bar (201 tests). **Step 3.3 done**: 🎲 buttons on moves, the band's text in the result (205 tests). **Step 3.4 done**: ⚑ Report a problem (209 tests). Working alone this afternoon: choices made without asking are listed in `OPEN_QUESTIONS.md` from 52 on, for the review. **Phase 3 done.** **Step 4.1 done**: rule checks as warnings (217 tests). **Step 4.2 done**: step-by-step creation with Pick for me (226 tests). **Step 4.3 done**: levelling up (230 tests). **Phase 4 done: Gate 2 reached** (a player can create and play a character with dice and moves; the plan says to test it in a real session before phase 5).
> **Gate 1 passed (2026-12-05):** convert automatically, with self-checks and a "Report a problem" function (`ACCURACY.md`).
> **Next:** ⛔ Gate 2: a real session with the app. Phase 5 (gear and the library) after that.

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
| 1.2a | Converter **self-checks** (`ACCURACY.md` 2) + **all playbooks**, English | Preview with totals per playbook and spots to check |

> **1.2a status (2026-12-05):** built. All nine Book I playbooks convert (`src/content/book1/the-*.json`, 22–28 moves each). Self-checks (`tools/converter/selfCheck.ts`) run on every conversion: result texts word for word in the move, "roll +STAT" read as a roll, requirements and lists point to existing entries, enough options to pick from, unique ids. They caught real gaps that are now fixed: stat swaps that aren't rolls ("roll +DEX to Clash instead of +STR"), lines glued together by the extraction, the back-page lists ("choose 2-3", "choose 1, maybe 2", "answer at least 3", "choose 1 on each line"), unnamed sub-boxes (Potential for Greatness), "replaces X" and "X or Y" requirements, CX2 starting moves. The preview page shows totals per playbook. 30 spots to check remain: appearance and sacred-pouch lines grouped by meaning (9+1, check against the book), starting-move choices (8), write-in lines in backgrounds (6), the Fox's tall tales pattern (2), ◇ on weapons (2), and three single items.
| 1.2b | Special moves, inserts | Preview |

> **1.2b status (2026-12-06):** done. Built: the 4 special moves, 10 expedition, 10 homefront (incl. Level Up) and 2 follower moves, from four more chapters (`tools/converter/corrections.ts` → `chapterMoves`: where each move ends before the GM advice); rolls with a steading stat (+Fortunes, +Prosperity, +Population, +Defenses). Inserts as entries (`kind: insert`) with their own moves, through the playbook converter (`tools/converter/insert.ts`): Invocations, Ghost, Revenant, Thrall. Follower sheets (`tools/converter/followerSheets.ts`): the Followers sheet as a repeatable form; the Crew, the Animal Companion (types with their stats and traits) and the five Initiates of Danu (stats, damage, HP, a choice per line); Order Followers and the other sheet moves become insert moves. Followers are not entries of their own: they live inside their insert. Lines split into options and the Initiates' line groupings checked against the book. Each Animal Companion type gets a write-in trait (the divider after its traits); Beast of Legend's "+4 HP and +1 armor" ticks it and writes "+4 HP, +1 armor" there, so it stacks with the other traits. Every printed line (___) in an option or box is a blank to write in (`tools/converter/blanks.ts`). The Inventory insert is done with the gear (1.2c).

| 1.2c | Gear and arcana | Preview |

> **1.2c status (2026-12-06):** done. The Inventory insert (`tools/converter/inventory.ts`): the insert as a page (load levels, Undefined, possessions, small items, Prosperity) and one entry per item (kind `item`: 28 items, 25 small items) with load, tags as printed and use boxes; the lines the extraction scrambled are fixed by hand against a photo of the page (`corrections.ts` → `inventoryLines`), plus the lines to write your own items on. The playbooks' special possessions go into the inventory (`addsToInventory`). All 82 arcana of Book II (`tools/converter/arcana.ts`, `src/content/book2/`): 18 major, 64 minor, each with its second side hidden; their named moves and the Codex's spells are move entries (rolls and results read), Consequences, unlock steps and tasks are boxes, "Blaze: ◇ …"-style lines and MARK n are tracks, a servant's numbers are a stat block.
| 1.2d | Monsters, GM moves and principles | Preview |
| 1.2e | German for everything (same ids as English) | Preview in German |

> **1.2e status (2026-12-06):** done. German from the source project's machine translation, fetched with the English files and matched line for line (all 145 files have the same skeleton). Every converted text gets the German of the lines it came from (tools/converter/translate.ts): 82% of the texts; the rest stays English (the app falls back). German preview: content-preview-de.html, untranslated texts underlined. Questions: OPEN_QUESTIONS.md 4-6.

| 1.3 | Hand corrections and rule data (pick N, requires, load, …) added where the source text doesn't say it in a structured way | The list of flagged spots is worked through |

> **1.3 status (2026-12-06):** done. Worked through along the way in 1.1–1.2e: the converter reports **0 spots to check**; every hand correction (move boundaries, scrambled lines, line groupings, missing names, icons) sits in one list, `tools/converter/corrections.ts`, each with the book page it was checked against (`ACCURACY.md`). Rule data (pick N, requires, load, uses, hold, damage) is read automatically and checked by the self-checks.

## Phase 2: Character sheet
| # | Step | You can check |
|---|---|---|
| 2.1 | Drawing the blocks (text, checkbox, choice, track, fill-in, stats): a playbook shown read-only | Each playbook looks right on phone and PC |

> **2.1 status (2026-12-06):** built. One component per block type (`src/ui/blocks/`, see its README); the start screen lists the nine playbooks, each opens read-only in book form (`#/playbook/<id>`), two columns like the paper spread on wide screens. Rule data the book text already says (trigger, roll, results, hold, starting moves) isn't drawn twice. Where values are stored and what untouched blocks show (HP starts full, level 1, the book's printed ticks) is in `src/core/sheet.ts`, with tests. The book content ships inside the app (2 MB, 0.5 MB compressed) and is stored for offline use. Checked in the browser on phone and PC width: all nine playbooks, move counts match, no errors. Questions: `OPEN_QUESTIONS.md` 7–8.
| 2.2 | Campaigns and the start screen (role per campaign: play / run); a real character: ticking, filling in, tracks; saved automatically; new, duplicate, delete | Close the browser, reopen: everything is still there |

> **2.2 status (2026-12-06):** built. Start screen: campaigns (name, role "I play in this one" / "I run this one"), each with its characters as cards (name, playbook, level, HP); new campaign, edit, delete (asks first, removes its characters); new character (name + playbook; the guided creation is step 4.2), duplicate, delete (asks first). A character opens in book form, fully clickable; every tick, number and text is saved on the device straight away, each with its change-log entry (`src/ui/characterSession.svelte.ts`). The playbook's "I am called…" field and the character's name stay the same. The browser is asked to keep the data. Checked in the browser: created a campaign and a Heavy, ticked a background and a move, changed HP and STR, reloaded: all still there; duplicate and delete work. Questions: `OPEN_QUESTIONS.md` 9–10.
| 2.2b | The tabs: **Playbook** (as in the book, with a sub-tab per insert), Sheet, Moves, Gear, **Inserts**, Story; inserts also spread over the tabs; last open tab remembered; on PC/tablet selectable columns (toggles, remembered per device), Playbook as a two-page spread | Same tick shows in the Playbook tab and the aspect tab |

> **2.2b status (2026-12-06):** built (`src/ui/screens/character/`). Phone: six tabs along the bottom, the last one opens again. PC/tablet (768 px and wider): the six parts are toggle buttons in the top bar and sit side by side as columns, each scrolling on its own, the Playbook twice as wide; remembered on the device (default Sheet + Moves + Gear). **Playbook**: book form with a sub-tab per insert. **Sheet**: name, stats in pairs with debilities, HP, armor, level, XP as boxes toward 6 + 2 × level (+1 button, a note once levelling up is possible), damage die; each insert's tracks as a collapsible card. **Moves**: category boxes on top (remembered per character), the playbook's and inserts' moves taken first, untaken greyed out, then basic, special, expedition, homefront, follower moves. **Gear**: special possessions, then the Inventory insert in book form. **Inserts**: cards with their tracks, open in book form, remove (asks first), + add. **Story**: background, instinct, look, origin, name, pronouns, the other lists; each insert's own section. Which block goes on which tab is a rule in `core/sheet.ts` (tested). Checked in the browser on phone and PC: a loyalty box ticked on the Inserts tab shows ticked in the Playbook tab; last tab remembered after reload. Not yet: rolling (3.x), the Holding box (3.3), equipped weapons and load (5.x), session notes (6.7). Questions: `OPEN_QUESTIONS.md` 11–13.
| 2.3 | Export / import a character; backup reminder | Move a character from PC to phone by file |

> **2.3 status (2026-12-06):** built. ⇩ on a character card saves it as a file (`<name>.stonetop.json`, plain JSON with its own session notes, never GM notes); "Back up all" saves every character in one file. "Import file" reads either kind into a campaign (with several campaigns you choose; with none, one is made). A character already on the device is replaced only if you say so, otherwise it comes in as a copy with new ids. Other or damaged files are refused with a reason; files from a newer app version too. A backup reminder appears on the start screen when something changed and nothing was exported for 14 days ("Later" hides it for 3 days). File rules in `src/core/characterFile.ts`, with tests. Checked in the browser: exported Brannoc, deleted him, imported the file: back with everything. Questions: `OPEN_QUESTIONS.md` 14–15.
| 2.4 | Language switch (English / German) and "show English original" | Switch language: text changes, ticks stay |

> **2.4 status (2026-12-06):** built. ⚙ in the top bar of every screen opens the settings: language (English / Deutsch, one setting for the whole app, remembered on the device; the first time it follows the browser), a note that the German game text is machine-made, and about & attribution. In German, an **EN** button in the top bar shows all game text in its English original while the interface stays German (tap again to go back). Interface texts switch at once (`src/texts/language.svelte.ts`). Checked in the browser: on a character with ticks, switched to English and back: the text changed, the ticks stayed; EN showed the English book text. Questions: `OPEN_QUESTIONS.md` 16.

## Phase 3: Dice and moves
| # | Step | You can check |
|---|---|---|
| 3.1 | Dice: stat rolls, result bands, advantage/disadvantage three-way switch, debility preselection, roll history, damage die | Tap stats and see correct results; tests for the dice rules |

> **3.1 status (2026-12-06):** built. Rules in `src/core/dice.ts` (2d6 + stat, bands, advantage/disadvantage dropping a die, debility + switch adding up and cancelling, damage die with the edge on the main die and +1d4/+1d6 added after, Book I p. 230), 8 tests. On a character's Sheet (and Playbook) tab: tap a stat's number to roll (a stat with a marked debility is drawn red and rolls with disadvantage), tap the damage die to roll damage, +1d4 / +1d6 to add first, the "Next roll" switch under the stats (changed 2026-12-06: stays as set; the damage card has its own switch, and picked extra damage stays too). The result panel slides up at the bottom (on a PC at the bottom right): dice with the dropped one struck through, modifier, total, band, why there was an edge; on a miss "Mark XP" (tap again to undo). "Roll history": the character's last 50 rolls, on this device only (the user's choices 2026-12-06). Rolling from a move comes in 3.3.
| 3.2 | Move reference: categories with show/hide checkboxes, search, greyed-out untaken moves | Find any move in a few taps |

> **3.2 status (2026-12-06):** done. The Moves tab (built in 2.2b and later) has the category boxes, the search, untaken moves greyed out and "Only taken moves"; added: a search also looks through hidden categories, marked "(hidden)" with a Show button (`OPEN_QUESTIONS.md` 53).

| 3.2b | The finder (`SEARCH.md`): search as you type, typo-tolerant, both languages, filter chips, recently used; 🔍 in the top bar | Find "battel joy" and "almtaker" with typos |

> **3.2b status (2026-12-06):** built. `src/core/finder.ts` (index per language, ranking, edit distance, snippets, recently used; 9 tests), `src/ui/screens/FinderDialog.svelte`, 🔍 in the top bar and Ctrl+K. Checked in the browser: "gefahr trotzn" finds Gefahr Trotzen first, "barrow wight" in German finds Grabunhold, a result opens read only, chips narrow, recently opened listed. (The test names in the column are examples: the books have no "Battle Joy" or "Almtaker"; the tests use Defy Danger, Barrow wight, Broodfather.) Choices: `OPEN_QUESTIONS.md` 54.

| 3.3 | Rolling from a move, with the result text for the band | Roll Defy Danger and read the 7–9 text in the result |

> **3.3 status (2026-12-06):** built. `src/core/moveRolls.ts` (results for a roll, band text with either way, the list, the character's score and debility; 4 tests), `RollButtons.svelte` under each move's text on a character, the band text in `RollPanel.svelte` (kept in the history by move and roll id). Checked in the browser: Defy Danger offers +DEX +2 (the others greyed out, no score yet), a 7 shows the 7–9 text, a 13 the 10+ text, a 6 the miss note with Mark XP. Choices: `OPEN_QUESTIONS.md` 56–58.

| 3.4 | **Report a problem** (`ACCURACY.md` 4): ⚑ on every book entry and in the roll result; reports saved on the device; open as a pre-filled GitHub issue or copy as text | Report a typo in a move and find it in the reports list |

> **3.4 status (2026-12-06):** built. `src/core/reports.ts` (title, text, issue link; 4 tests), `src/ui/reports.svelte.ts`, `ReportDialogs.svelte` (in `App.svelte`), `ReportActions.svelte`, the list in Settings, the app version from the build (`__APP_VERSION__`: package version and commit) and the content version from the files. Checked in the browser: a report on a Heavy move saved, listed in Settings, deleted; ⚑ in a Defy Danger result names the move and band. Choices: `OPEN_QUESTIONS.md` 59.


## Phase 4: Rule checks and creation flows
| # | Step | You can check |
|---|---|---|
| 4.1 | Rule checks as warnings (pick N, requires move/level, stats, derived HP) | Break a rule on purpose: a warning with the reason appears, nothing is blocked |

> **4.1 status (2026-12-06):** built. `src/core/ruleChecks.ts` (requirements, replaces, times taken, stats from the playbook's scores with Improved/Superior Stat; 8 tests; the borrowed-move picker uses the same requirement check), `RuleWarnings.svelte` under a ticked box (CheckboxView) and under the stats (StatsView). Checked in the browser: Cut from Granite ticked at level 1 shows "Requires level 6+ (you are level 1)" and "Requires Carved Out of Wood"; unticked, gone. Max HP is already worked out from the playbook (no separate check). Choices: `OPEN_QUESTIONS.md` 60.

| 4.2 | Creation flow engine + **character creation** with "pick for me" | Create a full character step by step; leave halfway and continue later |

> **4.2 status (2026-12-06):** built. `src/core/creation.ts` (steps from the playbook's headings, what's open per step, starting moves from the book data, pick for me; 9 tests, incl. all 9 playbooks filled with no gaps), `Character.creationStep`, `setCreationStep`, `CreationFlow.svelte` shown by the character screen while creating, "Step by step (guided)" in the new-character dialog. Checked in the browser: a Ranger made with Pick for me on every step got the name Cirina, continued at step 5 after a reload, and after Finish showed the sheet with no rule warnings (then deleted). Monster creation (DATA_MODEL.md 5) comes with the library (phase 5/7). Choices: `OPEN_QUESTIONS.md` 61–62.

| 4.3 | Levelling up with the level-up checks | Level a character up; warnings when going beyond the rules |

> **4.3 status (2026-12-06):** built. `src/core/levelUp.ts` (XP and level, moves to choose, the move count check; 4 tests), `LevelUpDialog.svelte` from the XP row, the count warning on the Moves tab. Checked in the browser on Brannoc: 9 XP at level 1 → Level up → 1/10 XP, level 2; a move ticked shows as taken; Undo puts back 9 XP and level 1; 4 playbook moves at level 1 shows the warning (all reset afterwards). Choices: `OPEN_QUESTIONS.md` 63.


**⛔ Gate 2:** a player can create and play a character at the table with dice and moves. Test it in a real session before building the gear and GM parts.

## Phase 5: Gear and the library
| # | Step | You can check |
|---|---|---|
| 5.1 | Gear picker and inventory with use boxes; equipped weapons with tags on the Sheet; book/custom marks | Pick special possessions and outfit items; equip a weapon |

> **5.1 status (2026-12-06):** built: the item editor for write-in gear lines (GEAR.md 3a), with a search over the books' gear and your library; weapons, load, uses and Prosperity on the Sheet and Gear tabs.
| 5.2 | Load level and load warning | Go over the chosen load: warning |
> **5.2 status (2026-12-06):** built: the load card shows the load level from the playbook and "more than a heavy load" past 9 ◇.
| 5.3 | Arcana, including hidden parts | Give a character an arcanum with a hidden secret |
> **5.3 status (2026-12-06):** built: "+ Arcanum" on the Gear tab, the arcanum as a card on the character with its hidden side left out until the player taps Reveal, load and weapon from it while kept on you, and the hidden side as a folded spoiler in the finder (GEAR.md 4a).
| 5.4 | Your library: custom entries from templates, "Copy and change", export/import | Create your own arcanum and give it to another character by file |
> **5.4 status (2026-12-06):** built: Your library on the start screen, templates (item, minor/major arcanum, move), the block editor with hidden blocks and an optional translation, Copy and change in the finder, library files, and character files that take their custom entries along (GEAR.md 3). Monster templates and creation flows come with the GM mode.

## Phase 6: GM mode
| # | Step | You can check |
|---|---|---|
| 6.1 | Campaigns you run: import characters, flip through, edit; Players overview (key numbers + equipped weapons) as the first screen | Import three characters and flip through them |
> **6.1 status (2026-12-06):** built: the campaign screen with the Players overview as cards, quick HP and debilities, import there, ‹ › on the sheet (INTERFACE.md B1).
| 6.2 | GM moves and principles in the reference (GM mode only) | They appear in GM mode, not otherwise |
> **6.2 status (2026-12-06):** built: the Reference tab on the campaign screen and the finder's GM chip, both only in campaigns you run (INTERFACE.md B1).
| 6.3 | GM board: pin entries as cards, free board, lines between cards, several named boards in named groups; simple list view on phones | Build a "fight" board with a monster and some moves |
> **6.3 status (2026-12-06):** built: the Boards tab with named boards in groups, cards for entries, text, opponents and players, lines with labels, pan/zoom, pinning from the finder and Reference, the phone list (GM_SCREEN.md 3). Pinning parts of an entry comes later.
| 6.4 | Opponents panel: compact rows with HP, attacks with tags, and notes | Run a fight with three opponents |
> **6.4 status (2026-12-06):** built: opponents on the campaign screen's Overview under the players (the user's call instead of a side panel), as cards with HP, attacks to roll, notes; from Book II, your own, or the finder's Add to fight; defeated ones below (GM_SCREEN.md 4).
| 6.5 | Monster creation flow | Build a monster step by step |
> **6.5 status (2026-12-07, night run):** built: "+ Monster" in your library and "Make a monster" on the GM screen's Overview; the book's 11 steps with HP, armor and damage worked out (reasoning shown, numbers editable), quick mode, Book II's per-type tables (8 types) to pick or roll in the Concept step; the monster is a library entry found by the finder and + Monster, added to fights, and opened again by Edit (DATA_MODEL.md 5). 13 tests (the book's Almtakers, base archon and typical Fomoraij come out with the book's numbers). Checked in the browser (wide and phone). Calls: `OPEN_QUESTIONS.md` 74.
| 6.6 | Export a single entry for a player; campaign export/import (characters, boards, library in one file) | Move a whole campaign to another device |
> **6.6 status (2026-12-07, night run):** built: ⇩ Give to player on library entries, finder entries (GM mode) and board cards, hidden parts left out unless "Reveal before giving" is ticked; the player takes it into their library or onto a character from the start screen's Import file; ⇩ Export campaign and Import campaign (asks before replacing the same id); player session notes left out of character files (INTERFACE.md B3, GEAR.md 3). 8 tests. Checked in the browser (a given arcanum onto a test character, a campaign exported and imported under a second id and again over itself; wide and phone). Calls: `OPEN_QUESTIONS.md` 75.

## Phase 6b: Notes
| # | Step | You can check |
|---|---|---|
| 6.7 | Session notes for players (Story tab) and GM (campaign); dated entries | Write a note per session |
> **6.7 status (2026-12-07, night run):** built: session notes at the bottom of the Story tab (private, not in the character file) and on the campaign screen's new Notes tab, plain text with a title (the date by default), newest first, saved as you type; a GM note pins to a board as a note card; notes are entries of kind `note`, database version 2 with a migration that keeps all data (INTERFACE.md A2c and B2, DATA_MODEL.md 8). 2 tests (incl. the upgrade of a version-1 database). Checked in the browser (GM note typed, pinned, shown on the board; a player's note on a test character's Story tab; the character file without it; this device's data after the upgrade; wide and phone). Calls: `OPEN_QUESTIONS.md` 76.
| 6.8 | Linking notes to entries; note icons on entries with hover/tap popup; privacy (GM notes never exported to players) | Link a note to a monster and see its icon on the board card |
> **6.8 status (2026-12-07, night run):** built: "+ Link entry" on a note (through the finder), "+ Note" on entry cards (character, finder, board cards), 🗒 icons with the note's title on linked entries (also folded board cards and opponents), hover/tap popup with Open note and Unlink; only the notes in reach of the screen, so a player never sees the GM's and the other way round (INTERFACE.md C1). Checked in the browser (a GM note linked to a monster shows on its board card and opponents, Open note goes to the Notes tab; a new note from Defy Danger in the finder; a player's note from a move on a test character, listing only the player's notes; wide and phone). Calls: `OPEN_QUESTIONS.md` 77.

## Decided for 6.5–6.8 (2026-12-06, the user; built by the scheduled night run)
All questions for these steps were answered on 2026-12-06 so they can be built without asking. Order: 6.5, 6.6, 6.7, 6.8; each its own commit, pushed to main (live), deploy watched.

**6.5 Monster creation**
- **Where:** "+ New monster" in your library, and **Make a monster** next to "+ Monster" on the GM screen's Overview. The result is a **library monster** (kind `monster`, `source: custom`): found by the finder, added to fights (+ Monster lists it too), pinned to boards, exported like other library entries. Making one from the GM screen also offers to add it to the fight right away.
- **Flow:** the book's procedure (Book I p. 392–399), guided like character creation, one step per screen with Back / Next and numbered step buttons: 1 Concept, 2 Name, 3 Tags (the book's questions: how it fights → horde / group / solitary; size → tiny / small / – / large / huge; nature → spirit, Fae, construct, corrupted, primordial, undead; notable for → hoarder, cautious, cunning/devious, terrifying, stealthy, magical, organized; plus own tags), 4 Hit points, 5 Armor, 6 Damage (each worked out from the book's tables and the answers, with the reasoning shown and the number editable), 7 Special qualities, 8 Instinct, 9 Moves, 10 Description, 11 Optional elements (something interesting, something useful, lore). Check the book's p. 398–399 for the damage table before building. The result is written in the book's monster format (tags line, HP/Armor line with sources, Damage line, special qualities, instinct, moves as bullets, description), with a `stats` block (baseHp, armor, damage[]) so the GM screen can use it.
- **Quick mode:** a switch at the start does only Concept + HP / armor / damage (the book: "if you're improvising a monster during play"); the rest can be filled in later by editing.
- **Book II's per-type creation tables are included** (the user, 2026-12-06): e.g. Creating Fae (Book II p. 100: size, aspects, preoccupation, how person-like) and the other types' tables. Find them all in Book II (`pagetext.mjs find`), turn them into data the same way as `core/monsterOptions.ts` (point at the book's lines where the content has them; if a table is not in `src/content`, add it via the converter or a small data file, checked against the PDF), and offer them in the Concept step: pick a type, then pick or 🎲 roll its tables; picks fill in tags, numbers and moves where the table says so.

**6.6 Exports**
- **⇩ Give to player:** a button on library entries, on entries opened in the finder (GM mode) and on board cards. It makes a small file (the library file format, one entry). **Hidden parts stay hidden** unless "Reveal before giving" is ticked. The player imports it from the start screen into their library, or straight onto one of their characters (an arcanum to their Gear, asking which character).
- **Campaign export:** "⇩ Export campaign" on the campaign screen: one file with everything (the campaign with its boards and opponents, its characters, the GM notes, the custom entries used). "Import campaign" on the start screen adds it as a campaign; with the same id already there, it asks before replacing. Format `{ format: 'stonetop-companion/campaign', version: 1, exportedAt, campaign, characters, notes, library }`.
- **No player version of the campaign file yet** (later, with sync, `SYNC.md` 2a).

**6.7 Session notes**
- **Plain text:** a title (default: the date) and plain text with line breaks.
- **Players:** on the Story tab, a list of dated notes, newest first; "+ New session note" starts today's. Private to the player: **not** in the character file (`INTERFACE.md` C1).
- **GM:** a **Notes** tab on the campaign screen: Overview | Boards | Notes | Reference; dated notes, newest first. A GM note can be pinned to a board as a card (a new card kind `note`). In the campaign export, never in anything given to players.
- Notes are entries (kind `note`, `DATA_MODEL.md`), stored on this device (a new Dexie store or table; bump the database version with a migration).

**6.8 Linking notes to entries** (as decided 2026-12-05, `INTERFACE.md` C1)
- From a note: "+ Link entry" (the finder picks one); from an entry (on a character, in the finder, on a board card): "+ Note" (new or existing note).
- A linked entry shows a small note icon with the note's title wherever it appears; hover (PC) or tap (phone) shows the note's text in a small popup, with "Open note".
- Privacy: a player's notes and links stay with the player; GM notes never go into a file given to players.

## Phase 7: Finish v1
| # | Step | You can check |
|---|---|---|
| 7.1 | Phone usability pass (tap targets, one-handed use), attribution page | A full session played on a phone |
> **7.1 status (2026-12-07, morning run):** built. Phone pass: every screen checked at phone size (375×812) in the browser, on the live site with temporary test data (start screen, guided creation, all six character tabs, roll window and result, damage card, level up, report dialog, library and entry editor, monster maker, finder, settings, Give to player, campaign Overview with opponents, Boards in list view, Notes, Reference): no screen scrolled sideways; the fixes are 44px tap targets and 16px fields on touch screens only, step buttons in one scrolling row, the campaign tabs on one line, two columns by default on tablets, and German tags on monster attack lines (INTERFACE.md C0d). Attribution: a **Sources & license** page from ⚙ Settings and the start screen (CONTENT.md 1). Calls: `OPEN_QUESTIONS.md` 78, 79. Not done: "a full session played on a phone" is for you to try.
| 7.2 | v1 release | — |
> **7.2 status (2026-12-07, morning run):** prepared, **not released** (no tag, no GitHub release, as asked). The README now says what the app is, the live link, how to install it and use it offline, how to back up, and the license and attribution. The version is **1.0.0-rc** (`package.json`), shown on the Sources & license page and in ⚙ Settings → About (with the commit), and in content reports. Calls: `OPEN_QUESTIONS.md` 80. The checklist below is for going through together before the real release.

> **Content fixes (2026-12-07, morning run):** the Ranger's composite bow on one line, the Blood-quenched Sword's blood-rage with three boxes, Battery's text and box, Mastered Words as a heading; all checked against the PDFs (`OPEN_QUESTIONS.md` 81).

**Release checklist for v1.0.0 (to go through with the user):**
1. **Play a session on a phone** (7.1's check): a real phone, not only the browser's phone size. Especially on an iPhone: no zooming when tapping into a field, the bottom tab bar and the roll result, one-handed reach.
2. **Install and offline:** install the app (Add to Home Screen) on a phone and a PC, open it in flight mode, check that an update arrives (the app loads a new version by itself, at the latest on the second start).
3. **Data safety:** *Back up everything* on one device, *Import file* on another; a character file, a campaign file (6.6) and a given entry each imported once. Your existing data survived the database upgrade to version 2 (6.7) on every device you use.
4. **Decisions made on their own by the night and morning runs**, defaults kept unless you say otherwise:
   - 74 monster creation (a–l), and the *content to check*: Book II p. 46, the load marks of the deathless one's tether options (◇, ◇◇, ◇◇◇, cumbersome), worked out from gaps in the PDF text.
   - 75 Give to player and campaign files (a–k), especially (a) hidden parts left out of the file, (g) Import campaign replaces same-id characters and notes, (k) a player's notes no longer in a character file.
   - 76 session notes (a–h); 77 notes linked to entries (a–h), especially (g) only entries can be linked, not characters, board cards or other notes.
   - 78 phone pass (a–g), especially (b) 44px for every button on touch screens, (f) two columns on tablets, and the two things found but not changed in (g).
   - 79 attribution page (a–f): read the page once in both languages.
   - 80 release preparation; 81 content fixes of this run.
5. **Content reports:** go through ⚙ Settings → Content reports on your devices and the open spots in `ACCURACY.md` / the content preview; decide what must be fixed before v1.
6. **German:** a read through the interface in German (texts written by the runs: monster creation, Book II's tables, notes, Give to player, Sources & license).
7. **Wide screen:** a quick look on the PC that nothing changed there (7.1 only touched touch screens and tablets).
8. **Then release:** version to 1.0.0 in `package.json`, README "Version 1.0.0", commit, tag `v1.0.0`, a GitHub release with short notes (what's in v1, link to the app, CC BY-SA attribution). Only after your go.

## Phase 8: After the review (decided 2026-12-07 evening, the user)

Built in this order (player side first), each piece live on main once tested; a review sheet at the end.

- **8.0 Leftovers from the review of 74–81** (OPEN_QUESTIONS 75–81, "Reviewed"): campaign import asks per character; "Include my session notes" tick when exporting a character; "+ Note" only on hover (phone: unfolded card) and with the note icons at the bottom of the card; notes linkable to characters, board cards and other notes; guided creation's "‹ Back" on one line; dialogs at the bottom on phones; publisher link on Sources & license; render Book II p. 46 and p. 575 another way and fix only what the picture shows.
- **8.1 Level checks.** Go through every move of the nine playbooks and every insert against Book I; add every missing condition (level, required move, playbook, stat, replaces) as rule data; write `docs/LEVEL_AUDIT.md`, a report of what changed. On the sheet: **only warnings** (nothing shown while all is fine; a red note on a move that breaks a rule). The app also **counts moves**: starting moves + one per level + extra picks that moves give ("Level 4: 7 of 6 moves" as a warning when over; also "1 move left to pick" when under).

  > **8.1 status (2026-12-07):** built. All 89 printed requirements match the rule data. Two fixes from the rendered pages: Versatile takes 4 boxes and Conduit of Power gets its 3 boxes. The sheet shows a quiet "N moves left to pick" beside the red over-count warning, on the Moves and Playbook tabs. Report: `LEVEL_AUDIT.md`.
- **8.2 Insert hints.** A move that changes an insert (the Marshal's crew, the Ranger's animal companion, followers, …) puts a **hint card** on the insert saying what the move asks ("Your crew gains a tag: pick one", "+2 HP each"), with **Do it** buttons where the app can apply it, and a tick to mark it done.

  > **8.2 status (2026-12-07):** built. `core/insertHints.ts` and `content/insertHints.json` (10 hints) feed `InsertHints.svelte` on the Inserts tab. Do it is stored as `hint/<id>`. It counts only while the move or option box stays ticked, and the Crew's follower card uses the result. 4 tests. Checked in the browser on a test Marshal: the tags list went from pick 3 to pick 5 and the damage to d10.
- **8.3 Steading.** A **Steading** tab on the campaign screen (every campaign, GM and player) and as a column on the character screen. Holds: Fortunes, Surplus, Prosperity, Population, Defenses with the book's meaning of each value; the book's improvements and assets with their effects; residents and places in and around the village, with notes. **Every device keeps its own steading**, shared by file like everything else (in the campaign file and the backup; syncing later). Steading rolls still ask for the number, **prefilled from the steading**.

  > **8.3 status (2026-12-07):** built, see `INTERFACE.md` B5. `core/steading.ts` (6 tests), `ui/steadings.svelte.ts` and `SteadingView.svelte`, shown on the GM tab, its own screen for players (`#/steading/<id>`) and the character column. The GM fight saves now update only their own fields, so they can't put back an older steading. Checked in the browser: stats, *lacking*, the Palisade ticked off and marked done (Fortunes +1, Palisade added to the list), and the rolls prefilled (Prosperity 1 − 1 = 0 while lacking).
- **8.4 GM layout.** The campaign screen's tabs (Overview, Boards, Notes, Reference, Steading) can be shown in up to 3 columns on a wide screen, the same way as the character screen; kept per device.

  > **8.4 status (2026-12-07):** built in `CampaignScreen.svelte` (see `INTERFACE.md` B2, Columns). Checked in the browser on a test GM campaign: Notes + Reference + Steading side by side; switching on Boards dropped Reference; Boards got the double width.
- **8.5 Attachments on boards.** Any entry can be attached to a board card (e.g. loot or monsters to a location text card): small **chips docked along the bottom** of the parent card that move with it; drag a chip off to detach. Attachments belong to **that card on that board**. Clicking a chip opens the entry in a **side view** beside the board (monster with Add to fight, item with Give to player). Text cards stay plain (no kinds).

  > **8.5 status (2026-12-07):** built. `core/boards.ts` has `attach`, `detach` and `moveAttachment` (1 test). Every card has 📎, which opens the finder with "📎 Attach to <card>". The chips sit at the bottom of the card. Tap one to open the side view. Drag it onto another card to move it there, or onto the empty board to make it a card of its own. × takes it off. Checked in the browser on a test GM campaign: attach through the finder, open, drag onto the board, drag onto another card.
- **8.5b Polish from the user's review (decided 2026-12-07 evening, the user), before 8.6:**
  - **Steading uses the sheet's parts:** the same tick boxes, and the stats' −/+ like the HP stepper on the Sheet tab.
  - **Stats explain themselves:** kept as the book's start plus changes. Hover (tap on a phone) shows the breakdown: start, each improvement, "changed by hand", and the roll value while *lacking*. The baseline is always visible.
  - **Removed lines come back from a list:** × deletes a resource, fortification or place. "+ Add" offers the book's lines and improvement lines not on the list now, or free text.
  - **Improvements:** all of the book's are listed, sorted by state: done, in progress, then a folded "Not started (n)". Folded, each still shows its effect and its state. The GM can **hide** ones not available in this campaign, and show them again from a "Hidden (n)" fold. The GM's own improvements are still added with "+".
  - **Excluded / veiled / special content moves to the Reference tab:** the GM edits it there; players see it read-only (in the campaign file).
  - **Reference tab:** the cards fill each column top to bottom and close up when one is folded or opened (no gaps from tall neighbors).
  - **Boards in split view:** each column scrolls on its own at the screen's height, and the board fills its column's full height. The page as a whole no longer scrolls.

  > **8.5b status (2026-12-07):** built. `StepTile.svelte` is now the Sheet tab's HP/Armor/Level tile and the steading's stat tile. `core/steading.ts` has `statBreakdown`, `improvementState`, `effectSummary` and `linesToAdd`, plus `hiddenImprovements` (3 tests). The content lists stay in the steading, so the steading file carries them to players. The Reference tab uses fixed columns. Checked in the browser on a test GM campaign: Fortunes +3 = start +1, Palisade +1, by hand +1; a resource removed and added back; Market hidden; split view with Boards + Reference + Steading (the page no longer scrolls, the board is 708px tall in a 781px column); the HP tile − / +.
- **8.5c Notes on every card (decided 2026-12-07 evening, the user):**
  - **One strip down the right edge of every card:** the ⚑ (book entries), under it a faint **🗒+** that is always there (nothing appears or moves on hover any more), then one **🗒** per linked note, stacked downward. Hover (tap on a phone) shows the note as now.
  - **Short titles when there's room:** each linked 🗒 shows the first word or two of its title when the card is wide enough (e.g. a PC screen with few columns), only the icon otherwise.
  - **Many notes:** the strip grows and the card gets taller if needed.
  - **Every card:** moves, arcana, items, follower cards (Initiates, Crew, …), the Sheet tab's zones (Condition, Stats, Fight, Gear), each steading section, and board, player and opponent cards. New link keys for what isn't an entry (a sheet zone, a follower, a steading section).

  > **8.5c status (2026-12-07):** built, see `INTERFACE.md` C1 "Notes on every card". `RailCard.svelte` and `NoteLinks` (rail mode) replace the hover "+ Note". New link kinds in `core/notes.ts`, with tests. Checked in the browser on a test Blessed: a note added on Enfys on the Initiates page shows on Enfys's follower card on the Sheet tab, with "Enfys kennt…" and the popup opening leftward. The note's link reads "Eingeweihte der Danu · Enfys, im Noviziat". The steading has 10 strips; the Reference tab 53 (52 with ⚑).
- **8.5d Notes tab and note pop-up (decided 2026-12-07 evening, the user):**
  - **Players get their own Notes tab** (no longer at the bottom of the Story tab).
  - **Phone bottom bar:** eight tabs, so the bar **scrolls sideways**.
  - **New notes in a pop-up** at the click spot, like the dice pop-up: title, text, links. Tapping a linked 🗒 opens the **same pop-up** to change the note.

  > **8.5d status (2026-12-07):** built, see `INTERFACE.md` A2, A2c and C1 "The note pop-up". `NoteEditor.svelte` (split out of `NoteList`) is shared by the list and the new `NotePopup.svelte`. Checked in the browser on a test Blessed: 🗒+ → New note opens under the button with the title focused and no navigation; text saved and the 🗒 shown on the move; an empty new note thrown away on Esc; a tap on 🗒 opens it; an outside tap closes it. On a phone (375px) the bar scrolls with 8 tabs and the open Notes tab stays in view.
- **8.5e Moves tab: order and names only (decided 2026-12-07 evening, the user):**
  - **Category order:** drag the chips on top; the lists follow. Remembered per character.
  - **Names only:** a tick box that folds every move to its name and 🎲; a faint 🗒 when notes are linked; tap to unfold. The unfolded moves are remembered per character.
  - Also: the Inventory lines, broken by the 8.5c note strip, fixed (af38484).

  > **8.5e status (2026-12-07):** built, see `INTERFACE.md` A2 (Moves). `foldContext.ts` lets the Moves tab fold `EntryCard`s. Checked in the browser on a test Blessed: Basic moves dragged first with the mouse (chips and lists reordered, the category stayed on, the order saved); Names only folds all 35 cards with their 🎲 and the 🗒 on the move with a note; unfolding shows the strip and is remembered. The long press on a touch screen could not be tried with the test browser (it sends mouse clicks).
- **8.5f Phone fixes from the review (noted 2026-12-07 late evening, the user; built in the night run of 2026-12-08):**
  - **Moves tab, Names only, on a phone:** the ▸ / ▾ fold symbols look broken. Make them clear, tappable (about 44px) and lined up, folded and unfolded alike.
  - **Sheet tab on a phone:** the note strip (🗒+) on the Sheet zones spoils the layout, worst on the Stats (the stat names run together, the debility labels are cut off). The strip must not take width from the content there; e.g. let it sit in the zone's header line, or overlay a corner, wherever the zone is narrow.
  - **"From background" in Names only:** the background section ignores the mode. It folds to its name (with its 🎲 if it rolls) like a move, unfolds on a tap, and is remembered like the moves.
  - **Level Up tailored to the character (added 2026-12-08, the user):** on a character, the Level Up move (Book I p. 528) shows only the steps that apply. Step 4 (max Stock +1 on even levels) only for the Blessed or a character with a sacred pouch; step 5 (a new invocation on even levels) only for the Lightbearer or a character with Invoke the Sun God; the remaining steps renumbered. Wherever else levelling up shows another playbook's rules (the Level up dialog, the Sheet's level-up note), the same. Book pages to look at (library, finder) keep the full text.
- **8.6 Book II places.** **All regions and sites** of Book II as entries (kind `place`; a region's sub-places as parts of it). Their pick/roll lists work **like the monster tables** (chips to pick or 🎲 roll, kept on your copy: a board card or a library copy). GM-only parts are **hidden** (Give to player leaves them out unless revealed). Library: a **Places** section by region (also in the finder), **+ Location** for your own, **copy to edit**, and **auto-link**: monsters and arcana a place mentions are offered as one-tap attachments when it's pinned to a board.
