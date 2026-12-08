# Accuracy: how we check the app against the book

> **Status:** Agreed 2026-12-05. How we make sure the app follows the *Stonetop* rules, without checking the whole book by hand.

## 1. Four layers, four ways of checking
| Layer | What it is | Risk | How it's checked |
|---|---|---|---|
| **Book text** | Moves, playbooks, gear as printed | Low: copied from the extracted text, never retyped. The risk is a piece missing or cut off | Converter flags ("spots to check"); compare with stonetop.cc or the book |
| **Rule data** | What the converter reads out of the text: pick N, requires, roll, result bands, hold, marks, times takeable | The real risk, but countable (a few hundred items) | Automatic self-checks (section 2) plus a short manual checklist per playbook (section 3) |
| **App rules** | The few rules the app itself runs: dice, advantage/disadvantage, debilities, XP and level up, load, the warning checks | Medium, but only ~10–15 rules | Automated tests written from the book's wording (e.g. Level Up: 6 + 2 × level) |
| **Free-text rules** | Situational effects ("if you have a companion, …") | None for the app | Only shown as text, never enforced, so the app can't get them wrong |

**Safety net:** rule checks only warn and never block (`RULE_CHECKS.md`), and every value can be changed by hand (`INTERFACE.md` C0). A mistake the checks missed never stops play.

## 2. Automatic self-checks in the converter (from step 1.2)
Run on every conversion; anything that fails becomes a **spot to check** on the preview page.
- Every result text appears **word for word** in the move's own text.
- Every move whose text says "roll +STAT" has a roll; every roll has results (unless the move says otherwise).
- Every "(Requires …)" points to a move that exists.
- Every choice has at least as many options as it asks you to pick.
- Every entry has a name, a unique id, and unique block ids.
- **Totals per playbook** (moves, starting moves, choices, options) are listed on the preview page, so a gap stands out.

## 3. Manual checklist per playbook
- On the preview page, each playbook gets a short checklist: choices and their pick numbers, starting moves, requirements, rolls and result bands.
- About 15 minutes per playbook with the book open. The work can be shared: each player checks their own playbook.
- Done checks are recorded in the table below.
- **The printed books as reference** (decided 2026-12-06): the user's own PDFs of Book I and Book II (2nd printing) are checked first whenever the source text is garbled or a layout question is open (boxes, lines to write on, glued columns). They are used to check text and layout only: no graphics are taken, and the PDFs never go into the project or onto the web.

| Playbook / part | Checked by | Date | Result |
|---|---|---|---|
| The Heavy, basic moves | (converter step 1.1, by eye) | 2026-12-05 | 4 spots, 1 resolved (XP) |
| All nine playbooks | (converter step 1.2a, self-checks + spot checks by eye) | 2026-12-05 | 0 failed self-checks; 30 spots to check, mostly appearance lines and write-in lines |
| Inventory insert (p. 142) | the user (photo of the page) | 2026-12-06 | Scrambled lines, ○ uses/ammo, □ small items, lines to write on; **0 spots left** |
| Crew sheet (p. 144) | Claude, from the user's book PDF | 2026-12-06 | 3 lines under Tags, bow ammo ○○, 36 supply uses, 6 lines to write on |
| Pronouns, Animal Companion, Initiates, playbook instincts (pp. 109, 113, 143, 145) | the user (pronouns) + Claude, from the book PDF | 2026-12-06 | Pronouns always have a fourth option to write in (he / she / they / ___); each Initiate has a box to mark (2 or 3 picked); each companion type has one trait printed ticked (Bird and Critter *tiny*, Brute *tough*, Predator *fierce*, Steed *large*); every playbook's Instinct list ends with a line to write in |
| GM agenda, basic GM moves, principles (Book I pp. 168–199) | Claude, from the book PDF | 2026-12-06 | 1 + 13 + 13 entries; "Use up their resources" keeps its list of resource kinds (p. 182); **0 spots left** |
| Monsters (Book II, 39 chapters) | Claude, from the book PDF | 2026-12-06 | 181 monsters, **0 spots left**. Checked in the book: the icon → type mapping (Book I p. 392; Ferocedes p. 347, Draventao p. 170, Gingkara p. 326, Pale Hunter p. 294, Fomoraij p. 142, Hand of Daagon p. 437, Skittering horror p. 348, Bhoka p. 490, Kyakaara p. 493, Servants of Daagon p. 56, vortices p. 410); Hillfolk rider's missing heading (p. 234); the Quiet Twins' missing icon (p. 397); Fen-walker has no instinct (p. 117); the Base archon has no moves, only its 1d12 tables (p. 302); Wee folk's three instincts (p. 114) |
| Content audit: the nine playbooks (Book I pp. 105–140), every entry (`CONTENT_AUDIT.md` units 1–9) | Claude, from the book PDF | 2026-12-08 | 228 entries; text word for word, rule data, rendered boxes, German numbers. 11 problems in 5 kinds, all fixed: uses/hours drawn as load in 7 playbooks, the Seeker's "mark 1 □ or ○", Wards & Bindings' missing 10+, Burgle's missing 6-, All in the Wrist's two ammo circles |
| Content audit: basic, special, expedition, homefront and follower moves (`CONTENT_AUDIT.md` units 10–14) | Claude, from the book PDF | 2026-12-08 | 36 moves; 9 problems, all fixed: Have What You Need's (□), seven German move names, "instinct/ tags" line breaks (a general rule, 29 texts in all) |
| Content audit: the inserts (Book I pp. 142–153: Inventory, Animal Companion, Crew, Initiates, Invocations, Followers, Ghost, Revenant, Thrall) and the insert hints (`CONTENT_AUDIT.md` units 15–23) | Claude, from the book PDF | 2026-12-08 | 115 entries; 1 fixed (the Revenant's Strange Appetites had lost its rule; the same fix moved the Seeker's Well Versed line into the move), 2 left for the user (Initiates' joined options, the Thrall's +Favor rolls) |
| Content audit: the steading playbook (`steading.json`, Book I pp. 154–165, 65–69; `CONTENT_AUDIT.md` unit 24) | Claude, from the book PDF | 2026-12-08 | Start values, sizes, debilities, lists and the 17 improvements' requirement groups correct; 5 wordings in 3 improvements set back to the printed text (Aurochs Hunting, Expanded Trades, Herd of Horses, Well-Trained Militia) |
| Content audit: GM content (`gm.json`, 52 entries) and monster making (`monsterMaking.json`, 8 types, 30 tables) (`CONTENT_AUDIT.md` units 25–26) | Claude, from the book PDFs | 2026-12-08 | Text word for word, every table covers its die; **0 problems** (two printed typos read correctly by the app) |
| Content audit: major and minor arcana (Book II pp. 508–575; `CONTENT_AUDIT.md` units 27–28) | Claude, from the book PDF | 2026-12-08 | 133 entries; 8 problems, all fixed: Ring of Daagon's 6- result cut at "(as on a 7-9)", three lost misses after a list (Staff of the Lidless Orb, Sublime Words, Noruba's Ice Sphere), results ending in "but"/"and" (also the Seeker's Improvise and one monster), a glued card number, a misplaced ◇ |
| Content audit: monsters (Book II, all 181; `CONTENT_AUDIT.md` units 29–32) | Claude, from the book PDF | 2026-12-08 | Text word for word, HP/armor/damage as parsed match the printed lines; 1 fix: "Special quality" (singular) as printed for four monsters |
| Content audit: places (Book II, 29 regions and sites; `CONTENT_AUDIT.md` unit 33) | Claude, from the book PDF | 2026-12-08 | Text word for word; 2 fixes: uses/hours in the trade tables drawn as ○ as printed (10 rows), Ustrina's Brass sphere and Self-burning lamp got back their hour circles |
| Content audit, second pass: the nine playbooks' rule data, every roll result in all content (`CONTENT_AUDIT.md` 2.1–2.3) | Claude, from the book PDFs; fixes checked on the live site | 2026-12-08 | 4 fixes: Amulets & Talismans' miss carried the move's closing rule, All Is Illuminated's "In any case" only on the 7–9, Invoke the Sun God's last consequence glued to the insert pointer, the Broom's Lullaby's 7–9 ending in "Also," |
| Content audit, second pass: the move chapters' and inserts' rule data, the places' 147 pick-or-roll tables (`CONTENT_AUDIT.md` 2.4–2.6) | Claude, from the book PDFs | 2026-12-08 | **0 problems**: every roll, band and list as printed; every table row starts with the printed roll and words |
| Spots walked through with the user (book open) | the user | 2026-12-05 | Appearance and sacred-pouch groupings confirmed; ◇ = load vs. boxes confirmed; Up With People marks split; Fox tall tales rebuilt as a repeat block. Starting moves structured (either/or, background moves), cross-playbook and "all marks" requirements, "can be taken N times" cross-checked against the text (new self-check). A background split by a mid-sentence "(pick 1)" (Seeker, Witch Hunter) found and fixed. **0 spots left** |

## 4. Report a problem (in the app)
*(Built in step 3.4, before the first real session at Gate 2.)*
- **Where:** a **⚑ Report a problem** button on every book entry (in its menu), and in the roll result panel.
- **What you fill in:** what's wrong (text missing or cut off / wrong rule (pick, requires, roll, results) / translation / other) and a free-text description. Attached automatically: the entry and the part you tapped, the language, the app version and the content version. **No character data.**
- **Where it goes:** saved on the device in a **Content reports** list (in settings), marked open or sent. Nothing is sent automatically.
- **Sending:** "Copy as text", to send it to whoever looks after the app (e.g. in a chat). ~~"Open as GitHub issue" opens a pre-filled issue on the project's public GitHub page~~: **dropped 2026-12-06** (the user: players have no GitHub account).
- **Fixing:** a report is fixed in the converter or `tools/converter/corrections.ts`, never in the content files directly, and gets a test so it stays fixed.
