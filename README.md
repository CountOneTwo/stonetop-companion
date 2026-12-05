# Stonetop Companion

A browser companion app for the tabletop RPG *Stonetop*: character sheet with clickable checkboxes, dice rolls from stats and moves, gear picker, move reference and a GM mode.

The specification starts at [`docs/FEATURES.md`](docs/FEATURES.md). Progress is tracked in [`docs/BUILD_PLAN.md`](docs/BUILD_PLAN.md).

Game text from *Stonetop* by Jeremy Strandberg, licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

**Open the app:** https://countonetwo.github.io/stonetop-companion/

## Working on it
Needs [Node.js](https://nodejs.org/) (LTS). In this folder:

| Command | What it does |
|---|---|
| `npm install` | Installs the tools (once, and after they change) |
| `npm run dev` | Starts the app locally with live reload |
| `npm run check` | Checks the code for type errors |
| `npm test` | Runs the automated tests (`tests/`) |
| `npm run build` | Builds the finished app into `dist/` |
| `npm run preview` | Shows the built app locally, as it will be online |
| `npm run icons` | Recreates the app icons from `public/icon.svg` |
| `npm run content:convert` | Converts the book text into the content files (`tools/converter/`) |
| `npm run content:fetch` | Downloads the book text files the converter reads |

**Content preview:** https://countonetwo.github.io/stonetop-companion/content-preview.html

Every push to `main` is checked, tested and published automatically (`.github/workflows/deploy.yml`).

## License
- **Code:** MIT (see [`LICENSE`](LICENSE)).
- **Game text:** *Stonetop* by Jeremy Strandberg, CC BY-SA 4.0. Content files derived from it stay under CC BY-SA 4.0.
