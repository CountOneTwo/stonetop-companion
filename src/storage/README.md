# storage: saving on the device

Everything the user creates is saved in the browser's own database (IndexedDB, through the Dexie library). The book content isn't stored here; it ships with the app.

| File | What it does |
|---|---|
| `database.ts` | The database and its tables: campaigns, characters, notes, library, changes, settings. A change to the table layout gets a new version number there. |
| `campaignStore.ts` | Save, list, load, delete campaigns (deleting removes their characters and notes too). |
| `characterStore.ts` | Save, load, list, delete characters; `applyCharacterChange` saves a change and its change-log entry together. |
| `noteStore.ts` | Save, list, delete notes. |
| `libraryStore.ts` | Save, list, delete custom entries (only custom ones). |

Every function takes the database as its first argument, so tests can use their own database (`tests/storage/`). The data shapes come from `core/model/`; this folder only stores them, it doesn't decide anything.
