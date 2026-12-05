# tests: automated checks

Run all of them with `npm test`. They also run automatically before every publish.

| File | Checks |
|---|---|
| `core/characters.test.ts` | Changing a character: values, inserts, inventory, tabs; each change is recorded with before/after |
| `core/campaignsAndNotes.test.ts` | Creating and changing campaigns and notes, linking entries |
| `storage/storage.test.ts` | Saving on the device: a character is saved, reloaded and unchanged; change log; deleting; library |
| `exampleData.ts` | A small example campaign and character used by the tests (not real book content) |
