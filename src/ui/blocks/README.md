# ui/blocks: reusable building blocks

One component per block type of `docs/DATA_MODEL.md` 2 (built in step 2.1). They read and change the character through the **sheet context** (`sheetContext.ts`), which a screen provides once; every value is stored under the block's reference (`core/sheet.ts`).

| File | Draws |
|---|---|
| `EntryBook.svelte` | A whole entry in book form (Playbook tab); `spread` makes two columns on wide screens |
| `BlockList.svelte`, `BlockView.svelte` | A list of blocks / picks the component for one block; skips rule data the text already says (trigger, roll, results, hold, starting moves) |
| `TextView.svelte` | Headings, paragraphs, list points, questions, numbered steps |
| `CheckboxView.svelte` | A box (or several, for "can be taken 3×") |
| `ChoiceView.svelte` | "Pick N": options with their details; pick 1 works like a radio button; going over N is not blocked |
| `TrackView.svelte` | A number with − / + (HP, armor, XP, level) or a row of boxes (uses, loyalty) |
| `FillInView.svelte` | A text field (name, notes) |
| `StatsView.svelte` | Stats in pairs with their debility; damage die, HP, armor, a monster's damage |
| `EntryListView.svelte`, `EntryCard.svelte` | A list of moves or items, each as a card |
| `RepeatView.svelte` | Blocks filled in as often as you like (followers, tall tales) |
| `ItemView.svelte` | An item's ◇ load boxes and tags |
| `Tick.svelte`, `BlankLine.svelte`, `BookText.svelte` | One box to tick; a blank line to write on; book text with its bold/italic in the current language |
