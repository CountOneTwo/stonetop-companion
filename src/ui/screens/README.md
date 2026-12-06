# ui/screens: one file per screen

Which screen is open is kept in the address after `#` (`../router.svelte.ts`), so the back button and reloading work.

- `StartScreen.svelte`: the start screen (`docs/INTERFACE.md` A1).
- `PlaybookScreen.svelte`: a playbook to look at, read-only (`#/playbook/<id>`).
- `TopBar.svelte`: the bar at the top of every screen.
