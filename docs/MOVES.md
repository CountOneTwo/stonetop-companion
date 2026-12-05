# Move Reference

> **Status:** Agreed 2026-12-05. Small details marked *(open)*.

## 1. What it covers
The reference is grouped into **categories**, so it's clear *why* a move is available right now:

| Category | Shown when |
|---|---|
| **Basic moves** | Always (any player) |
| **Special moves** | Always (any player, e.g. making camp, levelling up, …) |
| **Your playbook** | A character is open: the moves of their playbook, taken ones first |
| **Your inserts** | A character is open: one group per insert they have |
| **GM moves and GM principles** | **Only in GM mode** (decided 2026-12-05: not a core feature for players) |

- The text comes from the books (see `CONTENT.md`), in the app's language.
- On a character's Moves tab, all player moves are available; **checkboxes on top** show/hide each category (`INTERFACE.md` A2).
- Playbook moves the character hasn't taken are **shown greyed out** (decided 2026-12-05), so you can see what's coming when levelling up.

## 2. Look-up at a glance
- **Full text by default** (decided 2026-12-05): every move shows its whole text at once (trigger, effect, and the **10+ / 7–9 / 6-** results as separate lines), so everything can be read at a glance without unfolding anything. The list **scrolls**; on PC/tablet each column scrolls on its own.
- A **Full text / Compact** switch on top: Compact shows only name, trigger and stat, for a quick overview of many moves.
- A search field filters by name and text, across all categories.

## 3. Rolling from a move (agreed 2026-12-05)
- A move that is rolled has a **Roll** button. Tapping it rolls with the move's stat, using the character currently open. If the move allows several stats, the app asks which one.
- The result shows the dice **and that move's text for the band you got**, so nobody has to look it up.
- Advantage/disadvantage and debilities work as in `DICE.md` 2.

## 4. Hold and move counters (decided 2026-12-05)
Some moves give you something to spend later ("hold 3 Readiness") or have their own marks (Unstoppable ◇◇◇◇◇).
- **Hold**: rolling such a move fills in the hold by the result (e.g. Defend: 10+ → 3, or 4 with a shield; 7–9 → 1). A counter appears **on the move card** and in a **"Holding" box on the Sheet tab**, so it's visible while doing other things. **−** spends one (the move's spend options are listed next to it), **+** adds one back, **✕** drops all of it (e.g. when you go on the offense). Every change can be corrected or undone (`INTERFACE.md` C0).
- **Move marks**: a move's own boxes are a normal track on the move card and also show in the Holding box while any are marked.
- Which moves have hold, how much and what it's spent on is **data** from the content (`DATA_MODEL.md` 2, block `hold`).
- Rolling a bare stat (`DICE.md` 1) still works too.
