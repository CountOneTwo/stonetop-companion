# Dice

> **Status:** Basics agreed 2026-12-05. Details below marked *(proposed)* still need confirming.

## 1. Rolling a stat
- **Tap a stat** (STR, DEX, INT, WIS, CON, CHA) → the app rolls **2d6 + stat**.
- The result shows the two dice, the modifier, the total and the **result band**:
  | Total | Band |
  |---|---|
  | 10+ | Strong hit |
  | 7–9 | Weak hit |
  | 6- | Miss |
- *(proposed)* On a miss, a "Mark XP" button right in the result, since a miss earns XP.

## 2. Advantage and disadvantage
Rules (Book I, player moves): advantage = roll an extra die and drop the lowest (3d6, keep the best two); disadvantage = extra die, drop the highest. If a roll has both, they **cancel out**. The result shows all three dice with the dropped one greyed out.

Two sources, handled separately (decided 2026-12-05):
| Source | Applies to | In the app |
|---|---|---|
| **Debilities** | Specific stats: *weakened* → STR, DEX; *dazed* → INT, WIS; *miserable* → CON, CHA (from the playbook's stat block) | Each debility checkbox sits **under the two stats it affects**; a ticked one colors that pair and gives those rolls disadvantage automatically |
| **Situational** (Aid, Interfere, a move, the GM's call) | One roll, whatever is rolled next | The **"Next roll" switch** (disadvantage / normal / advantage); resets to normal after the roll |

- Both combine by the rules: debility disadvantage + switch advantage → they cancel, and the result says why ("advantage and disadvantage cancel out").
- Moves that suspend debilities (e.g. Battle Joy) aren't tracked automatically; the player can set the switch to compensate. Decided 2026-12-05: the switch is enough, no extra toggle.

## 3. Damage dice
- The playbook's damage die is shown on the sheet; tapping it rolls it.
- *(proposed)* Small extras next to it: +1d4, +1d6 and "roll twice, keep best/worst" for tags such as *forceful*, if the book uses them. To check against the book.

## 4. Roll history
- A list of the last rolls (what was rolled, dice, total, band, time), newest first.
- *(open)* How many to keep, and whether the history goes into the exported character file (for the GM) or stays on the device.

## 5. Rolling from a move
See `MOVES.md` 3.
