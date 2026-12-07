# Level audit (step 8.1, 2026-12-07)

The user asked to check every move of the nine playbooks and every insert against Book I: whether a move is tied to a level, another move, a playbook, a stat, or replaces a move, and whether the app warns when the moves taken don't fit the level. This is what was checked and what changed.

## What was checked

- **Every printed "(Requires …)" line** in Book I (89 lines; a 90th, "(Requires __)", is the book's blank example). Each one is in the rule data: level (`minimumLevel`), a move (`requires`), one of several moves (`requiresOneOf`), a stat (`requiresStat`), all marks of a move (`requiresAllMarks`), and "replaces" (`replaces`). All 89 match; nothing was missing.
- **How often a move can be taken**: the boxes in front of each move, checked on the rendered pages of all 18 playbook move pages (two per playbook).
- **Tracks and marks after moves** (○○○ or ☐☐☐ to mark): Chronicler of Stonetop, Piety, Conduit of Power, Prepare a Welcome, Front Line Leader, Stentorian, Silver Tongued, Safety First, Logbook, A Safe Place, Walk It Off, Never Gonna Keep Me Down, Up With People (two), Rites of the Land, Unstoppable, Anger Is a Gift.
- **Level-up text that names a level**: the Lightbearer's Invocations and the Blessed's Stock on even levels, Burn Brightly, and Potential for Greatness. These were already handled (`core/levelUp.ts`, `evenLevelExtras`).
- **The inserts** (Book I p. 141–153), checked on the rendered pages:
  - Crew: HP, armor, damage, tags ("group, a tag from your background, plus 2 more": pick 3), *exceptional* (requires Heroes to the Last), instinct, cost, Loyalty ○○○.
  - Animal Companion.
  - Initiates of Danu: five initiates with HP 6, 8, 6, 6 and 3, and Loyalty ○○○ each.
  - Invocations.
  - Ghost, Revenant and Thrall: Unstable requires Breakdown; Insatiable requires Strange Appetites; Poltergeist ○○○○; Favor ○○○.

  None of the inserts is tied to a level. Moves from other playbooks (Dabbler, Seasoned Warrior, Arts of War, Worldly, Versatile) give one move per box taken; the app already keeps those as "borrowed" moves under the move.

## What changed

| Where | Book I | Was | Now |
|---|---|---|---|
| Versatile (Would-be Hero) | p. 139: ☐☐☐☐ | taken up to 3 times | **up to 4 times** |
| Conduit of Power (Seeker) | p. 134: "mark 1 box here", ☐☐☐ | no boxes | **a track of 3 boxes** |

Both are fixed in the converter (`tools/converter/corrections.ts`: `moveTimes`, `moveMarks`), so a rerun of `npm run content:convert` keeps them.

## The move count on the sheet

Only warnings, as decided: nothing shows while all is fine.
- **Too many** (red, as before): more of the playbook's moves are taken than the level allows. The level allows the starting moves, plus the background's moves, plus one per level after the first. "Level 4 allows 6" is shown with the count.
- **Moves left** (new, quiet grey): "1 move left to pick at this level, from your playbook or an insert you've unlocked." The count is the playbook's moves plus moves picked from an insert as a level's move. It leaves out:
  - insert moves printed ticked (the follower moves, all Animal Companion moves);
  - Invocations, which come on even levels;
  - the consequences of the Ghost, the Revenant and the Thrall, which come when a move says so.

  It shows on the Moves tab and above the playbook's moves on the Playbook tab. It is not shown during guided creation, which has its own reminders.

**Not counted:** moves of a major arcanum taken as a level's move. A character who does that sees "1 move left" until the GM agrees; it's only a note.
