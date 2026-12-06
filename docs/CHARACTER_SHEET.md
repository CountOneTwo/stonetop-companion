# Character Sheet

> **Status:** Draft 2026-12-05. Not yet discussed in detail.

## 1. What a character is made of
- **One playbook** (The Blessed, Fox, Heavy, Judge, Lightbearer, Marshal, Ranger, Seeker, Would-be Hero).
- **Inserts** that can be added (e.g. Animal Companion, Crew, Followers, Invocations, …), each showing its own checkboxes and tracks.
- **Stats** (STR, DEX, INT, WIS, CON, CHA) — tapping one rolls (`DICE.md`). A score is picked from the scores still free and can be cleared (a small × in the score's corner, 2026-12-06) to pick again; the score buttons are at least 44 px high, for fingers. **No free − / + (changed 2026-12-06, the user):** in the book only Improved Stat (+1, to a max of +2, up to 3 times) and Superior Stat (+1, to a max of +3) raise a stat. Ticking one of them asks "Raise which stat by 1?" (only stats with a score below the maximum); the +1 goes onto the score and the stat is remembered with the move, so unticking takes the last +1 off again (also Undo in the level-up dialog). Pick for me never picks these two.
- **Tracks**: HP (with max), armor, XP, level; debilities (weakened, dazed, miserable). **XP needed to level up: 6 + twice the current level** (level 1 → 8, level 3 → 12; Level Up move, Book I, Homefront). XP can go over that amount; levelling up subtracts it and the rest carries over.
- **Hold and move counters** from moves (`MOVES.md` 4).
- **Choices** from character creation (background, origin, look, drive, …) as fill-ins or picks.
- **Moves** of the playbook, with a checkbox for each one taken.
- **Gear** (`GEAR.md`).

## 2. Behaviour
- Everything is clickable/editable and **saved automatically** (FEATURES N2).
- **Several characters** can be saved on one device; a simple list to switch, create, duplicate and delete.
- **Export / import** a character as a file (for the GM, for backups, for moving to another device).

## 3. Character creation
- **Guided step-by-step flow** (decided 2026-12-05): pick a playbook, then walk through its creation steps one screen at a time. **Built 2026-12-06 (step 4.2)**: the steps are the playbook's headings; Back/Next, Pick for me, saved as you go, Leave the guide (`OPEN_QUESTIONS.md` 61–62).
  - **Inserts step (added 2026-12-06, the user)**: the app's own step right before Introductions. It suggests the inserts the playbook or a taken move brings (the Ranger's Animal Companion move → Animal Companion; the Marshal's Crew move → Crew; the Lightbearer's Invoke the Sun God → Invocations; the Blessed → Initiates of Danu), each with "from the move …" and an Attach button; any other insert from a list; each attached insert is shown below in book form to fill in right there. Pick for me attaches the suggested ones. The Inventory isn't offered (every character has it). Removing an insert stays on the Inserts tab.
- *(proposed)* The steps follow the playbook's own numbered creation steps from the book, so they come from the content files, not from code (FEATURES N4).
- *(proposed)* Back/forward between steps; a half-finished character is saved and can be continued later.
- *(proposed)* After creation, the normal sheet is fully editable, so nothing chosen in the flow is locked.

## 4. Open questions
- **v1 scope** (proposed): the nine playbooks, inserts, gear, move reference and dice. The Steading playbook and other extra sheets come later.
- Rule checks: decided 2026-12-05, yes, see `RULE_CHECKS.md`.
- Languages: decided 2026-12-05, translations included, see `CONTENT.md` 4.
- Guided flow: a **"pick for me"** button on steps with a list to choose from (names, looks, …): decided 2026-12-05, yes.
