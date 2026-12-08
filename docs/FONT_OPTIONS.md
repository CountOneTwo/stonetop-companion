# Font options (proposal, 2026-12-08)

> **Status:** decided 2026-12-08 (OQ 96): Book (= "Mixed" below, the default), System and Readable, in Settings → Appearance; Alegreya-everywhere and Vollkorn dropped. Recorded in INTERFACE.md C0b2. The rest of this page is the proposal as written.

You said: *"thinking about some options for different font styles in the app … switching between modes like serif font and sans serif fonts … some serif style fonts could work better with the theme."* This page lists the candidates, shows them on the same screens, and ends with a recommendation and the questions for you.

## What the app looks like today
- `--font-family` in `src/theme/theme.css` is the **system sans-serif** (Segoe UI on Windows, Roboto on Android, San Francisco on iPhone), so the app looks different on each device and like any other app.
- The colours are warm parchment: paper `#faf8f3`, ink `#2b2b2b`, a brown accent `#7a5c3e` (dark mode: warm dark brown-grey, `INTERFACE.md`, decided 2026-12-06). The look is meant to keep "the parchment feel".
- Book text (`BookText`) keeps the book's **bold** (move triggers, "on a 10+") and *italic* (tags, *near*, *thrown*), so every font needs real bold, italic and bold italic.
- Headings: the move names, "From level 1", the section labels (STATS, CONDITION…), the playbook's headings. Numbers matter on the Sheet: HP, armor, level, XP, dice.
- Symbols the app draws in text: ◇ □ ○ ▸ ⚑ 🗒 🎲 ⓘ ↳ −.

## The trial on the branch
- **⚙ Settings → Font (trial):** System · Alegreya · Vollkorn · Mixed · Readable. Remembered on this device (`src/ui/fontMode.svelte.ts`, saved like the theme with `devicePrefs.ts`, key `font`); "System" is today's look and the default.
- Three variables in `src/theme/fonts.css`: `--font-family` (the app's own text: buttons, labels, notes), `--font-book` (the book's words, via a `book-text` span in `BookText.svelte`), `--font-heading` (h1–h4). A mode sets them on `<html data-font="…">`.
- **Self-hosted:** the woff2 files are in `src/theme/fonts/` with their licence texts, bundled by Vite and stored for offline use by the service worker (`globPatterns` now includes `woff2` in `vite.config.ts`). No Google Fonts or any CDN at runtime. Taken from the Fontsource npm packages (the same files Google Fonts serves), only the **latin** subset: it holds ä ö ü ß Ä Ö Ü, „ " ' –  — … and − (checked: each font draws these itself).
- **Symbols:** ◇ □ ○ ▸ ⚑ ⓘ ↳ and the emoji are outside the fonts' `unicode-range`, so the browser draws them with the next font in the stack (Segoe UI Symbol / Apple Symbols / Noto, then the emoji font), exactly as today. Checked: none of the four fonts has its own ◇ □ ○ ▸ ⚑, so the boxes and diamonds look the same in every mode.
- **Numbers:** Alegreya and Alegreya Sans print old-style figures by default (a "0" looks like an "o", "16" sits low). The trial switches every font mode to **lining figures** (`font-variant-numeric: lining-nums`), so HP 16, Armor 0, Level 1 stand like capitals.
- Alegreya has a small x-height, so its modes ("Alegreya", "Mixed") are one size step larger (17px / 16px instead of 15px body) so they read about as large as today.

## The options

| Mode | Fonts | Why it fits | Small sizes on a phone | Weights / italic | Licence | Adds |
|---|---|---|---|---|---|---|
| **System** (today) | system-ui (Segoe UI, Roboto, SF) | neutral, nothing to load, familiar controls | very good; the phone's own font | all | — (on the device) | 0 KB |
| **Alegreya** (serif everywhere) | Alegreya | a calligraphic, slightly hand-made old-style serif designed for long literary text: it feels like a printed rulebook by a small press, fits the rustic, folk-tale tone and the parchment colours best; its italic is lively and the bold is clearly bold, so move triggers stand out | good for reading text at 17px; at the smallest labels (12–13px: "pick 1", the range guide, tags) it gets delicate. At 17px some phone controls get tight: the stat pairs' "Give" menus are cut to "Gi" (`phone-sheet-alegreya.png`), which would need a layout fix if chosen | 400–900 + italics (bundled: 400, 400 italic, 700, 700 italic) | SIL OFL 1.1 | 95 KB |
| **Vollkorn** (serif everywhere) | Vollkorn | a sturdy, dark "bread-and-butter" serif ("Vollkorn" = wholemeal), more robust and less calligraphic than Alegreya; the closest to a plain printed book; works at today's 15px without a size bump | the sturdiest of the serifs at small sizes (larger x-height, heavier strokes), no layout changes needed | 400–900 + italics (bundled: 400, 400i, 700, 700i) | SIL OFL 1.1 | 106 KB |
| **Mixed** (serif book text, sans controls) | Alegreya for book text and headings, **Alegreya Sans** for the app's own text (buttons, labels, tabs, notes) | the two were drawn as one family, so they match; the book's words look like a book, the app's controls stay clean and compact; makes the difference between book text and app text visible (a principle the app already uses, e.g. the ⓘ hints) | book text as in "Alegreya"; controls in Alegreya Sans stay compact (16px body), no clipping seen on the four screens | as above, both families 400/700 + italics | SIL OFL 1.1 (both) | 192 KB |
| **Readable** (accessibility) | Atkinson Hyperlegible | made by the Braille Institute for low-vision readers: letters that are easy to tell apart (I l 1, 0 O with a slashed zero, rn/m), open shapes; very readable on a small screen and in a dark room; also a good choice for many readers with dyslexia (an alternative would be Lexend, OFL too) | the best of all five at small sizes; wider letters, so lines are a bit longer | 400, 700 + italics (all four bundled) | SIL OFL 1.1 | 72 KB |

All sizes are the woff2 files actually bundled (latin subset, regular + italic + bold + bold italic). All four fonts together add **about 370 KB** to the offline download (today the app is about 3.8 MB precached); one chosen mode alone adds 72–192 KB.

Fonts not used: the books' own fonts and graphics (as required); Google Fonts' CDN (doesn't work offline, and sends every visit to Google); EB Garamond / Crimson Pro (elegant but thin at small sizes on a phone); decorative "medieval" faces (hard to read for rule text).

## Screenshots
Taken from the branch, same test character ("Wren Mäßig", the Fox, in a campaign "Font trial"), light mode, English. PC = 1440×1000, phone = 375×812 (shown at 2×, touch screen). File names: `<size>-<screen>-<mode>.png`, in
`C:\Users\xyzal\AppData\Local\Temp\claude\s\510982934629\scratchpad\font-shots\` (a temporary folder: it may be cleared by a reboot; the script that makes them is `C:\Users\xyzal\AppData\Local\Temp\claude\s\510982934629\scratchpad\shots.mjs`).

| Screen | PC | Phone |
|---|---|---|
| Character, Sheet + Moves (PC: two columns; phone: the Moves tab) | `pc-sheet-moves-<mode>.png` | `phone-sheet-moves-<mode>.png` |
| Character, Sheet tab | (in the PC shot above) | `phone-sheet-<mode>.png` |
| A playbook page (the Fox, "Look at the playbooks") | `pc-playbook-<mode>.png` | `phone-playbook-<mode>.png` |
| The campaign screen (you run it: Players overview) | `pc-campaign-<mode>.png` | `phone-campaign-<mode>.png` |
| ⚙ Settings with the font switch (Mixed picked) | `pc-settings-mixed.png` | `phone-settings-mixed.png` |

`<mode>` = `system`, `alegreya`, `vollkorn`, `mixed`, `readable` (37 files). For example the full path of the Mixed moves on a phone: `C:\Users\xyzal\AppData\Local\Temp\claude\s\510982934629\scratchpad\font-shots\phone-sheet-moves-mixed.png`.

How they were taken: the local dev server could not be started from the preview tool in this unattended run (declined, as in the earlier runs), so a small script started Vite inside itself, drove a headless Microsoft Edge with a throwaway profile (deleted afterwards; none of your data was touched), made the test character with the app's own code, and closed everything at the end. Not looked at: dark mode (the fonts don't change colours), German screens (the umlauts were checked by script and are visible in the character's name).

What the screenshots show:
- **Alegreya** looks the most "Stonetop": the move cards read like a book page, bold triggers stand out well. On a phone the larger size clips the stat menus ("Gi…") and crowds "weakened"; the playbook page gets long.
- **Vollkorn** is calmer and more solid, fits the layout as it is, but looks more like a newspaper than a folk tale.
- **Mixed** keeps the book feel where the book's words are (move cards, playbook) and keeps tabs, buttons, filters and the sheet tidy. The cleanest of the serif looks on a phone.
- **Readable** is the clearest on a phone and at a glance across the table (slashed zero, open shapes), but looks like an app, not a book.

## Recommendation
1. **Make "Mixed" (Alegreya + Alegreya Sans) the default look.** It brings the rustic, printed feel to the book text, where it belongs, and keeps the controls compact, without the phone layout problems of an all-serif mode. It also shows at a glance what is the book's text and what is the app's.
2. **Keep a small font switch in Settings → Appearance** with three choices: **Book** (Mixed), **System** (today's look) and **Readable** (Atkinson Hyperlegible), for people who prefer the phone's own font or need extra legibility. Drop "Alegreya everywhere" and "Vollkorn" (they add little over Mixed and cost size or layout work).
3. Cost: about 265 KB for the three modes (Mixed 192 KB + Readable 72 KB), once, stored offline.

If you choose this, the follow-up work is small: rename the modes, remove the two unused fonts and the "(trial)" label, record the decision in INTERFACE.md, credit the fonts (OFL) on the About page, and look at the PC/phone screens once more in dark mode.

## Questions for you
1. **One look or a switch?** Should there be one font for everyone, or a choice in Settings?
2. **Which default?** Mixed (my pick), Alegreya everywhere, Vollkorn, or keep the system font as the default and offer the serif as an option?
3. **Readable mode:** keep Atkinson Hyperlegible as an option, try Lexend (another readability font) instead, or none?
4. **The size step:** Alegreya reads small, so the trial makes the body text 1–2px larger in its modes. Fine, or keep today's sizes (slightly smaller-looking text)?
5. **Headings:** in Mixed the headings (move names, section titles) are serif, as in the book. Or should only the book text be serif and every heading sans?
