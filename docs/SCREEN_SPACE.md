# Screen space and visual clarity: suggestions

> **Status:** Proposal, 2026-12-09 (unattended run, nothing built). The user asked "how to use the screen real estate better and also be more visually understandable in the app", without losing readability or any feature already built. Every suggestion below says which earlier decision it would change, if any. The user picks; nothing here is decided.

## How this was checked

- **Where:** the live site (https://countonetwo.github.io/stonetop-companion/, version 1.0.0-rc at 910b93e) in the built-in browser. Starting the local dev server was declined (unattended run), so the deployed build was used, as in earlier night runs.
- **Test data:** a temporary backup loaded through **Import file**. It held a GM campaign (4 characters, 2 opponents, 2 boards with 6 cards and a line, a steading, a GM note) and a play campaign (a level-4 Marshal with 8 moves taken, the Crew and Inventory inserts, 10 carried items, an arcanum and a note), plus one guided creation started by hand. Afterwards exactly those records were deleted by id (2 campaigns, 6 characters, 3 notes, 1 library entry; the change log had none), and so were the 5 `stonetop-companion/…` localStorage keys the run created. The site's storage was empty before and is empty again.
- **Sizes:** phone 375×812, laptop 1280×800, wide 1920×1080; character with 3 and 4 columns, campaign with one column and with three (split view). Both themes were looked at; contrast was measured in light mode.
- **Not covered this time:** tablet (768–1024) wasn't measured. The Inserts, Story and Notes tabs, the campaign's Notes and Reference tabs and the phone board list were seen only as page lengths. Level Up (the test character didn't have enough XP) and the entry editor weren't opened. These are a short follow-up.
- **Screenshots** (scratchpad only, not committed): `C:\Users\xyzal\AppData\Local\Temp\claude\s\247424775530\scratchpad\shots\`. The table names them by number (`01-…` to `23-…`). Most were taken in dark mode, because the pane follows the app theme; `21-phone-sheet-light.jpg` is in light mode.

### The numbers in one place

| Screen (size) | Measured |
|---|---|
| Start screen (phone) | Each character card is **134px** tall. The three 44px icon buttons stacked on its right (⇩ export, ⧉ copy, 🗑 delete) set the height; the text needs about 85px. 4 characters fill the first screen (01). |
| Character, any tab (phone) | Fixed bars: top bar **61px** and bottom tab bar **56px**, so 117px of 812 (14%). The name is shown twice: cut short in the top bar ("Aldric Pl…") and again as a heading under it (02). |
| Sheet (phone) | Page 2,428px. HP at y=441 (visible without scrolling, good). XP at 627. The Fight zone starts at 699, and the damage button (732) is just under the bottom bar (02, 04). |
| Moves (phone) | Page **20,276px** with full move text; **6,287px** with Names only (50px per move). About **350px** of filters, search and a warning come before the first move (11 category boxes on 5 lines, then Names only, search, the warning). The first 🎲 button is at y=1,524 with full text, at 569 with Names only (05, 06). |
| Gear (phone) | Page **8,224px**. The Inventory insert prints the book's whole item list with each item's ◇ and ○ rows, about 110px per item, from y≈1,640 to ≈6,600. The ten items actually carried are mixed into that list (07, 08). |
| Playbook (phone) | Page 12,725px. Appearance's short options stand **one per line** (4 groups ≈ 800px). The "pick 1 · 0/1" column takes ~60px of the 343px width (09). |
| Other tabs (phone) | Inserts 4,263px, Story 6,433px, Steading 7,177px, Notes 812px. The bottom bar's content is 563px wide in 375px, so Steading starts off-screen. |
| Rolling (phone) | Every roll is two taps: the advantage window (384px tall), then the result. The result card sits where that window was, which on the Sheet is **on top of the HP row** (10, 11). |
| Character, 3 columns (1280×800) | Columns of 422px, separated by a line, no gap. The Sheet column ends at y=1,912; Moves (Names only) at 5,736 and Gear at 5,953. From about 1,900px of scrolling on, **the left third is empty and HP is out of sight for ~4,000px** (12). Under 480px the HP, Armor and Level tiles become full-width rows. |
| Character, 3 columns (1920×1080) | Columns of 635px. Book text lines run to about 92 characters (comfortable is 60–75). The load card shows twice: in the Sheet's Gear zone and at the top of the Gear column (13). 4 columns: Playbook 762px plus 3 × 381px, which works (14). |
| Campaign, Overview only (1920×1080) | Content is at most 1,248px wide and centred, so **336px are empty on each side (35% of the width)**. The 4 player cards and 2 opponents fill the top half; the bottom half is empty (15). |
| Campaign, split (1920 / 1280) | Overview / Boards / Steading are 472 / 944 / 472px at 1920 and 312 / 624 / 312px at 1280. At 1280 the board shows about 1½ cards (280px each). The steading's stat tiles stack one per line (5 × ~64px). Board card title bars carry up to 5 icons, and titles are cut short ("Der Riegelpa…") (16, 17). |
| Campaign (phone) | The 5 tabs wrap onto two lines, the second shared with ⇩ Export. Player cards are ~265px each. "NPCs & monsters" starts at y=1,382 and the second opponent at 1,985, so the fight is two screens down (18). |
| Library (phone) | Six "+ …" buttons (~180px) before the list. Each entry has five **underlined text links** (Edit, Copy, Export, Give to player, Delete), where the start screen uses icon buttons for the same kind of actions (19). |
| Settings, Seasons Change, creation (phone) | Settings: 715px, scrolls by 59px, fine (20). Seasons Change fits at 567px (22). Creation: the step chips scroll and Back / Pick for me / Next are fixed at the bottom, good; the "pick 1" column narrows the long background texts (23). |
| Contrast (light) | Normal text passes 4.5:1. Below it: "/ 20" after HP at **3.9:1** (16px), the EN·DE switch at **4.2:1** (13px). The big − signs (3.4:1) pass the 3:1 rule for large text. |
| Stat tiles (phone) | The small × in a stat's corner overlaps its label: "STR" reads "ST×" (03). |

---

## Suggestions by screen

Effort: **S** = an hour or two, **M** = about a day, **L** = several days. "Helps" names the sizes.

### 1. Character, Moves tab

**1a. Fold the filters into one line.** *Seen:* about 350px of category boxes, Names only, search and warning on every visit; the first move is half a phone screen down (05).
- *Suggestion:* one row: the search box, then a **"Show 6 of 11 ▾"** chip that opens the category boxes (same Tick boxes, same drag order), then **Names only** as a chip. The level warning becomes a one-line chip ("⚠ 8 moves, level 4 allows 7") that unfolds its text.
- *Gain:* ~250px on a phone, ~120px in a PC column.
- *Cost:* the categories are one tap further away. Changes nothing decided (8.5e keeps the order and the boxes). **S–M.** *Helps:* phone, PC columns.

**1b. Names only as the phone's default for basic and special moves.** *Seen:* 20,276px vs 6,287px.
- *Suggestion:* keep the per-character choice, but start new characters with the basic, special and expedition categories in Names only. The character's own playbook and insert moves stay full.
- *Gain:* the page is roughly a third as long; the moves a player rereads least are the ones folded.
- *Cost:* a mixed mode (per category) is a small extension of 8.5e. **S.** *Helps:* phone.

**1c. "Taken only" for playbook moves during play.** Untaken moves are greyed but stay visible (decided 2026-12-06), which makes sense when choosing at level up. A **Taken only** chip, remembered per character, hides them during play. **S.** *Helps:* all sizes.

### 2. Character, Gear tab

**2a. What you carry first, the book's list folded.** *Seen:* the Inventory insert's whole book list (~5,000px on a phone). The carried items are mixed into it, so "what do I have" means scrolling the book (07, 08).
- *Suggestion:* the insert shows **what is marked** (◇ ticked, ○ in use) as the list. Under it, **"From the book's list (37) ▸"** unfolds the rest, unchanged, to mark more. "Unbestimmt" (the undecided ◇) stays on top.
- *Gain:* about 4,000px shorter on a phone, and the answer to "what do I have" is at the top.
- *Cost:* the insert no longer looks exactly like the paper insert until unfolded. That bends "Inserts in book form" (INTERFACE A2, changed 2026-12-06) for the Gear tab only; the Inserts tab can stay in full book form. **M.** *Helps:* every size.

**2b. Uses in the name line.** *Seen:* each item spends a second row on its ○ circles (~110px per item).
- *Suggestion:* put the circles at the end of the name line where they fit (a PC column, a phone item with up to 4 uses), wrapping as now otherwise.
- *Gain:* ~40px per item. **S.** *Helps:* PC; phones for short items.

**2c. Don't repeat the load card.** With the Sheet and Gear columns both on, "Load: 0 ◇ …" shows twice (13). Show the full card in the Gear column, and only the one line "Load 0 · light" in the Sheet's Gear zone while the Gear column is open. **S.** *Helps:* PC.

### 3. Character, Sheet and frame (phone)

**3a. One name, not two.** *Seen:* "Aldric Pl…" in the top bar and "Aldric Player Test · Der Marschall" as a heading just below (02).
- *Suggestion:* the top bar shows the name and playbook in two small lines (it has the room once truncated less). The heading under it goes on the Sheet tab, or stays only on the Playbook tab where the book shows the name.
- *Gain:* ~45px on every tab. **S.** *Helps:* phone.

**3b. HP and the damage die on the first screen.** *Seen:* HP at 441 and the damage button just under the bottom bar.
- *Suggestion:* on a phone, put **Fight before Stats** (HP, damage, then stats), or make the three Condition rows a single row of three tiles again: they fit at 343px if the − and + zones keep 44px. Then "take damage" and "roll damage" are both visible on load.
- *Cost:* changes the zone order of C0c (2026-12-06: Stats, Condition, Fight, Gear), on the phone only; or bends A3's "full-width rows where narrow". **S.** *Helps:* phone.

**3c. The roll result shouldn't cover HP.** *Seen:* after a stat roll, the result card lies over the HP row (11), and that's the next thing tapped after a miss.
- *Suggestion:* on a phone, put the result card in the lower third, above the bottom bar, as the old "panel sliding up" (A3) did, with the same content.
- *Cost:* revisits A3's 2026-12-06 change ("where the advantage window was") on the phone only. **S.** *Helps:* phone.

**3d. The stat tile's ×.** The compact × sits on the label ("ST×", 03). Move it outside the label line (top-right corner above the name), or show it only once the stat was changed by hand. **S.** *Helps:* every size (clarity).

**3e. Range table on a phone.** *Seen:* five columns in 343px, the words stacked one per line, unfolded by default (04).
- *Suggestion:* fold it by default on a phone ("▸ Ranges: hand · close · reach · near · far"), and unfolded show it as five short rows (name, distance, example) instead of columns.
- *Gain:* ~250px. **S.** *Helps:* phone.

**3f. The bottom bar shows where it continues.** Its content is 563px in 375px; Steading and Story are off-screen with no hint. Add a soft fade at the edge that scrolls (the same as the step chips in creation), or shorten the labels to icon + one word. **S.** *Helps:* phone.

### 4. Character, columns on a PC

**4a. A shorter column stays in view.** *Seen:* at 1280×800, the Sheet column ends after 1,912px, the others after ~5,900px. For ~4,000px of scrolling, HP and the stats are gone and the left third is blank (12).
- *Suggestion:* a column shorter than the longest one **sticks** (`position: sticky`, bottom-aligned when taller than the window). It scrolls with the page until its end is reached, then stays. There's still one page scroll and no cut-off column.
- *Cost:* refines the 2026-12-06 decision "the columns scroll together as one page": they still do, but a short column no longer leaves blank space. **S–M** (test with the note pop-ups and dialogs). *Helps:* laptop, wide.

**4b. A comfortable line length on wide screens.** *Seen:* book text up to ~92 characters per line at 1920 with 3 columns.
- *Suggestion:* cap text blocks inside a column at ~72ch (tiles and lists keep the full width), or let wide screens default to 4 columns (Playbook + 3). **S.** *Helps:* wide.

**4c. Gaps between columns.** The columns touch, separated only by a line (gap 0). A 12–16px gap with the page colour between them makes the columns read as separate pages. **S.** *Helps:* PC.

### 5. Campaign screen (GM)

**5a. One column on a wide screen uses the width.** *Seen:* Overview alone at 1920: 336px empty on each side, the bottom half empty (15).
- *Suggestion:* with a single column, let it take the full width and put **Players** and **NPCs & monsters** side by side (two halves) instead of one under the other. Or switch on a second column automatically the first time a wide screen opens the campaign.
- *Gain:* the whole fight on one screen. **S–M.** *Helps:* wide.

**5b. Compact player rows.** *Seen:* phone: 265px per player card, the fight two screens down (18). At 1920 split: the 4 players fill 850px of the Overview column (16).
- *Suggestion:* a **Compact** chip on Players. Each player becomes one row: name, HP − 14/20 +, armor, debility dots, ▸. The row unfolds to today's card. This is what GM_MODE.md 2 and B2 first proposed ("compact rows").
- *Gain:* 4 players in ~260px; the opponents are visible on the first phone screen. **M.** *Helps:* phone, split view.

**5c. Board cards: fewer icons in the title.** *Seen:* 📌 ▾ 📎 ⇩ ✕ plus the title, titles cut short (16).
- *Suggestion:* keep ▾ and the title; put 📎, ⇩ and ✕ behind a **⋯** on the card bar (the note strip stays). Hovering shows them on a PC.
- *Cost:* one more tap for attach/give. **S.** *Helps:* all sizes, mainly 1280.

**5d. Fit the board to its column.** At 1280 the board column (624px) shows ~1½ cards. Open a board with **Fit all** applied when it doesn't fit, and remember the zoom per board. **S.** *Helps:* laptop.

**5e. Phone tabs on one line.** The 5 tabs wrap and share the second line with ⇩ Export (18). Use the scrolling tab row the character uses (8.5d), with Export in the ⋯ of the top bar. **S.** *Helps:* phone.

### 6. Start screen and library

**6a. Card actions in a ⋯ menu.** *Seen:* 134px character cards because of three stacked icon buttons (01).
- *Suggestion:* one **⋯** button (export, copy, delete) on the right of each card. The card shrinks to ~85px, and one tap on the card still opens it.
- *Cost:* delete and export are one tap further. **S.** *Helps:* phone, and every list with many characters.

**6b. One action style in the library.** *Seen:* five underlined text links per entry (19); elsewhere these actions are icon buttons or chips.
- *Suggestion:* the same look as everywhere: **Edit** as a button, the rest in ⋯ (or the icons ⇩ ⧉ 🗑 with labels on a PC). The six "+ …" buttons become **+ New ▾** (item, minor/major arcanum, move, monster, location).
- *Gain:* consistency, and ~130px on a phone. **S.** *Helps:* all sizes.

### 7. Choices and fields (Playbook, Inserts, creation)

**7a. Short options side by side on a phone too.** *Seen:* Appearance one option per line on a phone (09); on a PC they already stand side by side, as the book prints them (decided 2026-12-06).
- *Suggestion:* let short options wrap two or three to a line on a phone too, keeping a 44px tap height.
- *Gain:* about half the height of Appearance, instincts and the like. **S.** *Helps:* phone.

**7b. The count above, not beside.** The "pick 1 · 0/1" column takes ~60px of a phone's 343px (09, 23). On a phone, put it on the question's line ("Pick 1 · 0/1"). Long texts get ~20% more width. This keeps the PC layout of 2026-12-06. **S.** *Helps:* phone.

### 8. Visual clarity across screens

- **8a. Clickable vs. not.** Roll buttons are brown, and that rule is kept everywhere. But book headings in brown serif ("Aus dem Hintergrund", board card titles) look like the brown buttons in dark mode. Keep brown fills for things to tap, and give headings the ink colour with a brown rule under them. **S.**
- **8b. States.** Ticked, chosen and disabled are clear on boxes. Greyed untaken moves and "disabled" controls use the same grey. Give untaken moves a dashed left edge, or the word "not taken" in Names only, so "not yours" doesn't read as "can't tap". **S.**
- **8c. Icons without words.** The top bar (📜 roll history, 🔍), the cards (⧉, ⇩, 📎) and the note strip (🗒+) are icons only on a phone. That's fine for frequent ones. For ⧉ ⇩ 📎, show a short label on a PC, and make sure each has a title/aria-label (they do today). **S.**
- **8d. Contrast.** Raise "/ 20" after HP (3.9:1) and the EN·DE switch (4.2:1, 13px) to 4.5:1. Dark mode wasn't measured this run; worth one check of the muted text there. **S.**
- **8e. Derived numbers.** These already explain themselves (steading ⓘ, the XP line). Two gaps were seen: the Sheet's "Load 0" doesn't say what it counts, and the Crew's worked-out numbers only show on the insert. A small ⓘ with the breakdown, as the steading has, would close both. **S.**

---

## Ranked top 8

| # | Suggestion | Why first | Effort | Changes a decision? |
|---|---|---|---|---|
| 1 | **2a** Gear: carried items first, the book list folded | Saves ~4,000px on the phone; answers "what do I have" at once | M | Bends "inserts in book form" on the Gear tab only |
| 2 | **4a** A short PC column stays in view (sticky) | HP and stats stay visible while scrolling Moves/Gear | S–M | Refines "columns scroll together" (2026-12-06) |
| 3 | **1a + 1b** Moves: filters in one line, Names only for basic moves | 350px of filters → ~100px; page ~⅓ as long | S–M | No |
| 4 | **5b** Compact player rows on the GM overview | The fight is on the first phone screen; split view fits 4 players | M | No (it was the first proposal in GM_MODE) |
| 5 | **3b + 3c** Phone: HP and damage on the first screen, result card off HP | Taking and dealing damage without scrolling or closing | S | Phone-only zone order (C0c) and result position (A3) |
| 6 | **6a + 6b** ⋯ menus for card and library actions, one action style | 134 → 85px cards; one look everywhere | S | No |
| 7 | **5a** A single wide campaign column uses the width | 35% of a wide screen is empty today | S–M | No |
| 8 | **7a + 7b** Phone choices: short options side by side, the count above | Shorter Playbook/creation pages, more width for long texts | S | Phone only; the PC layout stays |

Small fixes to do along the way: **3d** (the × on the stat label), **2c** (load card twice), **5c** (board card icons), **8d** (two contrast values).

## Questions for the user

1. **Gear tab (2a):** may the Inventory insert show only what's marked, with the book's full list folded below? Or should the Gear tab keep the paper look and only the Inserts tab get a short view?
2. **Columns on a PC (4a):** may a shorter column stick while the others scroll, so HP stays in view? It's still one page scroll.
3. **Phone Sheet (3b):** which order on a phone: Condition (HP) → Fight → Stats, or keep Stats first and fit HP, Armor and Level into one row of three?
4. **Roll result on a phone (3c):** back at the bottom (above the tab bar), or keep it where the advantage window was?
5. **GM overview (5b):** compact player rows as a switch, or as the phone's default?
6. **Names only (1b):** fold basic, special and expedition moves by default on a phone, or leave the default as it is?
7. Should the next run cover what this one didn't (tablet sizes, the Inserts/Story/Notes tabs, campaign Notes and Reference, the board on a phone, Level Up, the entry editor)?

## Decided (2026-12-09, the user)

Reviewed with Claude on 2026-12-09. Built as **Phase 10** (`BUILD_PLAN.md`).

| Suggestion | Decision |
|---|---|
| 2a Gear: carried first | **Yes, everywhere:** the Inventory insert shows what's marked, with the book's full list folded below ("From the book's list (37) ▸"), on the Gear tab **and** the Inserts tab. Changes INTERFACE A2/A2b "in book form" for the Inventory's item list. |
| 2b Uses in the name line, 2c load card once | Not chosen. |
| 4a Short PC column sticks | **No:** the columns keep scrolling together (2026-12-06 stays). |
| 4b Line length on wide screens | Not chosen. |
| 4c Gap between PC columns | **Yes** (12–16px in the page colour). |
| 3a One name, not two | **Yes.** |
| 3b Phone Sheet order / HP row | **No**, leave as is. |
| 3c Roll result on a phone | **No**, stays where the advantage window was. |
| 3d Stat × off the label | **Yes.** |
| 3e Range table folded on a phone, 3f bottom-bar fade | **Yes.** |
| 1a Moves filters in one line | **Yes.** |
| 1b Basic/special/expedition moves in Names only by default | **Yes** (for new characters; per category, the per-character choice stays). |
| 1c "Taken only" chip | **Yes.** |
| 5a Wide single campaign column | **Yes.** |
| 5b Compact player rows | **Yes, as a switch:** a Compact chip; phones start compact, PC starts with full cards; remembered per device. |
| 5c Board card icons in ⋯, 5d Fit all | **Yes.** |
| 5e Campaign phone tabs on one line | **Yes.** |
| 6a/6b ⋯ menus, one action style | **Yes**, start screen and library. |
| 7a/7b Phone choices side by side, count above | Not chosen. |
| 8a Headings in ink | **Yes.** |
| 8b Untaken ≠ disabled, 8c labels on PC | **Yes.** |
| 8d Contrast, 8e ⓘ for Load and Crew | **Yes** (including a dark-mode contrast check). |
| Question 7: screens not covered | **Look at them while building** (tablet, Inserts/Story/Notes tabs, campaign Notes and Reference, the board on a phone, Level Up, the entry editor); findings go in the phase's review sheet. |
