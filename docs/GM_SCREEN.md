# GM Screen

> **Status:** Agreed in principle 2026-12-05. Details to be worked out when it's built.

## 1. Idea
A digital GM screen: the GM **pins** whatever they want at a glance for the current part of the game, and the GM screen shows all pinned things together.

Examples from the request:
- a **monster** for an upcoming fight,
- the **moves** that matter most in a fight,
- later: **parts of a scene** (descriptions, things that will happen; see `SCENARIOS.md`).

## 2. Pinning
- In GM mode, every entry and every clearly separate part of an entry (a move, a monster, a single monster move, an arcanum, a block of rules text) has a **pin** icon. This works because everything is an entry with an id (`DATA_MODEL.md`).
- Pinned things appear as **cards**: collapsed to name + key numbers, expanded to the full text.
- Unpin from the card or from the entry.

## 3. A free board (decided 2026-12-05)
- Cards sit on a **free board**: drag them anywhere, resize, collapse.
- Cards can be **connected with lines** (e.g. to sketch a dungeon layout, or which threat leads to which). The same board is the basis for the scenario graph later (`SCENARIOS.md`).
- **Making a connection** (proposed 2026-12-05), two ways:
  - **Mouse**: hovering a card shows small **dots on its edges**; drag from a dot onto another card to draw a line.
  - **Touch (or by choice)**: **⤳ Connect** in the board's top bar, then tap the first card and the second card.
- **Editing a line**: click/tap it → give it a **label** ("lurks below"), make it **dashed**, add an **arrow**, or **delete** it.
- **Pan and zoom** on a large board (scroll/pinch); a "fit all" button brings every card into view.
- **Several named boards** ("Fight at the ford", "Travel", "In town"), quick to switch. Pinning asks which board (or uses the current one).
- **As built (step 6.3, decided 2026-12-06, the user):** the campaign screen's **Boards** tab (Overview | Boards | Reference). A dropdown picks the board (grouped under their group names); **+ Board** makes one (name, optional group), ✎ renames or deletes it. The bar: **📌 Pin** (opens the finder; an opened entry there has "📌 Pin to …", with a choice of board when there are several), **✎ Text** (a card of your own: title and a few lines), **⚔ Opponent** and **♥ Player** (the fight's opponents and the campaign's characters as live cards, the same as on the Overview), **⤳ Connect**, zoom − / +, **⤢ Fit all**. The Reference tab's GM moves have 📌 too (to the board shown). Cards: a bar on top to drag, ▸/▾ to fold (a pinned entry starts folded: its name and, for a monster, HP, armor and damage), ✕ to take it off; the corner resizes; an open card scrolls past about 26rem until resized. Lines: drag from a dot on a card's edge (shown on hover) onto another card, or ⤳ Connect and tap both; tap a line for its label, dashed, arrow, delete. Pan by dragging the empty board, zoom with the wheel (around the cursor) or two fingers. *Whole entries only* (decided 2026-12-06, the user): pinning a single part of an entry comes later. On a phone a board is a list of its cards (top to bottom, then left to right) with its lines listed below.
- **Attachments (step 8.5, decided 2026-12-07, the user):** any card can carry entries (loot, monsters on a place). **📎** on the card's bar opens the finder; an opened entry there has **📎 Attach to <card>**. Attached entries are **chips along the bottom of the card** (they move with it), kept on that card on that board. **Tap a chip**: the entry opens in a **side view** beside the board (on a phone above the list) with Add to fight for a monster and ⇩ Give to player. **Drag a chip** onto another card to move it there, or onto the empty board to make it a card of its own; **×** takes it off.
- **Step 10.4 (decided 2026-12-09, the user):** a card's bar keeps its icon, title, **▾** and the note strip; **📎 Attach**, **⇩ Give to player** and **✕ Take off the board** moved behind a **⋯** at its end, so titles have room. A board **opens where it was left**: pan and zoom are remembered per board on this device (`board-view/<board id>`, forgotten when the board is deleted). The first time, it shows at full size when every card fits its column, and **fitted** to the column when they don't ("fit all" is still in the bar).
- **Step 10.6 (decided 2026-12-09):** on a PC (mouse, ≥768px) the opponent card's copy button reads **⧉ Copy** instead of the bare icon; headings across the screen are ink, not brown.
- **Note cards (step 6.7):** a GM session note pinned from the Notes tab (📌 Pin to board) is a card 🗒 with its title, date and text (read-only on the board, written on the Notes tab), folded to its first line.

## 4. Opponents panel (decided 2026-12-05)
- An area on the **right side** of the GM screen lists the **current opponents** as compact rows, not full cards, to save space.
- Each row: name, **HP** (tap to change), its **attacks/weapons with damage and tags** (decided 2026-12-05), a short **status/note** field.
- Adding the same monster several times gives separate rows ("Almtaker 1", "Almtaker 2"), each with its own HP. The monster's full card only needs to be on the board once (or can be opened from the row).
- Rows track the fight only; the monster entry itself never changes.
- "Clear fight" empties the opponents.
- **As built (step 6.4, decided 2026-12-06, the user: on the overview, not a side panel):** the campaign screen's first tab is now **Overview**, with two headings: **Players** (the character cards, import) and below them **NPCs & monsters**. Opponents are **cards like the players'**: name (with its number), HP − / +, armor, each attack as a 🎲 button with its dice and tags (a tap rolls the damage in the GM's own dice panel, with the advantage window, piercing noted; the GM's roll history is kept apart from any character's), a note field, ✕ to take it out. Tapping a monster's name unfolds its full Book II text. At 0 HP a card is dimmed and struck through and moves below the ones still standing. **Adding**: **+ Monster** (search Book II's monsters, pick one, how many), **+ Own opponent** (name, HP, armor, damage die), and **Add to fight** (with a count) on a monster opened in the finder while a campaign you run is open (its screen or one of its characters). **Clear fight** asks, then empties them. The opponents are kept with the campaign.
- ~~**Players below the opponents** (decided 2026-12-05)~~ *(replaced 2026-12-06: players first, opponents below, on the same Overview)*: under a second headline, the campaign's characters as compact rows: **HP** (− / +), armor, **marked debilities**, and any **hold**. Changing a player's HP here changes their character (imported characters are editable, `GM_MODE.md` 2). Tap a row to open the full character.
- **Followers on the player cards (2026-12-12, the user: "followers should also appear on the overview screen for the GM"):** under the character's weapons, a **Followers** list with one line per follower from the attached follower inserts (Animal Companion, Initiates of Danu, Crew): name, **HP − n/max +** (changes the character's sheet, like the character's HP), armor, and **🎲 damage**. In compact rows the followers stand under the row. Rolling a follower's damage works like an opponent's attack: its own die and piercing, advantage asked first, none of the character's extra damage.

### 4a. Monsters with options, set up and copied (decided and built 2026-12-06, the user)
- **On the card**: the monster's **instinct always shows**, and its **moves by title**; a small button unfolds their full text. A move with its own damage (the Bhoka's "Chomp off a limb, 1d10+5, 3 piercing") is a 🎲 attack button like the others.
- **Setting up one opponent**: both **when adding** (the + Monster dialog) and later with **⚙ on its card**: name, maximum HP, armor, attacks and moves to add or take away.
- **The book's pick-or-roll tables** (7 monsters: Bhoka, Servants of Daagon, Draventao, Base archon, Adept, Patchwork construct, Gouzadn) are picked or 🎲 rolled there, and **their numbers apply**: an instinct brings its moves and attacks, *Huge* +4 HP and +2 damage, *Scales of ice/rock* armor 3, *Lashing tongue/tail* a 1d8+1 attack. Needs those tables turned into data.
- **⧉ Copy** an opponent with its setup: the next number, full HP.
- **As built:** the card shows "Instinct …" in italics, the attacks (a book move with its own damage, like the Draventao's sticky fire, is an attack button, not a move), then the moves one line each; **▸ more** shows them in full plus the special qualities and picked traits (✦). ⚙ opens **Set up**: the tables as option chips (up to as many as the book allows; 🎲 rolls a table, "roll twice" included), then maximum HP, armor, the attacks (name, dice like d10+3, tags) and the moves, each to change, add or remove. Changing a pick resets those to the book's with the picks; saving keeps the damage taken. In **+ Monster**, the tables appear under the count once such a monster is picked (all added get the same picks). The tables live in `src/core/monsterOptions.ts`, pointing at the book entry's lines, so the text comes in both languages from the book data.

### 4b. Places of Book II (step 8.6, decided 2026-12-07, built 2026-12-08)
- **Every region and site** of Book II is an entry of kind `place` (29: 12 regions, 17 sites; OPEN_QUESTIONS 85), converted from the source like the monsters (`tools/converter/places.ts`), German from the source's translation (all texts matched). A region ends with **"Places in this region"** (its sites as an entry list); a chapter's **own monsters** are linked there (an entry list "Monsters"), not repeated.
- **Pick-or-roll lists** ("1d12 terrain", 147 in all, every one read whole) are drawn **like the monster tables** (`MonsterPicks`): the heading, 🎲, and the rows as chips with their roll. The picks are **kept on your copy**: on a **board card** (`BoardCard.picks`) or a **library copy** (`Entry.picks`); on a book page in the finder they last while it is open (a note says so).
- **GM-only sections** (Secrets, Hooks, Dangers, Discoveries, Mysteries; OPEN_QUESTIONS 86) are hidden blocks: outside a character they **fold where they stand**, each as its own spoiler ("Secrets · GM only"); **⇩ Give to player** leaves them out unless revealed, and a book place reaches the player as **their own copy** (`place/given-…`), since the book's place with its secrets is on every device.
- **Library**: **+ Location** makes your own place; your places are listed with your other entries; under them **Places (Book II)**, by region (Stonetop and the Roads first, each region folded), a tap opens it in the finder, with **Copy and change** and **⇩ Give to player** beside it. **Finder**: a **Places** chip; with only it on and nothing typed, every place by region.
- **Auto-link**: what a place names in bold with its page ("**tulpas** (page 324)") and is a monster or arcanum on that page, plus its own monsters, are its `links`. **Pinned to a board**, an open place card shows them under its attachments as dashed chips, **"Mentioned here: + ⚔ Guardian …"**; one tap attaches it (then it leaves the list).

## 5. What v1 needs for this
- The **monsters** from Book II must be part of the content import (`CONTENT.md`), not only player content.
