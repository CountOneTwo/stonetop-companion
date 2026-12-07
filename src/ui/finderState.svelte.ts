// Whether the finder is open: the top bar's 🔍 and Ctrl+K open it, and so does a board's "📌 Pin" (step 6.3).
// "+ Link entry" on a note (step 6.8) opens it to pick an entry: `linkTo` is the note; `show` opens an
// entry right away (a linked entry tapped on a note).
// "📎" on a board card (step 8.5) opens it to pick an entry to attach: `attachTo` is that card.
export const finder = $state<{ open: boolean; linkTo?: string; show?: string; attachTo?: { boardId: string; cardId: string; title: string } }>({ open: false })
