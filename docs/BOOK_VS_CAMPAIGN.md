# Book entries vs. campaign versions

> **Status:** Concept, 2026-12-09 (unattended run, nothing built). The user asked "how can we discern between entries in the database that are unchanged and just like the book, and specific versions of them that are part of a specific campaign, where, for example, those checkboxes have already been filled and choices have been made about them." Part 1 maps how it works today (from the code, with file:line). Part 2 compares models. Part 3 recommends one. Part 4 has the questions.

## 1. How it works today

### 1.1 The book content
- The converter writes JSON per book file (`src/content/book1/*.json`, `book2/*.json`). The app loads it all once into one lookup (`src/content/library.ts:10-15`).
- It's read-only; the app never changes it (`library.ts:1-3`).
- There is **one content version for the whole app**: the source project's commit (`contentVersion`, `library.ts:18-22`). It's used only in problem reports (`src/core/reports.ts:24`). **No entry has a version or hash of its own.**
- An entry's id "never changes once given out" (`src/core/model/entry.ts:28`). Since the code review (#3), `tests/content/ids.test.ts` guards every id saved data points at. A rename has to be listed in `src/content/renamedIds.json`, and `migrateCharacter` applies it when a character is read or imported (`src/core/idMigration.ts:21`).

### 1.2 Your library (custom entries)
- A custom entry is a full entry with `source: { type: 'custom' }` and the id `<kind>/custom-<uuid>` (`entry.ts:23-25`, `DATA_MODEL.md` 4). It's stored in the `library` table and **shared across all campaigns** (decided 2026-12-05, INTERFACE A0).
- **"Copy and change"** makes a full copy of a book entry under a new id (`src/core/libraryEntries.ts:101-105`). The copy **doesn't remember which book entry it came from**, or what the book said at the time.
- **⇩ Give to player** sends a copy through `forPlayer` (`src/core/exports.ts:30-39`). A book place becomes `place/given-<slug>`, a custom entry without its GM sections and without any link back to the book place.
- Importing a library or give file compares whole entries as JSON text (`sortIncoming`, `libraryEntries.ts:229-238`) and asks before replacing one that differs.

### 1.3 Characters: references plus state ("template + instance")
- A character stores **no book text**. It stores the playbook id, the insert ids and the inventory's entry ids, plus **`values`**: everything ticked, picked, filled in or counted, keyed `entryId#blockId[/optionId]` (`src/core/model/character.ts:27-35`).
- Each inventory item is a carried copy with its own id, the entry id, `equipped`, `usesMarked` and, for arcana, `revealed` (`character.ts:11-21`).
- So a character is already **"book template + per-character state"**. The Heavy's book entry is the same for everyone; "Battle Joy taken, HP 14" is the character's.
- **Book text changes** (a typo fix, a better German translation) **show up on every character at once**, without a trace. That's good for typos, but there's no "the book text changed since you took this".
- **Level Up and the like** are tailored at display time (`src/core/tailor.ts:41`), not stored.
- **Hand-written gear** (a spear on a write-in line) is stored as values under the line's reference (`<line>:text`, `:tags`, `:uses`, `:load`; `src/core/customItems.ts:1-9`). It's state, not a new entry.

### 1.4 The steading: references by key, plus its own lines
- The book's steading text is `src/content/steading.json`, read by `src/core/steading.ts:7`. The campaign stores the state (`campaign.steading`, `src/core/model/campaign.ts:21`).
- **List lines** (resources, fortifications, places, assets) keep the book's line by **`key`**, or a written-in text (`steading.ts:14`). A new steading starts with the book's lines as keys (`steading.ts:89`). The shown text is looked up by key at display time (`lineText`, `steading.ts:134-136`).
- **Improvements**: progress per improvement id. **Requirement ticks are stored by position**, `"<group index>/<item index>"` (`tickKey`, `steading.ts:210`; `ImprovementProgress`, `steading.ts:22`). A converter change that reorders or splits a requirement moves the ticks to the wrong line, and `ids.test.ts` doesn't cover `steading.json` (it walks only `book1/` and `book2/`).

### 1.5 Places, monsters, the board: a mix
- **Board cards** point at an entry by id (`BoardCard.ref`, `src/core/boards.ts:20-21`). Attachments are entry ids too (`boards.ts:15`). That's live, like characters.
- **Place picks** (the pick-or-roll tables) live on the board card (`BoardCard.picks`, `boards.ts:33`) or on a library copy (`Entry.picks`, `entry.ts:39-40`), keyed by table and row id (`table-N`, `table-N-row-K`, `src/core/places.ts:83-100`).
  - Those ids are **counters from the converter**, and they're **not in the id snapshot**: `ids.test.ts:24` covers checkbox, choice, track, fill-in, stats, hold, repeat and starting-moves blocks; table rows are text blocks.
  - A place copied to the library to keep its picks becomes a copy in the **global** library, not in the campaign.
- **Opponents** are a **snapshot**. `opponentOf` copies the monster's HP, armor, damage, instinct, moves and traits as text into the opponent (`src/core/opponents.ts:88-110`, type at `opponents.ts:14-36`), with `entryId` kept and `picks` by table id.
  - A converter fix to a monster doesn't reach an opponent already in the fight.
  - The German text is frozen as it was.
- **Monster making** stores its answers on the custom entry (`entry.ts:37-38`), so Edit reopens the steps.

### 1.6 What happens when things change

| Change | Characters | Steading | Board / places | Opponents | Library copies |
|---|---|---|---|---|---|
| **Book text corrected** (same ids) | New text shows; no sign | New text shows | New text shows | **Old text stays** (snapshot) | **Old text stays**; nobody knows it differs |
| **Converter renames or splits an id** | Migrated, if listed in `renamedIds.json`; the test forces the listing | **Not guarded**: ticks by position can move to the wrong line | **Not guarded**: picks by row counter can point at the wrong row or vanish | Picks by table id: not guarded | Unaffected (own ids) |
| **The user edits a library entry used elsewhere** | Every character using it sees the new version at once (reference). A removed block orphans its values silently | — | Cards show the new version | Snapshot keeps the old one | — |
| **The user deletes a library entry used elsewhere** | The reference points at nothing; the block or card shows "can't be drawn" (error boundary, code review #5). The delete confirm doesn't say it's in use (`LibraryScreen.svelte:74`) | — | Same | Keeps its snapshot | — |

### 1.7 What the user can see today
- **Book vs. custom badge**: "Book I" or "Custom" (INTERFACE A0, decided 2026-12-05).
- **Taken vs. untaken moves**: greyed (decided 2026-12-06).
- **App additions** have a green line (`appExtra`, DATA_MODEL 6).
- Nothing shows:
  - that an entry carries campaign state (picks on a place, ticks on a steading improvement);
  - that a copy differs from its book entry;
  - that the book changed since a copy was made;
  - "reset to book".

---

## 2. Models to choose from

Three words used below:
- **Template:** the book entry, or a custom entry, as written.
- **Instance:** one use of a template in one campaign or on one character.
- **State:** what's ticked, picked, counted or written into an instance's blanks.

### A. Template + instance holding only the state (today's character model, made general)
- Every use of an entry in a campaign is an **instance**: `{ id, entryId, state }`. The state is ticks, picks, counters, write-ins and hidden/revealed, keyed by block and option ids, exactly like `character.values`.
- The text always comes from the template.
- Places on a board, a monster in the fight (its picks, its HP), an arcanum carried, the steading's improvements: all would be instances.

### B. Copy-on-write overrides
- Like A, plus an instance may hold **overrides**: only the blocks the user changed (`overrides: { [blockId]: Block }`; a removed block is an override with `removed: true`).
- Showing it means the template with the overrides laid on top.
- "Reset to book" drops the overrides. Comparing shows each overridden block next to the template's.

### C. Full snapshots
- An instance is a full copy of the entry at the time it was taken (today's library copies, given places, opponents).
- **Simple and independent:** it still works if the book entry goes away or the device lacks it (a given place on a player's phone).
- But the copy never learns of corrections. Two copies of the same entry drift apart. Files carry the whole text.

### D. A version per template (goes with any of A–C)
- The converter writes a short **hash** of each entry's content (`entry.hash`, from its blocks and name). Custom entries get one when saved.
- An instance remembers the hash it was taken or last confirmed at (`basedOn: { entryId, hash }`).
- If the template's hash is now different, the app can say **"The book text changed since you took this"**, and offer to show what changed.
- A hash per **block** too (cheap: the converter already walks the blocks) lets it say *which* part changed, and it makes block-level override comparisons exact.

### How each option looks to the user

| Situation | A | B (+D) | C (+D) |
|---|---|---|---|
| Unchanged book entry, no state | "Book I" badge (as now) | Same | Same |
| Campaign version with choices made | A chip **"In this campaign · 3 picks"** (or the count of ticks); **Clear choices** | Same | The copy is its own entry; the state is mixed into its text |
| User-edited text | Not possible without a library copy (today's way) | A chip **"Changed by you"**; changed blocks marked in the margin (like `appExtra`'s green line, in the brown accent); **Show the book's version** and **Reset to book** per block or whole | **"Copy"** badge; comparing means a diff of two whole entries |
| Book corrected since | Nothing to say: the new text simply shows | Unchanged blocks update; an overridden block whose book version changed shows **"The book changed here"** with both versions | **"The book changed since this copy"** (needs D); **Update from book** replaces the copy (and loses edits) or shows a diff |

### Migrations, sync and backups

| | A | B | C |
|---|---|---|---|
| **Migration** | Characters: nothing. Opponents: keep the snapshot fields as overrides of a template (`entryId`) or leave them as they are. Board picks and library copies with picks: move into campaign instances (a Dexie version 3 upgrade) | As A, plus library copies that match a book entry: offer "this looks like a copy of *The Village of Stonetop*, link it?" (old copies have no origin; match by kind and name) | Little to migrate, but every existing reference becomes a copy: large and lossy |
| **Sync** (`SYNC_CONCEPT.md`) | State keyed by stable ids is exactly the shape the per-field merge needs | Overrides per block id merge the same way; small | Whole-entry copies can only "later wins" as a whole; two people editing different parts lose one |
| **Backups and files** | Small; needs the template on the other device (book: yes; custom: the file carries it, as now) | Small; same | Large but self-contained |
| **Effort** | M (instances for places and opponents; steading ids) | M–L (A plus overrides and a compare view) | S to keep, but no "differs from book" without D |

---

## 3. Recommendation

**Keep A as the core, add D everywhere, and B only where text is really edited. Snapshots (C) stay only for things that leave the device.**

1. **Make every saved reference stable** (needed whatever else is chosen; small):
   - give the steading's requirements real ids in `steading.json` instead of positions, migrate the existing ticks, and add `steading.json` to the id snapshot;
   - add place table rows and monster table options to the id snapshot, so a converter change can't move picks silently.
2. **Hashes (D):**
   - the converter writes `hash` per entry and per block, and custom entries get one when saved;
   - characters and instances remember the hashes they were taken at (`basedOn`).
   - The UI shows a small **"Book changed"** chip, styled like the "Book I" badge, on an entry whose template changed since. Tapping it shows both texts, as in the steading's ⓘ explanation, with **OK** to accept.
   - This is the "the book text changed since you took it" the user asked about, and it costs little.
3. **Campaign instances (A)** for what is campaign-specific today but stored elsewhere:
   - places with picks: today on board cards or as global library copies;
   - opponents: today snapshots;
   - optionally, later, entries pinned to boards.

   They live in the campaign record (`campaign.instances`), so the campaign file, the backup and sync carry them. A board card then points at an instance; an opponent becomes an instance of its monster with its own HP. This bends **"the library is shared across campaigns"** (INTERFACE A0, 2026-12-05) only for *state*: the library stays global for entries people write, while picks and choices made *for this campaign* stay with the campaign. The user should confirm that.
4. **Overrides (B)** only on library-free edits:
   - the GM edits a place's text for this campaign, or a monster's moves for this fight;
   - with **"Changed by you"**, **Show the book's version** and **Reset to book**.

   "Copy and change" into the library stays for entries meant for every campaign, now remembering `basedOn` (origin and hash), so even a library copy can say "the book changed since".
5. **Snapshots (C)** stay for **given** entries (a place without its secrets on a player's phone, `forPlayer`), now with `basedOn`, so the GM's app can tell "you gave an older version" and offer to give again.

**UI in one picture** (existing components only):
- the source badge, as now ("Book I" / "Custom");
- a **state chip** in the same row ("3 picks", "In this campaign");
- an **edited chip** ("Changed by you");
- a **"Book changed"** chip.

Each chip opens the same small explanation pop-up the note strip uses, with the matching action: **Clear choices**, **Show the book's version**, **Reset to book**, **OK**. Changed blocks get a brown line in the margin, the way app additions get a green one.

**Build order:**
1. Stable ids and the snapshot additions (S–M).
2. Hashes and the "Book changed" chip (M).
3. Campaign instances for places and opponents, with the Dexie 3 migration (M).
4. Overrides and the compare view (M–L).

Step 1 should come before real campaigns hold steading ticks and place picks, for the same reason the code review gave for #3.

## 4. Questions for the user

1. **Corrected book text:** should characters keep showing the new text silently (as now), or show a "Book changed" chip until you've looked once?
2. **Where picks and choices live:** may the campaign keep its own versions of places (with their rolls) and of monsters (with their set-up), instead of the global library? The library would stay global for entries you write yourself.
3. **Editing book text for one campaign** (a place's description, a monster's moves): do you want it, or is "Copy and change" into the library enough?
4. **Opponents:** should a monster in the fight follow book corrections (instance), or stay exactly as it was when added (snapshot, as now)?
5. **Old library copies:** offer to link them to the book entry they look like (matched by name), or leave them unlinked?
6. **Order:** do step 1 (stable ids for steading ticks and place picks) right away, before the January session?
