# tests: automated checks

Run all of them with `npm test`. They also run automatically before every publish.

| File | Checks |
|---|---|
| `core/characters.test.ts` | Changing a character: values, inserts, inventory, tabs; each change is recorded with before/after |
| `core/sheet.test.ts` | Reading values off the book blocks: references, ticks and picks (pick 1 replaces, more never blocked), track start values and limits, XP needed, which tab a block goes on |
| `core/characterFile.test.ts` | Character files: a character comes back unchanged, own notes travel and GM notes never, other files refused with a reason, import as a copy gets new ids, file names, the backup reminder |
| `core/campaignsAndNotes.test.ts` | Creating and changing campaigns and notes, linking entries |
| `storage/storage.test.ts` | Saving on the device: a character is saved, reloaded and unchanged; change log; deleting; library |
| `converter/converter.test.ts` | The content converter, on the real book text: basic moves without GM advice, rolls/results/hold, stat swaps that are not rolls, pick instructions, The Heavy in detail, all nine playbooks without failed self-checks; the content files are up to date |
| `exampleData.ts` | A small example campaign and character used by the tests (not real book content) |
