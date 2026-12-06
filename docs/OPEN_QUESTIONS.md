# Open questions

> Questions that came up while building on my own (2026-12-06, steps 1.2e onwards). Each has the default I went with, so the work could go on; answer them when convenient, one topic at a time.

## Content (step 1.2d, monsters and GM)
1. **Worked-example monsters**: Book II's GM-advice sidebars have 11 example monsters printed in capitals (The Nightingale, Livrothos, Yaarowslow, …). *Default: left out.* Should they be in the bestiary too?
2. **Monster types beyond the spot checks**: the source's icon names were mapped to the book's 13 types and checked for about a dozen monsters. *Default: the mapping is trusted for the rest (~170).* Check more by eye?
3. **The other GM move lists** (exploration, threat, homefront, danger moves): decided "later". When?

## German (step 1.2e)
4. **Coverage**: 82% of the texts get German from the source's translation; the rest (mostly pieces cut out of a line in ways the German doesn't follow, e.g. some hold texts and tall-tale lines) stay English, marked with a red underline on the German preview. *Default: English is shown where German is missing.* Good enough, or should the rest be filled in (by hand, or by machine)?
5. **Capitals in German names**: names printed in capitals ("GEFAHR TROTZEN") are turned into title case, so every word but small ones gets a capital ("Gefahr Trotzen", "Bluterkalteten Schwerts"); proper German would be "Gefahr trotzen". *Default: title case.* Fix with a list of hand corrections, or leave?
6. **Words the app adds** (Pronouns → "Pronomen", they → "they"; HP stays "HP" as in the source's German): *Default as listed in `tools/converter/translate.ts` (`ownWords`).* Should "they" have a German form (e.g. "dey", or leave it to the write-in line)?

## Character sheet (steps 2.1 onwards)
7. **Start values**: a new character starts with HP at its playbook's maximum, level 1, XP 0, all stats at +0. *Default as listed.* Should stats start empty until assigned (that's the guided creation, step 4.2)?
8. **Look**: the sheet uses the first draft colors and system font; no book-like font yet. *Default: keep until a visual design pass (7.1).* Want a more "paper" look earlier?

9. **A campaign you run**: the role is stored and shown, but a campaign you run looks the same as one you play in until the GM side (phase 6). *Default: as is.*
10. **New character without the guided flow**: until step 4.2, "New character" asks only for a name and playbook and opens the empty sheet. *Default: as is.*
11. **Inventory on every character**: the Inventory insert isn't attached by hand; every character has it, shown on the Gear tab (and it isn't offered under "+ Add insert"). *Default as listed.*
12. **Moves tab start**: a new character shows its playbook's and inserts' moves plus the basic moves; special, expedition, homefront and follower moves start hidden (one tap shows them). *Default as listed.* Show all at first?
13. **Tab icons**: the phone tabs use simple symbols (📖 ♥ ⚔ 🎒 🗂 ✎) until the visual design pass. *Default as listed.*
14. **Backup reminder timing**: after 14 days without an export (if anything changed), "Later" waits 3 days. *Default as listed.*
15. **What a backup holds**: "Back up all" saves all characters (with their notes) in one file, but not the campaigns themselves (their names and roles); on import you pick the campaign. A full campaign file is step 6.6. *Default as listed.*
16. **"Show English original"**: `CONTENT.md` 4 proposed "a tap on any text shows the English original". Tapping text clashes with ticking boxes and options, so it's one **EN** button in the top bar that switches all game text to English at once (and back). *Default as listed.* Per-text instead (e.g. a long press)?
