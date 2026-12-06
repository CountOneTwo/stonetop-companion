# Open questions

> Questions that came up while building on my own (2026-12-06, steps 1.2e onwards). Each has the default I went with, so the work could go on; answer them when convenient, one topic at a time. Answered ones stay listed with the answer and what was done.

## Answered (2026-12-06)
1. **Worked-example monsters** (the 11 in Book II's GM-advice sidebars): **no**, left out.
2. **Monster types beyond the spot checks**: asked back whether many will be wrong. Answer: unlikely. The type comes from the icon, not from each monster: there are 12 icon files, and each icon was checked against the printed book, so every monster with that icon gets the same, checked type. The weak spot is the one icon file the source uses for two printed icons (corrupted/Fomoraij and emanation), told apart by the "emanation" tag: 3 corrupted and 4 emanations. Checked by eye in the third round (29): all 7 right.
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

## Answered (2026-12-06, third round)
26. **Text fields**: correction to 23: the user wanted the **framed box** the introduction answers had first, not the underlined line. Done: every text field (one line, several lines, the blanks in an option) is a framed box; a longer answer is three lines high and can be made taller.
27. **Clearing stats**: no "clear all" button needed; × per stat stays.
28. **Playbook tab moves**: untaken moves stay visible but **greyed out** (as on the Moves tab). Done (not on the read-only playbook preview, where nothing is taken).
29. **Monster types**: checked together. I looked at the printed icon of each of the 7 in Book II: Typical Fomoraij (p. 142), Bhoka (p. 490) and Kyakaara (p. 493) have the tree icon (corrupted/Fomoraij); Skittering horror (p. 348), Hand of Daagon and Voice of the Eternal Maw (p. 437) and Servants of Daagon (p. 56) have the waves (emanation). All 7 match the app. The Servants' text says "either corrupted or emanation, see below"; the app follows the icon (emanation).
30. **Missing lead-ins for choices** (the Blessed's Earth Mother, the Initiates' "rites of…"): the text was in the data, but a choice's own label was never drawn in book form. Now it is, above the options, wherever it adds something the heading doesn't say: 34 places (the Earth Mother and offerings, the sacred pouch, "rites of…" for 4 initiates, the Fox's tall tales, the Heavy's, Judge's, Lightbearer's, Marshal's, Ranger's and Would-be Hero's questions, the Beast of Legend pick). Left out: labels that repeat the heading ("Background"), a bare count ("Pick 1 on each line", the count is shown over the options) or the option it sits under ("Weapons of war"). Also fixed on the way: the German of two offerings was glued together ("reines Regenwasser Nägel/Werkzeug"), and long options now wrap beside their box instead of under it.

## Answered (2026-12-06, fourth round)
31. **Servants of Daagon**: in **both** categories, corrupted and emanation (their text says "either"). Done: a monster tagged "either corrupted or emanation" gets both type tags.
32. **Naming without a field** (the ghost's Terrible Purpose: "Name the person or persons who must pay."): searched all content. Fixed: the 3 "Name the …" lines of the ghost and of the revenant are fields now; 6 arcanum boxes where you name or learn a name that stays get a write-in line (Storm markings: "Name an NPC… whose regard you value"; the Flying cloak's, Hand of Aals-Sannan's, Flesh is like clay's and Green Lord's shade's "learn the name of…"; Little friend's "describe and name the tiny spirit-construct"). Left without: "Name a foe…" and the like inside moves (one use each). The questions the Marshal's war stories and the Ranger's "Something wicked" ask are options to tick (the book prints them so); answering them is for the introductions.

33. **"Pick 2–3"**: tap the number you want (2 | 3, starts at the most, remembered per choice); the rest fold away after that many. Settling on 1 makes it a pick-1 (picking another replaces the first). Not for lists of write-in lines ("up to 8" possessions). Done.
34. **Less vertical space for choices**: the count sits left of the options, short options stand side by side. Done.

35. **Order of moves**: explained (the book: level-1 moves A–Z with a move that needs another right under it, then level 6+ moves A–Z, no headings; a few spots bent to fit the columns). Wanted: short headings, indentation, the alphabet fixed, and a search box. Done (Playbook tab, inserts, Moves tab).

36. **Followers on the Sheet tab**: only the picked ones. Done: an insert with a box per follower (the Initiates of Danu) shows on the Sheet only the marked followers' HP, Loyalty, damage, each under its name; "No follower picked yet" before. Follower HP now starts full (it started at 0).
37. **Weapons on the Sheet tab**: done (see `GEAR.md` 2). *Default:* a weapon is anything carried with a range tag or *thrown* that isn't a light. Equipping (at hand) still comes in 5.1.
38. **Load worked out, not picked**: done (see `GEAR.md` 2). Fixed on the way: three possessions had lost their ◇ (the Ranger's composite bow, the Would-be Hero's shield and cloak); possessions printed ticked (sacred pouch, symbol of authority, scribe's tools, composite bow) are ticked now and added to "pick N"; small items (□) could not be ticked at all.
    *Open:* (a) a character saved before this keeps its old picks, so on an existing Ranger the bow may need ticking once. (b) "Pick" over such a list now says e.g. "pick 3" (1 + the 2 printed ticked); the heading says "Pick 1, in addition to …". (c) Workshops (Distillery, Smithy…) have ◇ items inside their text (◇ tongs); they're at home and not counted. Taking one along: write it on an Inventory line for now.

39. **"Ticking an item doesn't change the load"**: the item's load ◇ did count, but the supplies' uses were drawn as ◇ too (the book prints ○), so it was easy to tick the wrong row. Fixed: uses, ammo and hours are ○, small items □. The Inventory items and small items are compact rows in columns now. 14 small items had no German name (Kreide, Holzkohle, …): added.
40. **Undefined ◇**: kept, as the book's rule needs it: when you Outfit you may mark ◇ as Undefined (packed, decided later); with Have What You Need you move one to a real item. Marking an item directly counts directly, without going through Undefined. **Answer: yes, offer it.** Done: marking an item's ◇ while Undefined ◇ are left shows "Take 1 ◇ from Undefined (Have What You Need)?" under it, with Take it / No; the same for a small item and the undefined small items. Not (yet) for the write-in lines.

## Answered (2026-12-06, fifth round)
41. **Load card on the Sheet tab**: done. The Sheet shows the load, its level and everything carried, weapons marked ⚔, with uses, ammo and hours (○) to tick off in the list (the same boxes as on the Gear tab). The separate weapons list is gone. **Then:** the same full card on top of the Gear tab too (asked by the user). *Default:* the ○ row has no "Uses"/"Ammo" label in the list; the tags next to it say which it is.
42. **Headings for the item groups**: the book has none, only space between groups by kind. The app now heads each group; the names are mine (`GEAR.md` 2). Within a group the book is A–Z only sometimes (Torch, Oil lamp, Extra oil, Firewood is by use), so the order stays the book's. In German the last group of small items isn't A–Z, as its order follows the English names.
43. **Fixed on the way**: every playbook's special possessions end with a line to write your own on, "☐ ____ (discuss with GM)". In 8 of 9 playbooks the extraction had glued it onto the line above: on the Heavy's crossbow and the Marshal's bow it showed as "…all out)◇◇ (discuss with GM)", elsewhere as a stray note under the last option. Now it's its own write-in line everywhere, as it was on the Ranger. The three bows/crossbow got their ammo ○ back. The Marshal's weapons now have names like the other playbooks ("Sword", then "iron (close, +1 damage)"). *Open:* a Marshal saved before this loses the weapons of war ticked (their ids changed); tick them again.
    *Still open, noticed:* other possessions have uses in their text too ("Lay of the land (◇◇◇ uses)", "skins of fine whisky (◇◇ uses)"); they aren't tickable yet.

44. **Prosperity on the load card**: done. The card shows the Prosperity ticked on the Inventory ("-1 Gear is crude" in red, "+1 x=1 piercing"), and the weapons' "x piercing" shows the number. *Default:* at -1 and +0, x is 0 ("0 piercing"). At -1 the card says "Gear is crude" once instead of adding *crude* to each thing's tags, as the book prints it so. The Prosperity is ticked per character on the Inventory, as on the paper insert; taking it from the steading comes with the campaign (6.x).

45. **Range guide on the Sheet tab**: done, a small card after the stats, HP, armor, level and XP (above the load card), folds closed. Five bands growing away from a figure, hand < close < reach < near < far, each with a short description, the character's own carried weapons at that range (⚔), or else a book example. *Default:* the book gives only the order (Book I p. 21), so the descriptions are mine: grappling, arm's length, a few steps away, a throw or short shot away, a long shot away. Tag names as the German book text uses them (Hand, nah, Reichweite, kurz, fern).

46. **Animal Companion checked against the book** (p. 143):
    - **Cost / Loyalty**: the book prints only "Cost Pick 1. Loyalty ○○○"; what it means is in the move Strengthen Your Bond. The app now adds a short hint before every Cost on a follower sheet (Animal Companion, Crew, Followers), marked ⓘ and set apart as not the book's words: the cost is what they need from you; paying it gives +1 Loyalty (max 3), spent to make them obey. *Default:* the Initiates of Danu print each follower's cost inline ("Cost knowledge, secret lore") and got no hint. Loyalty is drawn ○ now, as printed.
    - **The 3 moves ticked from the start**: correct. Order Followers, Strengthen Your Bond and Loyal to the End are printed in boxes without a checkbox: rules that always apply, not picks.
    - **HP, armor and damage worked out**: the book's top row leaves "Max. [ ]", "See Type", "See Type" for the player to add up. The app now works them out from the type and the picks: "+4 HP", "+1 armor", "Improved damage die (d6)", "Damage is +2 damage, forceful", "Damage is messy, 1 piercing", the Brute's "large (+4 HP, +1 damage, +close)", and Beast of Legend's "+4 HP and +1 armor"; the HP maximum follows, and armor and damage (with tags) show under HP on the Inserts and Sheet tabs.
    - *Open, noticed:* the Ranger's **Magnificent Specimen** gives the companion 2 more trait picks each time it's taken; the trait list doesn't count those yet, so it folds away after the book's number. **Done 2026-12-06 (later):** each time the move is ticked, the trait list allows 2 more picks.

47. **Followers on the Sheet tab, all alike** (2026-12-06, later): the Animal Companion, each Initiate of Danu marked, and the Crew each get the same card: name, HP and Loyalty to tick, armor, damage with its weapon and tags, and their main tags. The companion's name is the one written in, or its type until one is. The Crew's card also lists their weapons, their own load and the individuals named.
    - **The Crew's gear is theirs**: what is picked on the Crew's inventory no longer counts toward the character's load; it adds up to the Crew's own load (with level), and their armor counts a shield or hides they carry.
    - **Crew individuals as picks**: the book prints lists of names, tags and traits to choose from. Each individual is now a form to add as often as needed: 1 name, 1 tag, traits, each list with a line to write your own. *Default:* the book says "one or more" traits; the app asks for at least 1 and stops at 3.

48. **Initiates of Danu: pick 2 or 3** (2026-12-06, later): the insert says you chose 2 or 3 fellow initiates. Their boxes now work like any "pick 2–3": the count stands above the first (tap 2 or 3), and once that many are marked, the others fold away with everything under them; untick one and they come back. *Default:* until you tap a number, the others fold away after 3, as with other "pick 2–3" choices.

49. **Moves from other playbooks** (2026-12-06, later; the user chose the picker): the Heavy's Seasoned Warrior, the Marshal's Arts of War, the Ranger's Worldly and the Would-be Hero's Versatile. Each box ticked gets "Choose a move …": a list by playbook (only the playbooks the move names; Versatile: all others) with a search box and the text of the move marked. Offered are only moves the character otherwise qualifies for: level, moves it requires (taken), stat, all marks of another move; being of that playbook is the one requirement waived; never Improved or Superior Stat; none already taken. The move picked counts as taken (its box is ticked, its choices work as anywhere) and has its own category on the Moves tab, "Moves from other playbooks"; it can be changed or removed, and unticking the box removes it. Versatile's text, cut in two by the extraction, is joined again.
    - *Default:* the level is the one on the sheet when picking; lowering the level later doesn't take a move away (as with the playbook's own moves, rule checks come later, RULE_CHECKS.md).
    - *Default:* a starting move printed ticked on another playbook counts as not taken for this character, so it can be picked.

## Still open (my questions from the first round, not yet answered)
- **Introduction questions: one field each.** A filled-in answer counts as the box ticked, so there is no separate box. *Default as described.*
- **"Only taken moves"** applies to the Moves tab only; the Playbook tab still shows every move (untaken greyed out, see 28), as the book does (that's where you take new ones). *Default as described.*
- **The Rabble's text**: the book says "rather than by of any sort of common purpose" (a typo); I wrote "rather than by any sort of". *Default: typo fixed, noted in `threatMoves.ts`.*

## New (2026-12-06, second round)
24. **A playbook move list with picks**: hiding applies to "pick N" choices. The playbook's move list itself isn't a "pick N" (you take moves as you level), so all moves stay visible there. *Default as described.*
25. **Playbook tab without inserts**: on a PC, Playbook and Inserts can be shown side by side as two columns. *Default as described.*
