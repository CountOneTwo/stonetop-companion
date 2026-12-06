# Source files

Copies of files from [Bryan-Legend/stonetop-generator](https://github.com/Bryan-Legend/stonetop-generator), folder `extracted/`, at version (commit) `e89510ba112b452ff2b1b972e833b90891e92918` (2026-11-24).

- **Text:** *Stonetop* by Jeremy Strandberg, licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). These files stay under CC BY-SA 4.0.
- **Do not edit them.** They are fetched by `npm run content:fetch` (list and version in `../sourceFiles.ts`). Corrections go into `../corrections.ts`.

## Format (short)
One marker per line: `TAG<tab>payload`. Lines starting with `#` are comments; the first names the article and its pages.

| Tag | Meaning |
|---|---|
| `H2`, `H3`, `H4` | Headings (sections of a playbook) |
| `P`, `B`, `Q` | Paragraph, bullet point, question |
| `E` | A "+STAT to …" line under "roll..." |
| `C`, `CX`, `C2` | A checkbox option; `CX` is printed ticked (starting moves) |
| `TAKES n` | The next move can be taken n times |
| `STATS` | The stat block, as JSON |
| `WRITE` | A line to write on |
| `STEP n` | A numbered step (introductions) |
| `HR`, `PB`, `PAGE n` | Layout only: separator, column break, page number |

Inline text uses `<b>` and `<i>`. Escapes: `\`, `\t`, `\n`, `\<`. The full format is in the source project's `extracted/README.md`.

## German (`de/`)
The same files in German, from the source project's `i18n/corpus/de/` at the same version: a machine translation made by that project, with the English file's skeleton line for line (same markers, same order). Also CC BY-SA 4.0. Fetched by `npm run content:fetch`; used by `../translate.ts`.
