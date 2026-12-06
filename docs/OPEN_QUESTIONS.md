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
