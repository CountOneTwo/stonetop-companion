# src: the app

Everything the browser runs. Start with `main.ts` (starts the app) and `App.svelte` (the outer frame).

| Folder | What's in it |
|---|---|
| `ui/` | What you see: screens and reusable building blocks |
| `core/` | The rules: dice, rule checks, load, … No screen code, so every rule can be tested on its own |
| `storage/` | Saving on the device, export/import files |
| `content/` | The game text as JSON (made by the converter, read-only) |
| `texts/` | Interface texts in English and German |
| `theme/` | Colors, sizes, spacing, fonts |

Layers: `ui/` → `core/` → `storage/`; each layer only talks to the one below it (`docs/GUIDELINES.md` 2).
