# Open questions

> Questions that came up while building on my own (2026-12-06, steps 1.2e onwards). Each has the default I went with, so the work could go on; answer them when convenient, one topic at a time. Answered ones stay listed with the answer and what was done.

## Answered (2026-12-06)
1. **Worked-example monsters** (the 11 in Book II's GM-advice sidebars): **no**, left out.
2. **Monster types beyond the spot checks**: asked back whether many will be wrong. Answer: unlikely. The type comes from the icon, not from each monster: there are 12 icon files, and each icon was checked against the printed book, so every monster with that icon gets the same, checked type. The weak spot is the one icon file the source uses for two printed icons (corrupted/Fomoraij and emanation), told apart by the "emanation" tag: 3 corrupted and 4 emanations. *Still open:* check those 7 by eye?
3. **The other GM move lists**: **done now**. Exploration (7) and homefront (10) moves like the basic GM moves; threat moves as one entry per threat type (8), typed from the book since the source lacks that chapter. Danger moves come with the Book II dangers (`CONTENT.md` 5).
4. **German coverage**: **own translation for the rest**, done: 1457 texts in `tools/converter/germanByHand.json`, German now 100%. The interface itself was already fully in both languages (97 texts each); the page reference ("Buch I, S. 142") was still English and is fixed.
5. **Capitals in German names**: fine for now (title case).
6. **"they" in German**: no. **Pronouns removed** from the playbooks (the book has none there). Followers keep theirs (printed in the book).
7. **Start values**: **stats start empty**. An empty stat offers the scores still free to give (from "Assign these scores"); a given one has − / + and × to clear. HP full and level 1 stay.
8. **Look**: no, keep until the design pass.
9. **A campaign you run looks the same until phase 6**: yes.
10. **New character without the guided flow until 4.2**: yes.
11. **Inventory on every character**: yes.
12. **Moves tab start**: good like that, plus **an option to show only taken moves**: done, "Only taken moves" on the Moves tab, remembered per character.
13. **Tab icons**: yes, until the design pass.
14. **Backup reminder timing**: fine for now.
15. **What a backup holds**: enough for now; the full campaign file must come later (step 6.6).
16. **One EN button**: fine like this.
17. **Write-in fields** ("I'm not seeing any custom text entry fields"): partly forgotten. The free fields were there (name, Storm-marked line, Instinct write-in), but the **introduction questions** ("Who is your closest kin?") were plain text, though the book prints them with a box and room to write; and Appearance ("or make something up") had no write-in. Both fixed: each question is a field (on the Playbook and Story tabs), each Appearance line has a write-in option.

## Answered (2026-12-06, second round)
18. **Debility names in German**: yes, done: geschwächt, benommen, elend.
19. **More slips in the source's German**: will be found over time; fix them in `translate.ts` (`corrected`) as they turn up.
20. *(The user used 20–23 for new points, not for my questions 20–23 below.)* **Inserts tab**: show the attached inserts **in full**; the partial card (e.g. Initiates of Danu) was not usable. Done: the Inserts tab shows each attached insert in book form (sub-tabs when there are several), with remove and + Add insert; the Playbook tab shows only the playbook now. An initiate's name and its box are drawn once (the name was printed twice).
21. **Language**: one always-visible button. Done: "EN · DE" in the top bar switches the whole app; the language radios in ⚙ and the separate EN toggle are gone (to see the English original, switch to EN).
22. **Full choices**: once the maximum is picked, hide the other options; show them again when one is unticked. Done (not on the read-only playbook preview).
23. **Text fields**: all should look like the background's write-in line. Done: the introduction answers are underlined lines too (no box), growing as you write.

## Still open (my questions from the first round, not yet answered)
- **Introduction questions: one field each.** A filled-in answer counts as the box ticked, so there is no separate box. *Default as described.*
- **Clearing stats**: × next to a given stat empties it again. *Default as described.* Also a "clear all" button?
- **"Only taken moves"** applies to the Moves tab only; the Playbook tab still shows every move, as the book does (that's where you take new ones). *Default as described.*
- **The Rabble's text**: the book says "rather than by of any sort of common purpose" (a typo); I wrote "rather than by any sort of". *Default: typo fixed, noted in `threatMoves.ts`.*
- **Monster types**: check the 7 monsters (3 corrupted, 4 emanations) told apart by a tag, by eye?

## New (2026-12-06, second round)
24. **A playbook move list with picks**: hiding applies to "pick N" choices. The playbook's move list itself isn't a "pick N" (you take moves as you level), so all moves stay visible there. *Default as described.*
25. **Playbook tab without inserts**: on a PC, Playbook and Inserts can be shown side by side as two columns. *Default as described.*
