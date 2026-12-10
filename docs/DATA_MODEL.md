# Data Model

> **Status:** Agreed in principle 2026-12-05. How the different kinds of data are structured, so the character sheet, gear picker, custom entries, GM screen and later scenario prep all work with the same pieces.

## 1. The big idea: everything is an "entry"
Every piece of game content is an **entry**: a move, a playbook, an insert, a gear item, an arcanum, a monster, and later a scene or a note. All entries share the same frame; only their **body** differs by kind.

```
entry
├── id         stable, e.g. "move/defy-danger", "arcanum/the-black-cauldron"
├── kind       move | playbook | insert | item | arcanum | monster | principle (the GM's agenda and principles) | … (later: scene, note, place)
├── source     book | custom
├── name       { en: "...", de: "..." }
├── tags       e.g. ["weapon", "close", "forceful"]
├── body       a list of blocks (section 2)
└── links      ids of other entries (e.g. a monster → its moves; later: a scene → its monsters)
```

Why this matters:
- **One way to show things.** The app knows how to draw each *block*, not each *kind*. A custom arcanum looks like a book arcanum because it's made of the same blocks.
- **One way to pin, link, search and export.** The GM screen pins entries by id; scenarios link entries by id; search goes through all entries.
- **Custom = same structure.** A custom entry is an entry with `source: custom`, stored in your library instead of the book content.

**Kind `place` (step 8.6):** a Book II region or site (tags `place`, `place/region` or `place/site`, `place-region/<region>` for a site in a region) or the GM's own location (`place/custom-…`). Its pick-or-roll lists are text blocks `table-N` (the heading, "1d12 terrain") and `table-N-row-K` (the rows, "8-9 Steep slope…"), read by `core/places.ts` placeTables. `links` holds the monsters and arcana it mentions. A copy may hold `picks` (option ids by table id); a board card holds its own (`BoardCard.picks`).

## 2. Blocks: the building pieces of a body
| Block | What it is | Example |
|---|---|---|
| `text` | Text as printed: heading, paragraph, bullet, question, numbered step, "(Requires …)" | Move description |
| `trigger` | "When you …" (the short form, for the compact view) | Defy Danger's trigger |
| `roll` | A roll with a stat (or a choice of stats), or with a steading stat (+Fortunes, +Prosperity, +Population, +Defenses) | "+DEX or +CON" |
| `results` | The 10+ / 7–9 / 6- / "either way" outcomes, plus a list they refer to | Defy Danger's results |
| `checkbox` | One box that can be ticked (with optional rule: requires a move, one of several moves (also another playbook's, e.g. Alpha: Wild Speech or the Blessed's Spirit Tongue), a level, playbook or stat, all boxes of another move ticked (Superior Stat: all 6 marks in Potential for Greatness); replaces another move; can be taken N times, the boxes printed next to it; `borrows`: each box ticked lets you take a move from the playbooks named, see core/borrowedMoves.ts) | A playbook move |
| `choice` | Pick N from a list (or "pick 1 or 2", "up to 3"); each option can carry its own blocks (text, a move, a nested choice); an option can have a load (◇ in front of an item) and a blank the player writes into ("running for your life from ___"); an option can tick other options too, on top of their choice's pick, and write a text into them if they are blanks (Beast of Legend's "+4 HP and +1 armor" ticks the write-in trait of the companion's type and writes "+4 HP, +1 armor" there). Every line printed in an option or a box (___) is a blank to write in, also in checkboxes ("at level ___"). A choice can say that what is picked goes into the inventory (special possessions). Pronoun choices always end with a line to write in (he / she / they / ___), as in the book | "Special possessions (pick 2)" |
| `entry-list` | A list of other entries | The Heavy's moves |
| `repeat` | A set of blocks the player fills in as many times as they like; each copy is stored on the character on its own | The Fox's tall tales (each tale: 3 choices and a text field) |
| `starting-moves` | Which moves a new character starts with: fixed moves, "either X OR Y" groups (pick 1 each), the moves each background gives (also "either X or Y"), how many of those count ("1 from your Background", "any"), and how many more of the player's choice | The Fox: Ambush OR Skill at Arms; Danger Sense OR Perceptive; 1 of your choice; A Life of Crime adds Burgle or Light Fingers |
| `track` | A number or a row of boxes | HP, XP, uses ◇◇◇, an arcanum's charge, a move's own marks (Unstoppable ◇◇◇◇◇) |
| `hold` | A counter a move gives you to spend later: its name, how much each result gives, what it can be spent on, when it's lost | Defend: 10+ hold 3 Readiness (4 with a shield), 7–9 hold 1; spend 1-for-1; lost when you go on the offense |
| `fill-in` | A text field | Name, look, notes |
| `stats` | A stat block; for monsters also the damage rolls as rule data (dice, bonus, advantage, tags, piercing) | Playbook stats, monster HP/armor/damage |
| `item` | What an item is: its load (◇ in front), its tags and notes as printed, small item or not; use boxes are a `track` next to it | Maul: ◇◇, iron (*close*, *forceful*, *awkward*) |

**Text and rule data (step 1.1):** a move keeps its book text as `text` blocks; `trigger`, `roll`, `results` and `hold` hold the same information again in a form the dice and rule checks can use. The full view shows the text; the rule data is used for rolling and the compact view.

Each block inside an entry also has a small id (e.g. `move/defy-danger#results`), so a single part can be referred to (a single monster move, for instance).

## 3. Book content vs. your data
| | Book content | Your library | Characters |
|---|---|---|---|
| What | Entries from the books | Your custom entries | A character: which entries they have, and what's ticked/filled in |
| Editable | No (read-only) | Yes | Yes |
| Stored | Shipped with the app | On the device | On the device |
| Exported | — | Yes, as a file | Yes, as a file |

A **character** doesn't copy the book text. It stores *references* to entries plus its own state: "has playbook The Heavy, move/battle-joy ticked, HP 14 of 20, item/firkins uses 1 of 2 used". So switching language or fixing a typo in the content changes the text, not the character.

**Change log** (built in step 0.2): every change to a character is recorded as a small change ("HP 14 → 12", with the value before and after), saved together with the character. It's the basis for undo (`INTERFACE.md` C0) and gave the first stamps for merging (section 10).

## 4. Templates (decided 2026-12-05)
- Each kind of entry has a **template**: the blocks that kind normally has (an arcanum: description, effect, tracks, secrets; a monster: stats, moves, instinct, …).
- Creating a custom entry starts from its kind's template, or from a copy of an existing entry ("Copy and change", `GEAR.md` 3).
- **As built (step 5.4):** templates for an item, a minor and a major arcanum and a move (`core/libraryEntries.ts`); a custom entry's id is `<kind>/custom-<uuid>`, `source: { type: 'custom' }`. Your library is loaded before the app draws and joins the book content in every lookup, so a character holds a custom arcanum like a book one. A text with only `en` shows in both languages. Library file: `{ format: 'stonetop-companion/library', version: 1, exportedAt, entries }`; a character file has an optional `library` with the custom entries its characters use.

## 5. Creation flows for any kind (decided 2026-12-05)
- The guided step-by-step flow from character creation (`CHARACTER_SHEET.md` 3) is **one general feature**, not something special to characters. A kind can have a **creation flow**: an ordered list of steps, each filling in some blocks, with the same warning-style rule checks (`RULE_CHECKS.md`).
- Flows are **data**, like everything else: a playbook's creation steps, and the book's procedure for **making a monster** (Book II), become flows.
- v1: character creation and monster creation. Other kinds simply use their template.
- **As built (step 6.5, decided 2026-12-06, the user):** monster creation is the book's 11 steps (Book I p. 392–403), one per screen with numbered step buttons and Back / Next / Finish: Concept, Name, Tags (the book's questions as choices, plus own tags), Hit points, Armor, Damage (each worked out from the book's tables, the reasoning listed, the number changeable by hand, ↺ back to the worked-out one; several attacks possible), Special qualities, Instinct, Moves, Description, Optional elements (something interesting, something useful, lore or player moves). **Quick mode** (a switch on the first step): Concept + HP, armor, damage only. The Concept step offers **Book II's per-type tables** (`content/monsterMaking.json`, read by `core/monsterTypes.ts`): Fae, deathless one, Fomoraij, infected servant, corrupted being, Thing Below, archon (its options point at the base archon's own lines), incarnation of a great spirit; pick or 🎲 roll, and a pick fills in tags, numbers, the instinct, a quality or a move. The result is a library entry (kind `monster`, `source: custom`) in the book's format (tags line, HP/Armor with sources, Damage, special qualities, instinct, moves, description, optional elements, the concept and picks last) with a `stats` block (`baseHp`, `armor`, `damage[]`); the answers are kept on the entry as `making`, so **Edit** in your library opens the steps again. It is saved as you go (a half-made one opens at its step). `core/monsterMaking.ts`, `ui/screens/library/MonsterMaker.svelte` (`#/monster/<id>`).

## 6. Additions by the app (decided 2026-12-06)
- A block that is not printed in the book but added by the app is marked **appExtra**, so it can be told apart from book content (the preview shows it with a green line).
- So far: **pronouns on every playbook** (he / she / they / ___), right after "I am called…". The book has no pronouns on the playbooks, only on followers; the user decided to add them.

## 7. Hidden parts (decided 2026-12-05)
- Any block can be marked **hidden** by the GM (e.g. an arcanum's secrets). The player sees that something is hidden, not what. The GM reveals it later; how the reveal reaches the player depends on sync (`SYNC.md`): by file in v1, live with sync.
- **Arcana come with their second side hidden** (decided 2026-12-06, `GEAR.md` 4): every block from the minor arcanum's true name, or from the major arcanum's "Mysteries of …", is marked hidden, and so are the moves found there. A minor arcanum's entry name is its true name ("Flaming Sword"), so while its second side is hidden, the app shows the player its first heading instead ("A rusty steel blade").
- **As built (step 5.3)**: an arcanum held by a character is an inventory copy with `revealed`; how hidden blocks are drawn is set by the screen (`hiddenContext`): folded under a spoiler (finder, reference), left out (on a character, not revealed), drawn (revealed). See `GEAR.md` 4a.
- **Places (step 8.6)**: a place's GM-only sections are hidden blocks; outside a character each hidden section folds where it stands (`PlaceBody`, `HiddenSide` with a label). Given to a player, a book place becomes a custom copy `place/given-<slug>` without them (`core/exports.ts` forPlayer).

## 8. Notes (step 6.7, decided 2026-12-06, the user)
- A note is an entry of kind `note` stored on the device (the `notes` table): `{ id, kind: 'note', campaignId, owner: { type: 'character', characterId } | { type: 'gm' }, title, sessionDate, text, linkedEntryIds, createdAt, updatedAt }`, plain text. Database **version 2** gave existing notes their kind and added a lookup by linked entry (`*linkedEntryIds`); every other table is kept as it was.
- A player's notes stay with the player (not in the character file); the GM's are in the campaign file, never in a file for players (`INTERFACE.md` C1).

## 9. Numbers that moves change (2026-12-09)
- Nothing new is stored: the derived numbers (max HP, armor, damage die, load limits, Stock, Conduit) are worked out from the boxes ticked (`entry#box` as always) by the table in `core/moveEffects.ts`. Unticking a box takes its change off, because nothing was written into another value.
- **Armor** `playbook/…#armor` keeps only the part **set by hand** (armor worn, a shield); the armor from moves is added on top when shown. A character from before keeps its stored number as the hand part, so armor someone already added by hand for Cut from Granite counts twice until they take it off.
- **HP** `playbook/…#hp` is the current HP as before; a never-changed HP starts at the derived maximum, and a stored HP above a lowered maximum is shown as the maximum.
- **Stats** changed by a box (Potential for Greatness +1, the Bittersweet Elixir −1) go onto the score itself, like Improved Stat, and the stat is remembered at `entry#box:raised` (one per tick), so unticking undoes it.
- An arcanum's consequence counts only while the arcanum is in the character's inventory.
- A box that lowers max HP by a roll (the Twisted Spear's 1d4+1) keeps the roll at `entry#box:rolled`; unticking clears it.

## 10. Stamps and merging (Phase 11.1, 2026-12-09)
- **Stamps:** every value that can change has a stamp: when it last changed and on which device, `"2026-12-12T20:13:59.800Z@d-7f3e"` (compared by time, then device). The place of a value is a path into the record, JSON-pointer style: `/values/playbook~1the-heavy#hp` (a character value; `/` in a key is written `~1`, `~` is `~0`), `/inventory/<item id>/usesMarked`, `/steading/residents/<id>/name`. Plain objects merge key by key; lists whose items all have an `id` (inventory, steading lines, residents, neighbours, custom improvements, board cards and lines, opponents) merge item by item and field by field, their order a value of its own (`…/~order`); everything else (a number, a text, a list of picked ids, a list without ids such as debilities or a requirement's ticks) is one value. A part set as a whole (the steading made, an item added) has one stamp; what's inside it inherits it until changed itself.
- **The clock:** device time, but never earlier than the newest stamp seen, and always later than its own last stamp (a hybrid clock), so a device whose clock is wrong can't stay ahead once others have seen its stamps. The device id and the clock's time are a device pref (`stonetop-companion/sync-clock`), shared by every tab of the browser.
- **Tombstones:** a removed value or item keeps a stamp where it was, so an older copy doesn't bring it back; tombstones go after 8 weeks. A change made to an item after it was removed elsewhere brings it back with that change (nothing typed is lost).
- **Deleted records (decided 2026-12-09, the user: deleted stays deleted):** deleting a character, a note or a campaign (with its characters and notes) keeps, in place of the record's stamps in `sync`, a **tombstone for the whole record** in the merge engine's own format: no `snapshot`, and one stamp at the root path `''` (`core/merge.ts` deletedRecord, `core/syncState.ts` deletedState). `merge()` takes it like any other copy: against a copy that still holds the record, the newer side wins (a copy changed after the deletion brings it back), so Drive sync can use it unchanged. **Imports** hold back a record with a tombstone here whatever its stamps, and the import window offers **Bring back anyway**; a record brought back gets a root stamp made now (newer than the tombstone, so the comeback also wins on a device that still has it; its values keep their own stamps and merge one by one). A whole-record tombstone is one small entry and is **kept as long as the device keeps its data** (no 8-week limit: a file from months ago still doesn't bring the record back, and the window always offers to). **Backups** hold the tombstones (`deleted: [{ type, id, stamp }]`, optional; backups stay version 1 and older ones read as before); restoring one keeps a tombstone only for a record the device has neither as a record nor with stamps of its own.
- **Merging** (`core/merge.ts` merge, `core/syncState.ts` mergeRecord) keeps, for each value, the one with the newer stamp. It is pure, repeatable (merging the same copy again changes nothing) and order-independent (the same result whichever side merges, and three devices end up equal in any order of exchanges: a randomized test checks 150 rounds). A part one side doesn't have, and never removed, always comes in. Not merged, kept as on this device: a character's id, campaign, open tab, `viewOnly` and times; a campaign's id, **role** and times; a note's id, campaign and times. The record's `updatedAt` becomes the later of both when the other copy brought anything.
- **Clashes:** both sides changed a value and the winner hadn't seen the loser's change (each copy keeps, per device, the newest stamp it has seen: `seen`). The newer value stays; the other is offered back ("Use mine", `INTERFACE.md` C0).
- **Where stamps live:** a new table `sync` (database **version 3**; nothing else changed), one entry per record (`character:<id>`, `campaign:<id>`, `note:<id>`): the record as last stamped (`snapshot`), the stamps, the `base`, `seen`, and `sent` (per receiver, `gm` or `players`, the newest stamp in the last file sent there). After every save the record is compared with its snapshot and what changed is stamped (`storage/syncStore.ts` refreshStamps, called by the screens' one save function). The first time, the stamps come from the change log (each logged change still matching what the record holds); everything else counts as changed when the record was last saved (`base`). Deleting a record turns its entry into the record's tombstone (see "Deleted records"); a record that is there again (brought back) is stamped as set anew.
- **Files:** character, campaign and steading files carry an optional `sync` part (`writer` {device, role gm/player}, `appVersion`, `contentVersion`, and per record its stamps, base and seen); they keep version 1, so an older app reads them as before and ignores the part. A file without it (made before Phase 11) merges as if every value in it changed when the record was last saved (its `updatedAt`). The **sync file** (`stonetop-companion/sync`, version 1; `core/syncFile.ts`) is the envelope of `SYNC_CONCEPT.md` 5.2 around one or more records: `{ format, version, appVersion, contentVersion, writer, writtenAt, campaign: {id, name}, for: 'gm' | 'players', records: [{ type, record, stamps, base, seen }], library? }`; a campaign may be sent in part (players get `name` and `steading`, a player sends `steading`). An older app refuses a newer version ("Update the app"). Renamed content ids (`renamedIds.json`) are carried over before merging, in the values and in their stamps.
- **Another player's sheet** (`Character.viewOnly`): a character that came in with the GM's "Send to players" file, wasn't on this device before and wasn't picked as "yours" in its import window (decided 2026-12-09). Shown, never changed here (a tick does nothing), unless "Change it here anyway" (or it is picked as yours on a later import). Not merged: it is this device's own.

**Status of this document:** the entry/block model is agreed (2026-12-05).

## 11. The Drive campaign file (Phase 12, 2026-12-09)

`campaign-gm.json` in the GM's Drive (`core/driveCampaign.ts`) is the campaign file (`stonetop-companion/campaign`, version 1, with its `sync` part) plus `deleted: [{ type, id, stamp }]` (the backup's tombstone shape) for records of the campaign deleted on some device. The file's Drive labels (`appProperties`): `stonetopKind: campaign-gm`, `campaignId`, `campaignName`. On each device, the link to it is a device pref (`drive-link/<campaign id>`: file id, folder id, the last Drive version seen and a fingerprint of what it held, the record keys and tombstones it held, last sync time) and the list `drive/linked`; the Google token (`drive/token`, until it runs out) and the account address (`drive/account`). None of these are in the backup or any file.

## 12. The players' file (Phase 13, 2026-12-10)

`campaign.json` in the GM's campaign folder (`core/playersFile.ts`) is a sync file for the players (`stonetop-companion/sync`, version 1, `for: players`; `core/syncFile.ts`) plus `deleted: [{ type: character, id, stamp }]` (characters the GM deleted) and `gmDevices` (the GM's device ids, for the "GM:" notice), and `joined: [{ character, device, at }]` (a player's device writes one when it joins with a character as theirs; the GM drops those of characters it stopped sharing). Drive labels: `stonetopKind: campaign-players`, `campaignId`, `campaignName`. **On the campaign record** (campaigns you run, merged through `campaign-gm.json`, never in the players' file): `playersFile` (its Drive id) and `invites` (per character id: `{ email, permissionId, at }`). **Device prefs:** a player's link is `drive-link/<campaign id>` with `kind: player` and the players' file id; every link may hold `players` (the players' file's last Drive version, a fingerprint of this device's own part, last sync; at the GM also `seats`: per character when a player joined and their last change).
