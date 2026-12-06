# ui/screens: one file per screen

Which screen is open is kept in the address after `#` (`../router.svelte.ts`), so the back button and reloading work.

- `StartScreen.svelte`: the start screen (`docs/INTERFACE.md` A1): campaigns with their characters (`start/CharacterCard.svelte`), new / edit / duplicate / delete, the playbooks to look at.
- `CharacterScreen.svelte`: a character (`#/character/<id>`); it changes and saves the character through `../characterSession.svelte.ts`.
- `PlaybookScreen.svelte`: a playbook to look at, read-only (`#/playbook/<id>`).
- `TopBar.svelte`: the bar at the top of every screen, with "EN" (English original, in German) and ⚙.
- `SettingsDialog.svelte`: settings: language, about & attribution (step 2.4).
- `character/`: the six parts of a character (Playbook, Sheet, Moves, Gear, Inserts, Story), shown as phone tabs or PC columns by `CharacterScreen.svelte`. `moveCategories.ts` lists the Moves tab's categories.
