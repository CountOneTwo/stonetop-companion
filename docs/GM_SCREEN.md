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

## 4. Opponents panel (decided 2026-12-05)
- An area on the **right side** of the GM screen lists the **current opponents** as compact rows, not full cards, to save space.
- Each row: name, **HP** (tap to change), its **attacks/weapons with damage and tags** (decided 2026-12-05), a short **status/note** field.
- Adding the same monster several times gives separate rows ("Almtaker 1", "Almtaker 2"), each with its own HP. The monster's full card only needs to be on the board once (or can be opened from the row).
- Rows track the fight only; the monster entry itself never changes.
- "Clear fight" empties the opponents.
- **As built (step 6.4, decided 2026-12-06, the user: on the overview, not a side panel):** the campaign screen's first tab is now **Overview**, with two headings: **Players** (the character cards, import) and below them **NPCs & monsters**. Opponents are **cards like the players'**: name (with its number), HP − / +, armor, each attack as a 🎲 button with its dice and tags (a tap rolls the damage in the GM's own dice panel, with the advantage window, piercing noted; the GM's roll history is kept apart from any character's), a note field, ✕ to take it out. Tapping a monster's name unfolds its full Book II text. At 0 HP a card is dimmed and struck through and moves below the ones still standing. **Adding**: **+ Monster** (search Book II's monsters, pick one, how many), **+ Own opponent** (name, HP, armor, damage die), and **Add to fight** (with a count) on a monster opened in the finder while a campaign you run is open (its screen or one of its characters). **Clear fight** asks, then empties them. The opponents are kept with the campaign.
- ~~**Players below the opponents** (decided 2026-12-05)~~ *(replaced 2026-12-06: players first, opponents below, on the same Overview)*: under a second headline, the campaign's characters as compact rows: **HP** (− / +), armor, **marked debilities**, and any **hold**. Changing a player's HP here changes their character (imported characters are editable, `GM_MODE.md` 2). Tap a row to open the full character.

## 5. What v1 needs for this
- The **monsters** from Book II must be part of the content import (`CONTENT.md`), not only player content.
