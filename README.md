# Stonetop Companion

A free, fan-made companion app for the tabletop RPG *Stonetop* by Jeremy Strandberg, in English and German. It runs in the browser, on a phone, tablet or PC, and works offline.

**Open the app:** https://countonetwo.github.io/stonetop-companion/

Version 1.0.0-rc (release candidate).

## What it does
- **For players:** your character as a clickable sheet. Create one step by step from any of the nine playbooks (or fill it in freely), tick moves, gear and boxes, track HP, armor, XP and level up. Roll from stats, moves and your damage die with advantage or disadvantage, and see the move's result text. Inserts (animal companion, crew, followers and more), arcana with their hidden side, and private session notes.
- **The book at hand:** a search (🔍) over every move, item, arcanum, monster and insert of both books, and the playbooks to read.
- **Your library:** your own items, arcana, moves and monsters, made from templates or by copying a book entry.
- **For the GM:** a GM screen for a campaign you run. The players' characters side by side (imported from their files), opponents with HP and attacks to roll, monster creation following the book's steps (with Book II's tables), boards to pin entries and notes on, session notes, and the GM's reference (agenda, principles, GM moves). Give an arcanum or other entry to a player as a small file, and move a whole campaign to another device.

## Use it offline, install it
Everything is stored **on your device** (in the browser), nothing is sent anywhere. After the first visit the app works without a connection.
- **Install it** like an app: on a phone, open the link and choose *Add to Home Screen* (iPhone: Share → Add to Home Screen; Android: the browser menu → Install app). On a PC, use the install icon in the address bar (Chrome, Edge).
- **Back it up:** *Back up everything* on the start screen saves one file with all your campaigns, characters and library; *Import file* brings it back, also on another device. Share a single character with *⇩ Export* next to it.
- A new version loads by itself after an update (at the latest the second time you open the app).

## License and attribution
- **Game text:** from *Stonetop* by Jeremy Strandberg, published by Lampblack & Brimstone (*Book I: Stonetop* and *Book II: The Wider World and Other Wonders*), released under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The text was taken from the open-source project [stonetop-generator](https://github.com/Bryan-Legend/stonetop-generator) and turned into the app's content files; those files, the German translation and the app's changes to the text stay under CC BY-SA 4.0. The books' artwork is not used.
- **Code:** MIT (see [`LICENSE`](LICENSE)).
- This is a fan project, not affiliated with, endorsed or sponsored by Jeremy Strandberg or Lampblack & Brimstone. To play Stonetop, get the books.
- The full credits are on the app's **Sources & license** page (⚙ Settings → About).

## Working on it
The specification starts at [`docs/FEATURES.md`](docs/FEATURES.md). Progress is tracked in [`docs/BUILD_PLAN.md`](docs/BUILD_PLAN.md), decisions in [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md).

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
