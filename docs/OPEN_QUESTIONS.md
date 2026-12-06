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

## New (2026-12-06, while answering the above)
18. **Debility names in German**: the source's German keeps *weakened*, *dazed*, *miserable* in English everywhere, also inside sentences. *Default: kept as the source has them (my translations follow that).* Translate them (geschwächt, benommen, elend) everywhere?
19. **Source German pairs that were shifted**: in the Would-be Hero's "destined" lists the source's German was off by one ("water" → "die Fae", "war" → "Krieg Wasser"). *Default: corrected by hand (`translate.ts`, `corrected`).* There may be more such slips in the machine translation that I haven't spotted; the German preview page shows all of it if you want to skim.
20. **Introduction questions: one field each.** The book has a box per question; a filled-in answer counts as the box ticked, so there is no separate box. *Default as described.*
21. **Clearing stats**: × next to a given stat empties it again. *Default as described.* Also a "clear all" button?
22. **"Only taken moves"** applies to the Moves tab only; the Playbook tab still shows every move, as the book does (that's where you take new ones). *Default as described.*
23. **The Rabble's text**: the book says "rather than by of any sort of common purpose" (a typo); I wrote "rather than by any sort of". *Default: typo fixed, noted in `threatMoves.ts`.*
