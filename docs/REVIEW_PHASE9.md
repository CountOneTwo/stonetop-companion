# Review sheet: Phase 9 (2026-12-09)

Built from `BUILD_PLAN.md` "Phase 9" (the decisions of 2026-12-08, OPEN_QUESTIONS 82–98), in the order 9.9, then 9.0 → 9.8. One commit per piece. Each piece was checked with `npm run check` (0 errors, 0 warnings), the tests (422 passing at the end) and `npm run build`, then looked at in the browser on the local dev server (PC width and, where layout changed, phone width).

**Live or not:** 9.9 through 9.3 are pushed and live. **9.4 to 9.8 are committed on `main` locally but not pushed yet.** Pushing them needs your OK (the go-ahead came through another session, so the push wasn't allowed without you).

## What changed, piece by piece

| Piece | Commit | What it does | Look at |
|---|---|---|---|
| 9.9 Fonts | `d6c414b` | Settings → Appearance: **Book** (Alegreya + Alegreya Sans, default), **System**, **Readable** (Atkinson Hyperlegible). The trial fonts are gone; fonts credited on Sources & license. | Each setting on your phone, light and dark. |
| 9.0a Content | `f0132ef` | Initiates of Danu split as printed (Afon, Gwendyl get one box each); "on a 10+, pick 2; on a 7–9, pick 1:" lists also show under the 10+. | Burgle, Ambush, Forage. |
| 9.0b Content | `f6178ad` | German names in German capitalisation (98 names, the list you approved in `GERMAN_NAMES.md`). | A few move names in German. |
| 9.1 Possessions | `513e24d` | "(○○○ uses)" / "hours" on playbook possessions become a row to tick. | Hidden stash, a workshop's whisky, lanterns. |
| 9.2 Dice | `a874acd` | Thrall: +Favor and "Favor spent" (taken off the track only once rolled). Places' local moves roll (with a bonus set by hand on the GM screen). Rolls inside lists get dice. | Thrall's Red Wrath; Gordin's Delve on a board. |
| 9.3 Level Up | `e4b62bf` | On an even level the dialog says how much Stock the Seeker's sacred pouch holds (3 + 1 per even level). Arcana moves don't count toward "moves left" (documented, tested). | A Seeker with Initiate of the Secret Arts levelling to 4. |
| 9.4 Note strip | `8636d38` *(local)* | The 🗒+ strip floats in the top right of every card, so text uses the full width. | Any card on PC and phone. |
| 9.5 Place tables | `9812bd2` *(local)* | A place's list can have several picks; a row with its own "(roll 1d6)" list shows that list under the chip; rolling adds a pick instead of replacing. | Ustrina's tables. |
| 9.6 Lore | `7b46517` *(local)* | 23 Book II chapters as a new kind, **Lore / Wissen**: gods, peoples, the Lords, powers and creatures. Finder chip (grouped list), a Library section, tables like places, links to monsters/arcana. No GM-only parts. | Finder → Wissen; "Die Erbauer" pinned to a board. |
| 9.7 Prosperity | `1a2367c` *(local)* | In a campaign the Inventory's Prosperity is the steading's (this device's copy, 1 lower while lacking), read-only with a hint; the GM's player cards use it for weapons. | A character in a campaign: Gear → Inventory → Prosperity. |
| 9.8 Seasons | `50d77ca` *(local)* | **Seasons change** as a flow. See below. | Steading tab → Season card. |

### 9.8 in short

- The steading keeps the season ("Now: Summer"). A **Season** card on the steading screen has the **🍂 Seasons change…** button and the reminders the move leaves. The same button is on the move's card wherever a campaign is open (the GM screen, a player's Moves tab). It isn't in the search window, and the GM's Reference tab doesn't list player moves, so on the GM side it's on the Steading tab.
- The flow: pick the season (the next one is suggested), with the book's text for it. Winter asks the harvest (1d4) and what the winter eats. Then the +Fortunes roll, the seasonal gains it gives, and summer's 1d4−1. Dice are rolled with 🎲 or typed in from real dice. At the end comes one summary, where each line can be unticked before **Apply**.
- The six seasonal gains are now on the move as book text (German too). Population boom and Unexpected bounty apply. The others, and the winter consequences except "Reduce Population by 1", become reminders.
- A winter 7–9 or 6- leaves the reminder "eat again before winter ends", which has its own roll. If that meal runs short too, the consequence to pick stays as a reminder until you pick one.

## Calls I made (say if you want them otherwise)

1. **The harvest's 1d4 is asked at the start of winter**, with a tick "already counted this autumn" to skip it. The book makes it its own trigger late in autumn. Putting it in the winter step keeps one flow per season.
2. **What the winter eats goes by size:** a hamlet 1d2, a village 1d4, a town or city 2d6 (p. 518 names hamlet and town only; a city counts as a town here).
3. **Starting a new season clears last season's reminders.** This is a summary line you can untick.
4. **Dice rolled in the seasons flow don't go to the roll history.** They show in the flow only.
5. **9.6, German capitalisation:** names are still counted without the lore's German. Otherwise "Doppelt so hell brennen" and four other approved names would have changed.
6. **9.6:** a Lore entry's picks last while the page is open; pin it or copy it to keep them, as with places. The hint now says "the entry", not "the place".

## Not checked in the browser

- 9.3: the Seeker's Stock line in the Level up dialog (it's tested in code).
- 9.2: a roll inside a list (Poltergeist and the like) on a real sheet.
- 9.9: fonts on a real phone (checked in the pane only).
- Touch on a real phone for 9.5 and 9.8 (clicks only).

## Noticed, not fixed

- German band texts that start with the verb, from the machine translation, e.g. Gordin's Delve: "Bekommst du eine Antwort …" where "Du bekommst eine Antwort …" is meant. The Crinwin one is fixed by hand; there may be more in the places and lore. Fixing them would be a content pass.
- The Makers' sites under "Ids Erbauer & Orte ihrer Schauplätze": the German heading of that table reads oddly (machine translation).

## Test data

The test campaigns "P9 Test SL" and "P9 Test Spiel", the character "Wren P9", their three notes and the board in "P9 Test SL" were in the dev server's browser storage only. They were deleted by id after the checks.
