# Dice

> **Status:** Basics agreed 2026-12-05; the open points decided by the user 2026-12-06; built in step 3.1.

## 1. Rolling a stat
- **Tap a stat** (STR, DEX, INT, WIS, CON, CHA) → the app rolls **2d6 + stat**.
- The result shows the two dice, the modifier, the total and the **result band**:
  | Total | Band |
  |---|---|
  | 10+ | Strong hit |
  | 7–9 | Weak hit |
  | 6- | Miss |
- On a miss, a **"Mark XP"** button right in the result, since a miss earns XP (decided 2026-12-06); tapping it again undoes it. XP is never marked by itself.

## 2. Advantage and disadvantage
Rules (Book I, player moves): advantage = roll an extra die and drop the lowest (3d6, keep the best two); disadvantage = extra die, drop the highest. If a roll has both, they **cancel out**. The result shows all three dice with the dropped one greyed out.

Two sources, handled separately (decided 2026-12-05):
| Source | Applies to | In the app |
|---|---|---|
| **Debilities** | Specific stats: *weakened* → STR, DEX; *dazed* → INT, WIS; *miserable* → CON, CHA (from the playbook's stat block) | Each debility checkbox sits **under the two stats it affects**; a ticked one colors that pair and gives those rolls disadvantage automatically |
| **Situational** (Aid, Interfere, a move, the GM's call) | One roll | **Asked before every roll** (since 2026-12-06): a small window with Disadvantage / Normal / Advantage, each rolling at once |

- **Changed again 2026-12-06 (the user): no switches; a window asks before each roll** (stat, move and damage rolls alike) whether advantage or disadvantage applies; each of its three buttons rolls at once, Normal has the focus (Enter rolls normally), Cancel/Escape rolls nothing. The window **opens centred on the spot tapped** (the user, 2026-12-06), moved inwards as far as needed to stay whole on the screen. A marked debility is said in the window (it already counts as disadvantage; advantage cancels it). Since each roll is asked on its own, a move's advantage can't carry into its damage roll. *Before:* ~~the switch stays as set~~ after a roll, until changed (people can keep track of it); the same for the extra damage picked. **Two switches, not one:** one under the stats for stat and move rolls, one on the damage card for damage rolls, because the book grants them separately (Aid gives advantage on a move roll; some moves give "advantage on your damage roll", pp. 111, 130, 230), so one shared switch would carry a move roll's advantage into the damage roll.
- Both combine by the rules: debility disadvantage + advantage chosen → they cancel, and the result says why ("advantage and disadvantage cancel out").
- Moves that suspend debilities (e.g. Battle Joy) aren't tracked automatically; the player picks Normal or Advantage in the window to compensate.

## 3. Damage dice
- The playbook's damage die is shown on the sheet. ~~Tapping it rolls it.~~ **Changed 2026-12-06 (the user found it fiddly): a damage card** on the Sheet tab with one big "Roll damage d10" button (it shows what will be added, e.g. "d10 +1 +1d6"), (advantage is asked when it's tapped), and the **extra damage this character can add, each named after where it comes from**: Clash's *strike hard and fast* (+1d6, everyone), every taken move that deals extra damage (Payback +1d4, Nemesis +1d6 …), a picked background (the Heavy's Blood-soaked Past +1d4)~~, and weapons carried with "+1 damage" in their tags~~. Tap the ones that apply, then roll; each picked one shows the book's sentence saying when it applies. "Other" (+1d4, +1d6, +1, +2) covers the GM's call or an arcanum. The result says what was added. **Layout changed 2026-12-06 (the user, from a sketch):** the roll button fills the left half of the card (die and extras in large type), the extra damage is a stack of finger-sized buttons on the right with "Other" under them, the book's sentence for a picked one goes under the card; on a phone the columns are about 45/55 and the names shorter ("Strike hard"). The same card appears in a move's roll result.
- **Weapon (decided 2026-12-06, the user found an "x piercing" bow missing on the damage roll):** before, weapons only showed up as a bonus when they had "+N damage", and piercing was never read, so a weapon's piercing never reached the roll. Now the weapons carried are listed on the card ~~as a **Weapon** row of their own~~ **in the list on the right, under the extra damage** (changed the same day, the user: a row below the roll button made less sense), each with its +damage and piercing ("Crossbow +1, 2 piercing"); tap the one the attack is made with (tap again to let go; it stays picked like the extras). Its +damage goes into the roll, its tags show under the card, and its **piercing is shown with the result** ("= 8 · 2 piercing", with a line saying the target's armor counts that much less) and in the history. "x piercing" takes x from the Prosperity ticked on the Inventory (at least 0); while none is ticked the card says so and no piercing goes into the result.
- Next to it, **+1d4** and **+1d6** to add to the next damage roll (decided 2026-12-06). **Advantage applies to damage too**: checked against the book (p. 230), advantage/disadvantage on damage rolls the main die twice and keeps the higher/lower, then any bonus dice are added.

## 4. Roll history
- A list of the last rolls (what was rolled, dice, total, band, time), newest first.
- **The last 50 rolls per character, on this device only**, not in the exported character file (decided 2026-12-06). Opened from the **📜 button in the top bar** on a character (next to the finder, added 2026-12-06, the user; it opens under the button) or from "Roll history" in the result card (the link under the stats was removed 2026-12-06 with the hint lines, at the user's request).

## 5. Rolling from a move
See `MOVES.md` 3.
