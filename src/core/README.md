# core: the rules

No screen code and no saving code here, and every rule has automated tests in `tests/core/` (rule G7).

| File | What it does |
|---|---|
| `model/` | The data shapes used everywhere: entries and blocks, campaigns, characters, notes, changes (`docs/DATA_MODEL.md`). Start with `model/index.ts`. |
| `characters.ts` | Creating and changing a character. Every change returns the new character plus a recorded change (before/after) for undo and later sync. |
| `campaigns.ts` | Creating and changing campaigns. |
| `notes.ts` | Creating notes, linking entries to them. |
| `ids.ts` | New ids and timestamps. |

How a change flows: a screen calls e.g. `setBlockValue(character, 'playbook/the-heavy#hp', 14)` → gets `{ character, change }` → hands it to `storage/characterStore.ts` → `applyCharacterChange` saves both.
