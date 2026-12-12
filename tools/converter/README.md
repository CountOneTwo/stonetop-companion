# tools/converter: book text → content files

Turns the extracted Stonetop text (`source/`, see `source/SOURCE.md`) into the app's content files in `src/content/`, plus a readable preview page (`public/content-preview.html`, online at `/stonetop-companion/content-preview.html`).

| Command | What it does |
|---|---|
| `npm run content:fetch` | Downloads the source files listed in `sourceFiles.ts` (only when the version or list changes) |
| `npm run content:convert` | Writes `src/content/…json` and the preview page |

A test (`tests/converter/`) fails if the content files are older than the converter, so always run `content:convert` after changing anything here.

| File | Job |
|---|---|
| `sourceFiles.ts` | Which files, from which fixed version of the source |
| `fetchSource.ts` | Downloads them |
| `markers.ts` | Reads the `TAG<tab>payload` lines |
| `inline.ts` | Tidies inline text, makes ids |
| `moveBody.ts` | A move's lines → text blocks + rule data (trigger, roll, results, hold) |
| `playbook.ts` | A playbook file → the playbook entry + one entry per move |
| `basicMoves.ts` | The basic moves (cut out of the chapter with the GM advice) |
| `places.ts` | A Book II place chapter → one place entry: sections, hidden GM-only parts, pick-or-roll tables, linked monsters (step 8.6) |
| `followerRecipe.ts` | The Followers insert's form from the book's "Creating followers" (tags, HP / armor / damage questions, instincts, costs), both languages (2026-12-12) |
| `artifacts.ts` | The artifacts and treasures in Book II chapters' Artifacts sections → item entries, linked with their chapter (2026-12-12) |
| `corrections.ts` | Hand corrections the source doesn't say in a structured way |
| `selfCheck.ts` | Automatic self-checks on the result (`docs/ACCURACY.md` 2) |
| `flags.ts` | "Spots to check": where the converter isn't sure |
| `preview.ts` | The preview page |
| `convert.ts` | Runs everything and writes the files |

Rules: the source files are never edited; a general rule goes into the converter, a one-off fact into `corrections.ts`; anything uncertain becomes a flag on the preview page, never a silent guess.
