# Content audit against the books

> **Status:** started 2026-12-08 (unattended runs). Resumable: continue with the first unit that isn't *done*.

## Runs
- **Run of 05:35 (started 08:13, 2026-12-08):** see the bottom of the table for where it stopped. *(Updated at the end of the run.)*

## What is checked, and how
Every entry of a unit is compared with its page in the user's PDFs (Book I / Book II, 2nd printing):
1. name and page; 2. every piece of English text, word for word; 3. the rule data (moves vs. text, pick N and options, starting moves, requirements, times a move can be taken, rolls and result bands, hold, marks, boxes □, load ◇, uses ○, lines to write on, tags, HP, damage, armor, stats, level groups); 4. layout copied from the book (side by side vs. one per line, lead-ins, headings); 5. the German, only for rule terms (numbers, dice, stats, box glyphs).

How (tools in the run's scratchpad, not in the project):
- **Text:** the PDF pages are extracted in column order, and every English string of the unit is aligned against them (local alignment over word tokens). Listed: app words not found in place, book words skipped inside an aligned string, and book passages (3+ words) that no app string covers. Every hit is judged by eye.
- **Rule data:** a dump of the unit's blocks (pick, timesTakeable, tracks, rolls, results, requirements) is read against the page; a script compares every "roll +STAT" in the text with the roll blocks and the result bands the text names.
- **Boxes and marks** (drawn, not text): the pages are rendered with pdf.js in the built-in browser and looked at.
- **German:** a script compares numbers, dice, stats and box glyphs between `en` and `de` of every text.
- Not flagged: the app's own marked additions, layout decided in INTERFACE.md / OPEN_QUESTIONS.md, A–Z order within level groups, typesetting quirks of the PDF ("honest honest" printed twice on p. 113 is an overprint, not text).

## Checklist
| # | Unit | Content file | Book pages | Status | Entries checked | Problems | Fixed | Left for the user |
|---|---|---|---|---|---|---|---|---|
| 1 | The Blessed | book1/the-blessed.json | I 105–108 | done | 24 | 2 | 2 | 0 |
| 2 | The Fox | book1/the-fox.json | I 109–112 | done | 25 | 3 | 3 | 0 |
| 3 | The Heavy | book1/the-heavy.json | I 113–116 | done | 28 | 1 | 1 | 0 |
| 4 | The Judge | book1/the-judge.json | I 117–120 | done | 28 | 0 | 0 | 0 |
| 5 | The Lightbearer | book1/the-lightbearer.json | I 121–124 | done | 25 | 1 | 1 | 0 |
| 6 | The Marshal | book1/the-marshal.json | I 125–128 | done | 25 | 1 | 1 | 0 |
| 7 | The Ranger | book1/the-ranger.json | I 129–132 | done | 29 | 1 | 1 | 0 |
| 8 | The Seeker | book1/the-seeker.json | I 133–136 | done | 26 | 2 | 2 | 0 |
| 9 | The Would-be Hero | book1/the-would-be-hero.json | I 137–140 | done | 23 | 0 | 0 | 0 |
| 10 | Basic moves | book1/basic-moves.json | I 210–228 | done | 10 | 1 | 1 | 0 |
| 11 | Special moves | book1/special-moves.json | I 230–233 | done | 4 | 0 | 0 | 0 |
| 12 | Expedition moves | book1/expedition-moves.json | I 302–339 | done | 10 | 6 | 6 | 0 |
| 13 | Homefront moves | book1/homefront-moves.json | I 249–540 | done | 10 | 1 | 1 | 0 |
| 14 | Follower moves | book1/follower-moves.json | I 462–464 | done | 2 | 1 | 1 | 0 |
| 15 | Insert: Inventory | book1/inventory.json | I 142 | done | 54 | 0 | 0 | 0 |
| 16 | Insert: Animal Companion | book1/animal-companion.json | I 143 | done | 4 | 0 | 0 | 0 |
| 17 | Insert: Crew | book1/crew.json | I 144 | done | 3 | 0 | 0 | 0 |
| 18 | Insert: Initiates of Danu | book1/initiates-of-danu.json | I 145 | done | 3 | 1 | 0 | 1 |
| 19 | Insert: Invocations | book1/invocations.json | I 146 | done | 11 | 0 | 0 | 0 |
| 20 | Insert: Followers | book1/followers.json | I 147 | done | 1 | 0 | 0 | 0 |
| 21 | Insert: Ghost | book1/ghost.json | I 148–149 | done | 12 | 0 | 0 | 0 |
| 22 | Insert: Revenant | book1/revenant.json | I 150–151 | done | 13 | 1 | 1 | 0 |
| 23 | Insert: Thrall | book1/thrall.json | I 152–153 | done | 14 | 1 | 0 | 1 |
| 24 | Steading | steading.json | I 154–165, 65–69 | done | 17 improvements + lists | 5 | 5 | 0 |
| 25 | GM: agenda, moves, principles | book1/gm.json | I 168–507 | done | 52 | 0 | 0 | 0 |
| 26 | Monster making | monsterMaking.json | II 46, 98–101, 137–142, 298–304, 416–417, 432 | done | 8 types, 30 tables | 0 | 0 | 0 |
| 27 | Major arcana | book2/major-arcana.json | II 540–575 | done | 69 | 3 | 3 | 0 |
| 28 | Minor arcana | book2/minor-arcana.json | II 508–539 | done | 64 | 5 | 5 | 0 |
| 29 | Monsters, part 1 | book2/monsters.json | II 25–125 | open | | | | |
| 30 | Monsters, part 2 | book2/monsters.json | II 126–250 | open | | | | |
| 31 | Monsters, part 3 | book2/monsters.json | II 251–375 | open | | | | |
| 32 | Monsters, part 4 | book2/monsters.json | II 376–495 | open | | | | |
| 33 | Places | book2/places.json | II 12–480 | open | | | | |

Entries checked = the playbook entry plus its moves. The moves' insert hints (insertHints.json) are checked with the inserts.

## Findings
1. **Special possessions: uses and hours drawn as load** (the Blessed p. 107, Fox p. 111, Heavy p. 115, Lightbearer p. 123, Marshal p. 127, Ranger p. 131, Seeker p. 135). The app: "skins of fine whisky (◇◇ uses", "Hidden stash (◇◇◇ uses)", "a lantern (◇◇◇◇◇ hours", Collected offerings, Books & scrolls, Holy relics, Hideouts, Lay of the land, the Glassworks lanterns (17 texts, both languages). The book: circles (○○ uses, ○○○○○ hours); ◇ is load. **Fixed** in the converter (`usesCircles` in convert.ts, the same rule the Inventory already had), test added. *Not changed:* these uses still can't be ticked off in the app (no Uses track on a playbook possession) → OPEN_QUESTIONS 92 (c).
2. **The Seeker, Collection** (p. 136). The app: "mark 1 or on the front of its insert.◇". The book: "mark 1 □ or ○ on the front of its insert." **Fixed** (corrections.ts `textFixes`, both languages), test added.
3. **The Blessed, Wards & Bindings** (p. 107): the book prints "on 10+" (without "a"), so the app had **no 10+ result** (a roll of 10+ showed nothing). **Fixed** in the band reader (moveBody.ts), test added.
4. **The Fox, Burgle** (p. 110): "Then, on a 10+, also pick 2; on a 7-9, also pick 1:", the list and "On a 6-, …" were not read: the app had **no 6- result** and no "also pick". **Fixed** in the result reader (a paragraph starting "Then," goes on with the results), test added. As everywhere in the app, the list after "pick 1:" goes with the last band named (7–9); the 10+ reads "Also pick 2".
5. **The Fox, All in the Wrist** (p. 110): the book prints two ammo circles after the name, "○ *a few left* ○ *out*". The app: one circle, and the move's text began with "*a few left* ◇ *out*". **Fixed** (corrections.ts `textFixes` + `moveTracks`): the text starts "Any knife…", the row has 2 circles labelled "a few left, out" (German "ein paar übrig, leer"), test added.
6. Checked and fine (no change): all text word for word in the nine playbooks; stats, damage dice and max HP; the six score values (the Would-be Hero +1, +0, +0, +0, +0, -1); every pick number (special possessions count the printed, pre-ticked item, as decided before); every "(Requires …)" against its rule; every move's boxes and circles on the rendered pages; every roll's stat and bands; German numbers, dice and stats.
7. **Have What You Need** (p. 326). The app: "mark an additional small item/slot ( )". The book: "(□)". **Fixed** (new `entryTextFixes` in corrections.ts, for any entry; both languages), test added.
8. **German move names in the sentence's verb form** (not a rule term, but shown in the finder and on the sheet): *Erkenntnis suchst, etwas Anforderst, das Nötige dabeihast, Gesellschaft zu leisten, ein Lager aufschlagen, Nahrung suchst, schmiedet einen Plan*. **Fixed** to *Erkenntnis suchen, Anfordern, Das Nötige dabeihaben, Gesellschaft leisten, Ein Lager aufschlagen, Nahrung suchen, Einen Plan schmieden* (translate.ts `corrected`), test added. Left as it is: German names keep the converter's title case ("Gefahr Trotzen", "Dinge Wissen", "Schwer zu Töten") → OPEN_QUESTIONS 93 (b).
9. **A line broken after a slash left a space** (Strengthen Your Bond p. 464 "instinct/ tags/traits", and 28 more texts across GM moves, the Judge, Followers, minor arcana, monsters and places, both languages, e.g. "consequences/ requirements", "food/drink/ sleep"). The book prints no space. **Fixed** as a general rule after the German (convert.ts); "w/ advantage" in monster damage stays, as printed. Test added.
10. Checked and fine: Order Followers and Strengthen Your Bond both end with "When a follower is without orders…" (printed under both, pp. 462, 464); every roll's stat (the steading moves roll +Fortunes, +Defenses, +Population, +Prosperity), every result band, Defend's hold (3/1, +1 with a shield), Seek Insight's 3/1 questions, Death's Door +nothing; German numbers.
11. **The Revenant, Strange Appetites** (p. 151): the move's rule, "When you *consume your special fare*, heal damage equal to half your max HP or clear a debility", **was missing**: the app showed only "Pick 1:" and the six fares. The converter dropped text that follows a move's own list of boxes. **Fixed** in the playbook/insert converter (such text stays with the move), test added. The same rule moved the **Seeker's Well Versed** line "When you *Know Things about one of your topics*, you can ask the GM a follow-up question…" (p. 135) from the playbook's Moves section into the move, where the book prints it.
12. **Initiates of Danu, two option lines** (p. 145): the book prints a box in front of "□ comes and goes □ in the Wood □ a hut near town" (Afon) and "□ a big family □ has taken you in □ lives alone" (Gwendyl), i.e. three options per line; the app joins "comes and goes in the Wood" and "a big family has taken you in" into one option each, a call made on 2026-12-06 ("checked against the book"). **Left for the user** (it reverses an earlier decision) → OPEN_QUESTIONS 94 (a).
13. **The Thrall, rolls with +Favor** (pp. 152–153): Dark Succor ("roll +Favor"), Red Wrath and Torment's Blessing ("spend 1-3 Favor and roll +Favor spent") are rolls the app has no dice button for (Favor isn't a stat); the text and bands are complete. **Left for the user** → OPEN_QUESTIONS 94 (b).
14. Checked and fine: the Inventory (every item's load, tags, ○ uses and hours, the 9 Undefined ◇, the 6 small-item □ that follow 4+Prosperity, 8 + 8 lines to write on, the Prosperity steps); Animal Companion (each type's HP, armor, damage, "Pick N more" plus the printed tick, every trait, Instinct, Cost, Loyalty ○○○, Beast of Legend's list, Loyal to the End's roll +0 with advantage); Crew (tags, *group* ticked, Instinct, Cost, Loyalty, inventory, 36 supply circles, 6 individuals); the five Initiates (HP, armor, damage, instinct moves, cost, Loyalty, every line; Olwin's printed "contary" is shown as "contrary" by an earlier decision); Invocations; Followers; Ghost (moves given, Terrible Purpose, Poltergeist ○○○○, the Final Consequence); Revenant (Undying's roll and bands); Thrall (Favor ○○○, Urges' roll, Marks); the insert hints (Veteran Crew, Heroes to the Last, Magnificent Specimen, Beast of Legend) against pp. 126–131, 143. Not changed: Poltergeist's two rolls (+DEX, +INT) sit inside its spend list and stay text; the German Rope reads "~8 m" for "~25 ft".
15. **Steading improvements, wording** (pp. 156–159; steading.json is written by tools/content/steading.mjs, typed from the PDF on 2026-12-07, not by the converter). Changed to the printed words, both languages: Aurochs Hunting's list "the steading marks diminished" lacked "(disadvantage to Deploy, Muster, or Pull Together)" and "pick 1 from the list" lacked "below"; Expanded Trades "one of these improvements" → "one of the following improvements"; Herd of Horses "; note its size" → ". Make a note of its size."; Well-Trained Militia "Requires:" → "Requires one of the following:" and "For each tactic below, Pull Together" → "… you must then Pull Together". Test added. *Kept as built:* the stats' and Surplus' meanings and the size effects are the app's summaries of pp. 65–69 (marked as such in steading.mjs); every effect leaves out the printed lead-in "When you meet the requirements," (the card shows it as a heading); Weapons of War's "Or all of these: …" is one line of its first requirement group, as the data model has no nested groups; the German writes dice as "1W4" here (elsewhere "1d4").
16. Checked and fine: start values (Fortunes +1, Surplus 1, Population, Prosperity, Defenses +0; range -1 to +3), the four sizes, the three debilities, resources, fortifications, places, assets, the 17 improvements' requirement groups (how many are needed, "in order") against pp. 154–159.
17. **GM** (52 entries: agenda, basic GM moves, principles, exploration and homefront GM moves, threat types; pp. 168–199, 284–287, 317–321, 502–507): every text word for word; German numbers fine. Not flagged: the book's typo "rather than by of any sort of common purpose" (Rabble, p. 286), which the app reads without "of".
18. **Monster making** (`monsterMaking.json`, hand-typed from Book II): all 30 tables word for word against their pages, and each covers its die exactly (no gap, no overlap). The types' hints are the app's own summaries, not book text. Not flagged: the book's typo "the shaping of the word" (primordial themes, Book II p. 298), which the app reads as "world".
19. **Ring of Daagon, dismissing the deep ones** (Book II p. 561): "on a 6-, spend their Loyalty or mark a consequence and they'll eventually go (as on a 7-9); otherwise, …" — the "(as on a 7-9)" was read as a second 7–9 band: the 6- result stopped at "(as" and the 7–9 result got "); otherwise, this batch breaks free…" glued on. **Fixed** in the band reader (moveBody.ts: "(as on a …)" is no band), test added.
20. **A miss printed after the move's list was lost** (Staff of the Lidless Orb p. 574: list, "Whatever you choose, …", then "On a 6-, the orb shows you a terrible vision…"; Sublime Words, minor arcana: trigger broken over three lines, then the list, then "On a 6-, it stokes greed…"; Noruba's Ice Sphere p. 546: "On a 6-, your connection to your body weakens…"). The app had no 6- result for these rolls. **Fixed**: the result reader lets one plain sentence stand between the list and the miss, the arcana converter keeps a rule's broken lines and its closing sentences together, and Noruba's case (its roll line also holds the Acumen circles) gets its miss in arcanumBoxes.ts (`missFrom`). Text and order of all texts unchanged (checked by script); tests added.
21. **Results ending in "but"/"and"** ("… max HP); **but**" on Laoj Daveth's Galvanic Infusion, "… (see below); **but**" / "First pick 1; **and**" on Searing Touch, and, found with them, the Seeker's Improvise "…as if you'd unlocked it; and" and a Great Wood monster's "…found there; but"): the word that leads into the next band ("but on a 7-9") stayed at the end of the previous result. **Fixed** after the German (convert.ts, both languages), test added.
22. **Thunderous Bellow** (p. 510): the last option read "Stagger a few steps away from you 6" (the card number glued on); **Opening the Way** (p. 517): "acquire a pouch of powdered cinnabar ◇ (1d4+8 uses…" — the book prints the ◇ before "pouch". **Fixed** (`entryTextFixes`, both languages), tests added.
23. Checked and fine: every arcanum's and move's text word for word (tag order and the drawn ◇/○ aside); German numbers (the descriptions' sizes are converted to metric in German on purpose: "30 inches" → "75 cm"). Box counts on the consequence pages were checked on 2026-12-07 (OPEN_QUESTIONS 81) and not redone. *Kept as text, no dice button:* rolls printed inside a list or an unlock step (Spirits of the Herd and Shadow Magic "After choosing an effect, roll +CON…", Ice Weaving, Dancing Wind Spirit, Make Pliant the Stone's unlock "rolling +CON") — the text and bands are complete.
