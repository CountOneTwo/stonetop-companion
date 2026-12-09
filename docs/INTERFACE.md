# Interface: what you see

> **Status:** Agreed 2026-12-05. Walks through the screens step by step: first the player, then the GM. Built from what's already agreed in the other documents. Sketches: [`sketches/interface.html`](sketches/interface.html).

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
- An always-visible **language button** "EN · DE" (the current one bold): a tap switches the whole app, interface and game text; switching to EN is also how to see the English original (decided 2026-12-06: one place for the language).
- A **⚙ settings** button: language, appearance (theme and font), about & attribution (CC BY-SA). *(Corrected 2026-12-09: **Back up everything** is a button on the start screen itself, see "As built" below; GM mode follows the campaign you run.)*
- A gentle **backup reminder** if nothing was exported for a while (`TECHNICAL.md` 5).
- **As built (code review fix, 2026-12-09):** **Back up everything** (start screen, shown once there is a campaign or a library entry) saves *everything on this device* in one file, `backup-<date>.backup.json` (format `stonetop-companion/backup`, version 1): every campaign as it is (name, role, its **steading**, **boards** and **fight**), every character, every note (the GM's and the players' own) and the **whole custom library**, used or not. The roll history, column choices and other device settings are not in it. **Import file** recognises a backup and restores it as a whole: each character comes back in its own campaign, a campaign you run stays one you run. If some of it is already on the device, one question: **Keep what is on this device** (only add what's missing; picked first, so nothing here is overwritten by accident) or **Replace them with the version in the backup**. A damaged backup is refused and nothing is written. The reminder now counts changes to campaigns (steading, boards, fight) and notes too, not only characters. Older "Back up all" files (character files) still import as before.
- **Imports are all or nothing (code review fix, 2026-12-09):** importing a campaign, character or library file first asks every question (replace a character that is already here? replace a custom entry that differs?), then writes everything in one go. If something cannot be written, nothing of the file is kept and the start screen (or campaign screen, or library) says the file is damaged, instead of leaving half a campaign behind. A file whose records are incomplete (a note without its owner, a character value that is not a value) is refused before anything is written.

### A2. The character: playbook view plus tabs
On a phone, a character is split into **six tabs** along the bottom of the screen (like many phone apps). On a PC or tablet (decided 2026-12-05), the six parts are **toggle buttons** in the top bar: you switch on the ones you want, and they sit **side by side as columns**, sharing the width; ~~each column scrolls on its own~~ **changed 2026-12-06 (the user): the columns scroll together as one page** (the top bar stays in place), so no column has its own cut-off and there is no blank space to scroll into; a shorter column simply ends earlier. The choice is **remembered on that device** (proposed default: Sheet + Moves + Gear). The **Playbook** is one of the toggles; it's laid out like the paper sheet as a two-page spread, so it takes more room (e.g. Playbook alone, or Playbook + Moves).

| Tab | What's on it |
|---|---|
| **Playbook** (decided 2026-12-05) | The playbook **as it's designed in the book**, in its original order. Fully clickable; it's the same data as the other tabs, just laid out like the paper version. (Changed 2026-12-06: the inserts are no longer sub-tabs here, they are on the Inserts tab.) Wherever a choice says "pick N", the other options are **hidden once N are picked** and come back when one is unticked (decided 2026-12-06). The count ("pick 1", "0/1") stands in a **narrow column left of the options**, and **short options stand side by side** as in the book (long ones, ones with text under them and lists of write-in lines keep one per line). A **"pick 2–3"** choice shows the numbers to tap (2 | 3, the most to start with): the rest fold away after that many (all decided 2026-12-06). **All text fields look the same**: a framed box (corrected 2026-12-06: not an underlined line); a longer answer is a box of three lines that can be made taller. A choice's own question or lead-in ("What do the folk of Stonetop leave as offerings?", "rites of…") stands above its options, unless the heading already says it (decided 2026-12-06). On a character, **untaken moves are greyed out** but stay visible (decided 2026-12-06). **Move lists** (playbook, inserts) build on the book's order but make it visible (decided 2026-12-06): a short heading per level group ("From level 1", "From level 2", "From level 6"), A–Z within a group in the language shown (the book bends the alphabet in a few places to fit its columns; the app doesn't), a move that needs another of its group indented under it (↳), and a **search box** over lists of 8+ moves (name in either language, or text). |
| **Sheet** | ~~Name and playbook at the top~~ (step 10.3, 2026-12-09: they stand in the top bar instead, see below); **stats in pairs with their debilities** (tap a stat to roll); "Next roll" switch; **HP, armor, level** (**2026-12-06, the user chose:** three tiles in a row, label on top, the number large, − and + under it, like the paper sheet's top row); **XP as a row of boxes toward the next level** (+1 button; "Mark XP" on a miss ticks it; a **Level up** button appears once XP reaches 6 + 2 × level; XP can go past it, levelling up subtracts the amount and keeps the rest; the button reminds that levelling up happens in a quiet stretch at home; **shown 2026-12-06:** a green line marks where levelling up is possible, the extra boxes stand after it with their count ("13 extra"), and while XP is at or past the line a note says how much levelling up uses and offers **Burn Brightly −2 XP**, Book I p. 231; the Playbook tab shows the same XP row); a **Holding** box for hold and move counters (`MOVES.md` 4); **damage die** (tap to roll); **equipped weapons with tags**; load level. Everything you look at during play. |
| **Moves** | **Every move a player can make** (decided 2026-12-05): basic, special, your playbook's, your inserts'. First, **From background** (added 2026-12-06, the user): the background picked with its text, since some backgrounds are a move of their own (the Heavy's Sheriff), rollable there. A row of **checkboxes on top** shows/hides each category (remembered per character). Taken playbook moves first, untaken greyed out; each laid out like the Playbook tab's move list. A **search box** on top filters every category shown (decided 2026-12-06). Roll buttons. **Order and names only** (step 8.5e, decided 2026-12-07, the user): **drag the category chips** into the order you want (a long press first on a touch screen) and the lists below follow; a **Names only** box folds every move to one line (▸, its name, its 🎲 buttons, and a faint 🗒 if notes are linked; the notes themselves show once it is unfolded); tap the name to unfold, ▾ to fold again. The order, the mode and which moves are unfolded are remembered per character on this device. **As built (8.5f, 2026-12-08):** the fold control is one 44px button in each card's left gutter, a drawn chevron in both states, the names lined up; "From background" is a card like a move (its name in the card) that folds the same way and takes notes. On a character the **Level Up** move shows only the steps that apply (Blessed / sacred pouch, Lightbearer / Invoke the Sun God), renumbered; the library and finder show the book's full text. **One filter line (step 10.1, decided 2026-12-09):** the search box, then chips: **Show 6 of 11 ▾** unfolds the same drag-ordered category boxes underneath; **Names only** folds every category (half-filled when only some are folded); **Taken only** hides the untaken own moves (remembered per character); the move count as a one-line chip ("⚠ 8 moves, level 4 allows 7", or "1 move to pick") that unfolds the full text. **Names only per category:** each category heading has its own small **Names only** chip. A **new character** starts with the basic, special and expedition moves in Names only; an existing one keeps what it had (saved per character on this device). |
| **Gear** | Inventory with use boxes and the load total; **+ Add** opens the gear picker (`GEAR.md`). Arcana appear here too: at the end, each as a card, with **+ Arcanum** (step 5.3, `GEAR.md` 4a). **Carried first (step 10.2, decided 2026-12-09):** the Inventory insert's two item lists (items, small items) show only what is marked (◇ or □ ticked, or a ○ in use); under each, **From the book's list (n) ▸** unfolds the book's whole list unchanged (marked items included, so a row doesn't jump away while you tick it). With nothing marked yet the book's list starts unfolded. Undefined ◇ / □, Possessions and Prosperity stay where the book prints them. The same applies wherever the Inventory is drawn on a character (it isn't one of the attachable inserts, so the Inserts tab doesn't show it). |
| **Inserts** (decided 2026-12-05) | Each attached insert **in full, in book form** (changed 2026-12-06: the cards with only a few parts were not usable), except the Inventory's item list, which shows what's marked first with the book's full list folded below (changed 2026-12-09, Phase 10, `SCREEN_SPACE.md` 2a), a sub-tab per insert when there are several, **remove** (asks first) under it and **+ Add insert** below. |
| **Notes** (added 2026-12-07, step 8.5d, the user) | The player's own **session notes** (A2c), as a tab of their own instead of at the bottom of the Story tab. |
| **Story** | What doesn't change often: background, origin, look, drive, the playbook's other fill-ins. Inserts' non-move parts (e.g. an animal companion's details) appear here as their own sections. |

**Death's Door at 0 HP** (decided 2026-12-06, the user): when HP drops to 0, a red card appears on the Sheet under HP with Death's Door (Book I p. 233) and its 🎲 roll +nothing; below it, what of the character's own changes the move (a taken move such as the Heavy's Hard to Kill or Unstoppable, the Would-be Hero's Never Gonna Keep Me Down, or the Destined background), with the text that says how. ✕ closes it (the GM may rule otherwise); HP back above 0 takes it away. On the GM's player card, a character at 0 HP has a **☠ Death's Door** button that unfolds the same text (no roll there: the player rolls).

Opening a character shows **the tab that was open last time** (decided 2026-12-05).

**Eight tabs on a phone** (step 8.5d, decided 2026-12-07, the user): the bottom bar **scrolls sideways** when the tabs don't fit; each tab keeps a size you can hit, and the open tab is scrolled into view. **Step 10.3 (decided 2026-12-09):** a soft fade at the edge where the bar scrolls on, so the tabs off-screen are hinted.

**The character frame (step 10.3, decided 2026-12-09):** **one name, not two**: the top bar shows the name with the playbook in a small line under it, on every tab and size; the heading at the top of the Sheet is gone. On a PC the columns stand **14px apart** in the page colour, each edged by a line, so they read as separate pages (they still scroll together). On the Sheet, a stat tile's small **×** sits in its own row above the stat's name instead of on it. The **range table** starts folded on a phone ("▸ Ranges: hand · close · reach · near · far") and unfolded on a PC; where it is narrow (a phone, a PC column under ~30em) the five bands are short rows (a bar growing with the distance, the name, what it means, the example or your weapons) instead of columns.

### A2c. Session notes (decided 2026-12-05)
- The player's own notes, as a list of **dated entries**, one per session, newest first. "+ New session note" starts today's.
- Free text; belongs to the character (so it travels with the character file). Can link to entries (C1).
- *(proposed)* Placed at the bottom of the Story tab, to keep the number of tabs small on a phone.
- **As built (step 6.7, decided 2026-12-06, the user):** at the bottom of the Story tab, **Session notes**: "+ New session note" starts today's; each note has a title (the date shows until you give one), the session date and plain text with line breaks, saved as you type; newest first, the newest unfolded. **Private**: kept on this device and *not* in the character file (this replaces "travels with the character file" above); only your own "Back up everything" keeps them.
- **Own tab (step 8.5d, decided 2026-12-07, the user):** the notes moved from the Story tab to their own **Notes** tab (A2); "Open in notes" goes there.

A **dice button** is always visible in the corner: it opens the roll history (`DICE.md` 4).

### A2b. Inserts (agreed 2026-12-05)
Inserts are entries like everything else (`DATA_MODEL.md`), attached to a character. They appear in three ways (decided 2026-12-05): **whole, in book form**, on the Inserts tab (with adding/removing; changed 2026-12-06); and **spread** over the aspect tabs as below, so their parts are at hand during play. On a phone that makes six tabs; that's accepted.

**Hint cards (step 8.2, decided 2026-12-07):** a move that changes an insert puts a card "To do from your moves" on top of the insert. The moves are Veteran Crew and Heroes to the Last on the Crew, and Magnificent Specimen and Beast of Legend on the Animal Companion. There is one line per ticked option box, or per time a move is taken. Each line has **Do it** where the app can apply it: 2 more tags to pick, +2/+4 HP each, damage d8 or one size up (max d10), or *exceptional* ticked. Each line also has a **Done** tick for doing it by hand. Done lines fold into "Done (n)" with Undo. The Crew's worked-out numbers ("Now: HP 8 each, damage d10") show on the card and on its follower card. An insert with open hints has a dot on its sub-tab. The hints are data in `src/content/insertHints.json`.
- **Getting one**: during creation when the playbook calls for it, or later with **+ Add insert** (e.g. when something in play gives a character a new insert).
- **Where its parts appear**, so nothing needs a separate place:
  | Part of the insert | Shows up in |
  |---|---|
  | Moves (e.g. invocations) | **Moves** tab, as its own category named after the insert |
  | An arcanum's moves | **Moves** tab, a category per arcanum held, the hidden side's once revealed (`GEAR.md` 4a) |
  | Things tracked in play (a companion's or crew's HP, loyalty, …) | **Sheet** tab, as a collapsible card below the character's own tracks |
  | Gear (the Inventory insert) | **Gear** tab |
  | Descriptions, fill-ins, background | **Story** tab, as its own section |
- An insert can be removed again (asks first).

### A3. Rolling *(proposal)*
- Tapping a stat, a damage die or a move's Roll button opens a **result panel** sliding up from the bottom: dice, total, band, and (for a move) that band's text. **On a PC or tablet (changed 2026-12-06, the user): a card in the middle of the screen**, larger dice; a tap beside it or Escape closes it. **Changed again 2026-12-06 (the user): the result card appears where the advantage window was** (on any screen), kept whole on the screen. A hit of a move that deals your damage (Clash, Let Fly, Ambush, The Hammer and the Book, Call the Shot) shows the damage card's options right in the result ("Roll your damage"), to roll the damage from there.
- **Advantage/disadvantage** (decided 2026-12-05, see `DICE.md` 2): the stats are shown in their three **pairs** (STR/DEX, INT/WIS, CON/CHA) with the matching **debility checkbox under each pair**; a ticked debility gives that pair's rolls disadvantage and **colours the whole pair red** (2026-12-06, the user: it was easy to miss). **Each half of a pair is one big roll button** (name and score; 2026-12-06). **HP, Armor, Level** (2026-12-06, the user, from a sketch): the left part of each tile is −, the right part +, the full height of the tile; where the room is narrow (a phone, a PC column under ~480 px) the three tiles are full-width rows. **XP** is one segmented bar, a segment per point needed (6 + 2 × level): a tap fills up to that segment, a tap on the last filled one takes one off; a full bar turns green, with a "+N" button for XP past the line. ~~Below, a "Next roll" switch~~ **Changed 2026-12-06 (the user): every roll first asks** in a small window whether advantage or disadvantage applies (`DICE.md` 2). With a debility they cancel out.
- **Built 2026-12-06 (step 3.3):** a move's roll is a row of small 🎲 buttons under its text, one per stat it names, with the character's score; the panel then shows the move's name and the book's text for the band.
- The panel stays until you close it or roll again, so the table can read it. **Closing (2026-12-06, the user):** a tap anywhere on the card closes it, except on its buttons (history, ⚑, Mark XP, the damage options); no × button; Escape and a tap beside it close it too.
- On a miss, the panel has a **Mark XP** button.

### A4. Open questions
See the questions in the current discussion round; answers get folded in here.

---

## Part B: The GM (agreed 2026-12-05)

### B1. Being the GM (decided 2026-12-05)
- **Devices**: the GM mainly uses a **laptop, tablet or PC**; that's what the GM side is designed for. On a phone, a board is shown as a simple list of its cards plus the opponents panel.
- Your **role is set per campaign**: "I play in this one" or "I run this one". So you can play in one group and GM another on the same device.
- In a campaign you run, the sections below appear; the **Players overview** is the first thing you see.
- **As built (step 6.1, decided 2026-12-06, the user):** a campaign you run has a large **Open GM screen ›** button on the start screen, under its name (decided 2026-12-06, the user: clearer than the first small "Players overview" button), which opens its own campaign screen (`#/campaign/<id>`). There, **Import character file** brings in a player's file, and each character is a **card** side by side (stacked on a phone): name, playbook, level; HP with − / + (red border at 0); armor, XP, load (light/normal/heavy), damage die; the debilities as chips to tick; the weapons carried with their tags. HP and debilities change right on the card; the name opens the full sheet with all tabs, editable, with **‹ ›** in the top bar to flip through the campaign's characters (Back returns to the overview). Boards and notes join this screen in later steps.
- **Opponents (step 6.4, decided 2026-12-06, the user):** the first tab is now **Overview**: the players, then **NPCs & monsters** as cards of the same kind (HP, armor, attacks to roll, a note); added from Book II's monsters with a count, as your own quick opponent, or from the finder (`GM_SCREEN.md` 4).
- **GM reference (step 6.2, decided 2026-12-06, the user):** the campaign screen has two tabs, **Players | Reference** (Players is now **Overview**, step 6.4). Reference is a cheat sheet of Book I's GM material: Agenda (shown in full), Principles, GM moves, Exploration GM moves, Homefront GM moves, Threat moves; each group a foldable card with its book page, each move a name to tap for the book's text. **GM mode** is on while a campaign you run is open (its screen and its characters' sheets): only then does the finder include the GM material, with its own **GM** chip. Everywhere else (your own characters, the start screen) it is left out.

### B2. A GM's campaign
| Section | What's in it |
|---|---|
| **Players** | *(Built as the Overview tab, with the fight's opponents below the players, step 6.4.)* The imported characters. An **overview** shows everyone's key numbers side by side (HP, armor, debilities, load, XP) **plus their equipped weapons with tags** (decided 2026-12-05); tap one to open the full character with the same tabs a player has (editable). |
| **Boards** | *(Built as the Boards tab, step 6.3; GM_SCREEN.md 3.)* The GM screen boards (`GM_SCREEN.md`), grouped under named groups ("Session 4", "The Ford"). Opens the free board with the opponents panel on the right. |
| **Reference** | Everything to look up: all player moves, **GM moves and principles**, the **bestiary** (Book II monsters), arcana, gear. Each with a pin icon. |
| **Library** | Custom entries (shared across campaigns); "+ New" with templates and creation flows, e.g. **monster creation**. *Built (5.4):* a start screen section opens it; templates for item, minor/major arcanum and move; the block editor; Copy and change from the finder; import/export (`GEAR.md` 3). *Built (6.5):* **+ Monster** starts monster creation (`DATA_MODEL.md` 5); a monster made so opens its steps again with Edit. On the GM screen, **Make a monster** (next to + Monster) does the same and, at Finish, offers to add it to the fight with a count. |
| **Notes** | The GM's own session notes for the campaign, with links to entries (C1). *Built (6.7):* the campaign screen's **Notes** tab (Overview | Boards | Notes | Reference): the same dated notes as a player's, newest first, each with **📌 Pin to board** (a note card on the board shown); never in a file for players. |


**Columns (step 8.4, decided 2026-12-07):** on a wide screen (768px and up), the five tabs (Overview, Boards, Notes, Reference, Steading) are switches, like the character screen's columns. Up to **3** can be shown side by side, in tab order, and at least one stays on. Switching on a fourth drops the one switched on longest ago. Boards get a double-width column. Opening a note from elsewhere switches its column on. The choice is kept on this device (`campaign-columns`). On a phone the tabs stay tabs.
In split view (step 8.5b) the columns are as tall as the window below the tabs. Each scrolls on its own, the page itself doesn't scroll, and the board fills its column's full height.

**Screen space (step 10.4, decided 2026-12-09, the user):**
- **One wide column:** with only the Overview (or only Boards) switched on, the page uses the full width (no more centred 80em); from 1100px wide the Overview puts **Players** and **NPCs & monsters** side by side as two halves, so the whole fight is on one screen.
- **Compact player rows:** a **Compact** chip next to *Import character file*. Each player becomes one row: ▸, the name (opens the sheet), HP − n/max +, armor, ☠ when at 0 HP; the debilities that are marked stand under it as red chips (a tap clears one). ▸ unfolds the row to the full card (▾ folds it again). Phones start compact, a PC with full cards; the choice is remembered on this device (`campaign-compact`).
- **Phone tabs** in one scrolling row, Export in the top bar's ⋯ (see C0d).

### B3. Handing things to players
- The GM can **export a single entry** (e.g. an arcanum with hidden parts, a custom item) as a file for a player to import (`GEAR.md` 3, `DATA_MODEL.md` 7).
- Revealing a hidden part in v1: the GM reveals it and sends the updated entry/character file again.
- **As built (step 6.6):** ⇩ Give to player (library, finder in GM mode, board cards) with "Reveal before giving" (`GEAR.md` 3). **⇩ Export campaign** at the right of the campaign screen's tabs saves everything of the campaign (`*.campaign.json`: `{ format: 'stonetop-companion/campaign', version: 1, exportedAt, campaign, characters, notes, library }`, the campaign with its boards and opponents, its characters, its notes, the custom entries used); **Import campaign** on the start screen (the one Import file reads it too) adds it, and asks before replacing a campaign with the same id. No player version of the campaign file yet (`SYNC.md` 2a).


### B5. The steading (step 8.3, decided 2026-12-07)
Stonetop's own playbook (Book I p. 154–165) is kept with the campaign on each device. Every device keeps its own; they are not synced yet. It lives in three places:
- the **Steading** tab on the GM screen;
- a **🏘 Steading** button on the start screen for a campaign you play in;
- a **Steading** column/tab on the character screen.

All three show the same view (`SteadingView.svelte`):
- **Size** (with its effect) and the four stats, −1…+3, as the Sheet tab's tiles (StepTile: the left part −, the right part +). **Surplus** has no upper limit. Under each stat: its start (e.g. "start +1") and, for Prosperity while *lacking*, the number rolled. Hovering shows where the number comes from; ⓘ opens it with the meaning: the book's start (+0 for Population after Township), each improvement done, and "changed by hand" for the rest (step 8.5b).
- The three **debilities**, with their effects, ticked with the sheet's boxes.
- The **season** (step 9.8, decided 2026-12-08): "Now: Summer", the **🍂 Seasons change…** button, and the reminders the move left (gains to play out with their book text, winter consequences, the winter's second meal with its own roll, each dismissed with ×). The button opens the move as a flow (`SeasonsDialog.svelte`): the season (next one suggested), the book's text for it, the dice (🎲 here or typed in), the gains, and one summary whose lines can be unticked before **Apply**. The same button is on the Seasons Change move card wherever a campaign is open (not in the finder).
- **Resources**, **Fortifications** and **Places of interest**: the book's lines and lines written in. A line can be marked *lost* (struck through) or removed with ×. **+ Add back** lists the book's lines and improvement lines that are not on the list now (step 8.5b). Places have a note.
- The **17 improvements**, sorted by state (step 8.5b): done and in progress first, then the rest under a folded **Not started (n)**. Folded, each still shows the first sentence of its effect. Each requirement group is ticked off ("Requires 2 of the following") and shows as met. **Mark done** applies the stat and list changes the improvement names, and "Not done after all" takes them back. Township sets the size to town and Population to +0. On the GM screen, **Hide** moves an improvement that isn't available in this campaign to **Hidden by the GM (n)**, where **Show again** brings it back. The GM can add improvements revealed in play (name, summary, requirements, effects, done).
- **Assets** and **coins** (silver and gold: purses, handfuls, coins).
- **Residents** and **neighbors**: name with 🎲 from the book's name lists, pronouns, home (neighbors), occupation, and traits (suggested from the book's list). The five tradesfolk the book prints are there to be named.
- The **content** lists (excluded, veiled, special handling): the GM writes them on the **Reference** tab (its first card); players see them read-only here once shared (step 8.5b). Notes, and **⇩ Export / Import steading** (`*.steading.json`, format `stonetop-companion/steading`, version 1).

It is saved in the campaign record (`campaign.steading`), so the campaign file and the backup of everything (A1) carry it. Steading rolls (Deploy, Muster, Pull Together, Trade & Barter, Requisition) still ask for the number, **prefilled from the steading**, with Prosperity 1 lower while lacking. The text is data: `src/content/steading.json`, written by `tools/content/steading.mjs`.

---

## Part C: For both

### C0. Mistakes can always be fixed (decided 2026-12-05)
- **Every number and box can be changed by hand**, in both directions: XP, HP, hold, uses, move marks, level. Counters have **− and +**; boxes untick with a tap. Nothing the app fills in automatically (hold after a roll, XP after a miss) is locked.
- After an automatic or one-tap change (Mark XP, a roll filling in hold, spending, ✕ dropping hold), a short **"Undo"** message appears at the bottom for a few seconds.
- Rolls themselves stay in the roll history; they aren't undone (re-rolling a bad result isn't the point), but anything a roll changed can be.
- Deleting something bigger (a character, a campaign, an insert, a board) asks first.
- **Typing is kept (code review fix, 2026-12-09):** every free-text field (the sheet's fill-ins and blank lines, board text cards, line labels, opponent notes, session notes, the steading's fields) saves after a short pause in typing (about half a second), when you leave the field, when the screen closes (also by the phone's back button) and when the app is put in the background or closed.
- **When something fails (code review fix, 2026-12-09):** if saving fails (notes, steading, campaign, library or a character), a bar at the bottom of every screen says what wasn't saved ("Not saved: the steading"), until dismissed; the app first reopens the database once and tries again. A screen that can't be drawn shows "Something went wrong" with the error, **To the start screen**, **Try again** and **Copy as text**, instead of a blank page; a single block that can't be drawn says so in its place and the rest of the sheet stays.
- **Open twice (code review fix, 2026-12-09):** with the app open in two tabs or windows on one device (or the installed app and a tab), a change saved in one shows in the other: the open character, the campaign (fight, boards, steading), its notes, the library and the start screen are read again. A copy with typing or saves of its own still waiting reads again only once they are saved, so neither undoes the other. Nothing is sent off the device.
- **New versions (code review fix, 2026-12-09):** a new version of the app no longer takes over an open page silently. When one has been downloaded, a bar at the bottom says **A new version of the app is ready** with **Reload** (saves what is still being typed first) and ✕ (later: the new version then starts the next time the app is opened). An app left open looks for a new version every hour. If a newer version open in another tab changes the database, this tab lets go of it and the bar says **The app was updated in another tab** with **Reload**, instead of failing to save without a word.
- **Deleting cleans up (code review fix, 2026-12-09):** deleting a character or campaign also removes its change log and what this device remembered for it (roll history, the board shown, the Moves tab's order and folds). Switching tabs is no longer written to the change log, and the log keeps the newest 2,000 changes per character.

### C0b. Light and dark (decided 2026-12-06)
- The user found the bright sheet tiring over a long session. **Settings → Appearance: Auto / Light / Dark**, Auto by default (follows the device). Remembered on this device only. Dark is a warm dark (dark brown-grey paper, warm off-white ink, a softer brown accent), not pure black, so it keeps the parchment feel. All colours live in theme/theme.css; text on coloured buttons uses its own colour (on-accent) so it stays readable in both.

### C0b2. Fonts (decided 2026-12-08, OQ 96)
- **Settings → Appearance → Font: Book / System / Readable**, Book by default, remembered on this device only (like light/dark).
- **Book**: the book's words (move text, playbooks, entries) and the headings in **Alegreya** (serif, as in the book); the app's own text (buttons, labels, tabs, notes) in **Alegreya Sans**, the same family, so the controls stay compact and book text is told apart from app text. One size step larger than the system font (16px body), because Alegreya's letters are small; numbers use lining figures.
- **System**: the device's own font (the look before 2026-12-08). **Readable**: Atkinson Hyperlegible (letters easy to tell apart) for everything.
- Self-hosted woff2 (latin subset, regular/italic/bold/bold italic), stored for offline use, no font CDN. SIL Open Font License 1.1, credited on Sources & license. Not chosen: Alegreya everywhere (clipped controls on a phone), Vollkorn. The trial and its screenshots: docs/FONT_OPTIONS.md.

### C0c. The Sheet tab in zones (decided 2026-12-06)
- The user found the sheet busy: about fifteen outlined boxes of equal weight, nothing read as belonging together. Now **four zones, each a small label above one frame**: **Stats** (the pairs with their debilities), **Condition** (HP, Armor, Level, XP), **Fight** (the damage card, then the range tags), **Gear** (the load card). Inside a zone the tiles are soft patches without outlines (theme colour --color-tile); the controls are unchanged (big − / + zones, stat roll buttons, segmented XP). Colour is kept for meaning: brown for what rolls, red for harm (a marked debility still turns its pair red), green for progress. Inserts below stay their own collapsible cards.

### C0d. Phones and tablets (step 7.1, 2026-12-07)
- **As built:** on a touch screen (`pointer: coarse`: phones and tablets) everything tapped is at least **44px** high (`--tap-size` in `theme/theme.css`): buttons, selects, folding headings; icon buttons (⚙ ⧉ ✕ ⚑ 📌 …) also 44px wide; the boxes to tick are 44px targets around the same small box; the XP bar 44px high. Text fields use **16px** type there, so a phone doesn't zoom the page when one is focused. A few controls stay smaller on purpose (class `compact`): the × in a stat's corner, the stat "Choose" select in creation, the note pills (🗒 title, + Note, 36px), the language switch (40px). With a mouse (a PC) nothing changed.
- Character creation and monster creation: on a touch screen the numbered **step buttons are one row that scrolls sideways** (the current step kept in view) instead of wrapping onto two lines.
- ~~Campaign screen on a phone: the four tabs share one line; ⇩ Export campaign is on the next.~~ **Step 10.4 (2026-12-09):** the five tabs are one row that scrolls sideways, like the character's; ⇩ Export campaign moved into a **⋯** in the top bar.
- Tablet: on a screen under 1024px wide a character first opens with **two columns** (Sheet + Moves) instead of three, which are too narrow at 768px; a choice you made is kept.
- Checked at 375×812 (phone) on every screen: no sideways scrolling anywhere, dialogs fit with their buttons reachable, the bottom tab bar and the roll result don't cover content.

### C1. Notes linked to entries (decided 2026-12-05)
- Any note (a player's session note, the GM's campaign notes) can be **linked to any entries**: a move, an item, a monster, a character, a board card, another note. One note can link to many entries.
- Every linked entry shows a **small named note icon** (the note's title) wherever it appears. **Hovering** (PC) or **tapping** (phone, where there's no hover) shows the note's content in a small popup; from there, open the full note.
- Linking: from the note ("+ Link entry", search) or from the entry ("+ Note").
- Notes are entries themselves (`DATA_MODEL.md`, kind `note`), so they fit the later scenario graph.
- **Privacy** (decided 2026-12-05): a player's notes are private to that player; the GM's notes are never part of a file sent to players.
- **As built (step 6.8):** on a note, **+ Link entry** opens the finder, where an opened entry has "🗒 Link to the note …"; the linked entries are chips (tap: open in the finder, ✕: unlink). On every entry card (on a character, in the finder, on an opened board card) **+ Note** links a new note or an existing one; a linked entry shows **🗒 title** (also on folded board cards and on opponents of that monster); hover (PC) or tap (phone) shows the note's text with **Open note** (the Notes tab, or a player's Story tab) and Unlink. Only the notes in reach show: a player's own on their character, the GM's in a campaign they run. Links live on the note (`linkedEntryIds`), so nothing given to a player carries one. Entries only so far (not characters, board cards or other notes).
- **Notes on every card (step 8.5c, decided 2026-12-07, the user):** every card has the same **strip down its right edge** (`RailCard.svelte`):
  - first the ⚑ (book entries), then a faint **🗒+** that is always there (nothing appears on hover any more), then one **🗒** per linked note, stacked downward;
  - where the card is at least 30rem wide, each 🗒 also shows the first two words of the note's title;
  - with many notes the strip grows and the card gets taller.

  Cards with the strip:
  - moves, arcana and other entry cards; items in item lists;
  - on book pages (Playbook and Inserts tabs), the entry's header, each heading and each named box (an initiate);
  - follower cards (the same notes as the follower's box on the insert page);
  - the Sheet tab's zones (Condition, Stats, Fight, Gear) and every steading section;
  - board cards (also showing the notes on their entry, opponent or character);
- **The note pop-up (step 8.5d, decided 2026-12-07, the user):** 🗒+ → "New note" no longer sends you to the notes: the new note opens in a **pop-up right where you clicked** (like the dice pop-up), with title, date, text and links, saved as you type and the title ready to type into. A **tap on a linked 🗒** opens the same pop-up to read and change it (hovering on a PC still shows the short preview). **Open in notes** goes to the full list. ✕, Esc or a tap outside closes it; a new note left empty is thrown away.
  - player and opponent cards;
  - the Reference tab's GM moves and content card.

  A card inside a card with a strip (a move's choice) has none of its own. New link keys (`core/notes.ts`): a part of an entry (`<entry>#<block>`), `zone:<id>`, `steading:<section>`, `opponent:<id>` (and `follower:<entry>|<key>`). The note's link chips name them, e.g. "Initiates of Danu · Enfys, the Novice".
- **Sheet zones (step 8.5f, 2026-12-08):** on the Sheet tab's zones (Condition, Stats, Fight, Gear) the strip lies **in the zone's label line**, the icons side by side at its right end, so it takes no width from the stats and debilities below (worst on a phone). **Since 9.4 (97 d, 2026-12-09) every card does the same:** the strip is a row at the card's top right, in its title line (the title wraps beside it), and everything below gets the card's full width. No card has a strip down its right edge any more.
