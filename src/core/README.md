# core: the rules

No screen code and no saving code here, and every rule has automated tests in `tests/core/` (rule G7).

| File | What it does |
|---|---|
| `model/` | The data shapes used everywhere: entries and blocks, campaigns, characters, notes, changes (`docs/DATA_MODEL.md`). Start with `model/index.ts`. |
| `characters.ts` | Creating and changing a character. Every change returns the new character plus a recorded change (before/after) for undo and later sync. |
| `campaigns.ts` | Creating and changing campaigns. |
| `notes.ts` | Creating notes, linking entries to them. |
| `ids.ts` | New ids and timestamps. |
| `merge.ts` | The merge engine (Phase 11.1): stamps, the hybrid clock, tombstones, the pure `merge`, stamping changes (`docs/DATA_MODEL.md` 10). |
| `syncState.ts` | What a device keeps next to each record for merging (snapshot, stamps, base, seen, sent); first stamps from the change log. |
| `syncFile.ts` | Stamps in files, the sync file ("Send to GM / players"), renamed ids carried over with their stamps, the parts of a campaign players get. |
| `changeLabels.ts` | Short names for merged changes ("HP 14 → 9"). |

How a change flows: a screen calls e.g. `setBlockValue(character, 'playbook/the-heavy#hp', 14)` → gets `{ character, change }` → hands it to `storage/characterStore.ts` → `applyCharacterChange` saves both.
