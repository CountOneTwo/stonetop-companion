# Search

> **Status:** Proposal 2026-12-05; **the 🔍 finder is built (step 3.2b, 2026-12-06)**: everything in section 2 except notes, custom entries and the ⓘ (a tap opens the entry; picking from the finder comes with the places in section 1). Until now, search was only mentioned in single places (move reference, linking notes); this makes it one feature used everywhere.

## 1. One finder for everything
Because everything is an entry (`DATA_MODEL.md`), there is **one search, the "finder"**, reused wherever you add, pick, pin or link something:

| Where | Opens the finder… | Pre-set to |
|---|---|---|
| Gear tab → **+ Add gear** | to pick an item | gear and arcana (special possessions of your playbook first) |
| Character → **+ Add insert** | to pick an insert | inserts |
| GM board → **+ Pin** | to pin a card | everything (monsters, moves, notes, arcana, …) |
| Opponents panel → **+ Add** | to add an opponent | monsters |
| Note → **+ Link entry** | to link entries | everything |
| Moves tab, move reference | to filter the list | moves |
| **🔍 in the top bar** (Ctrl+K on PC) | to open any entry anywhere | everything |

## 2. How it behaves
- **Search as you type**: results update with every letter, matching **names, tags and text**. Names count most.
- **Forgiving**: small typos still find things ("almtaker" finds *Almtaker*, "battel joy" finds *Battle Joy*).
- **Both languages**: when the app is in German, a search also matches the English names, since the German text is machine-translated and might not use the word you expect.
- **Filter chips** on top to narrow by kind: Moves · Gear · Arcana · Monsters · Inserts · Notes · Custom. The pre-set from section 1 just ticks the right chips; you can change them.
- **Each result** shows its name, kind, book/custom mark (`INTERFACE.md` A0) and a short snippet of the matching text. Tap → picked/pinned/linked; a small ⓘ opens the full entry first.
- **Recently used** entries appear before you type anything.
- Works **offline**: the search runs on the device, over the book content plus your library and notes.

## 3. Open questions
- Should a search also find things *inside* characters (e.g. "which character has the Great axe?") for the GM? (Proposal: later.)
