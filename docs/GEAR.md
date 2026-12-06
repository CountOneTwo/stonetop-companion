# Gear

> **Status:** Agreed in principle 2026-12-05. Exact item lists, tags and load rules are checked against the book when the content is imported (`CONTENT.md`).

## 1. Picking gear
- A picker shows the gear from the books, grouped by where it comes from:
  - the playbook's **special possessions** ("pick 2" etc., checked as in `RULE_CHECKS.md`)
  - the **general inventory** (the Inventory insert)
  - **arcana**: the minor and major arcana from Book II (decided 2026-12-05: included in v1)
  - **custom items** (section 3)
- Each item shows its name, tags, load and use boxes; tapping it shows the full text.
- Picking an item adds it to the character's inventory.
- **Every item of the general inventory is its own entry** (kind `item`, decided 2026-12-06): name, load, tags and use boxes, so the picker can add it. The Inventory insert's rules (load levels, Undefined, small items, the Prosperity row) stay a page to read.
- **Special possessions go into the inventory too** (decided 2026-12-06): picking one on the playbook adds it to the gear, with its load. Like any item, it counts toward the load only while the character carries it; possessions without ◇ (a goat herd, an herb garden) stay at home.

## 2. Inventory and load (decided 2026-12-05)
- Each item shows its name, tags and **use boxes** (◇) that can be ticked off.
- **What ◇ means in the book** (confirmed by the user 2026-12-05): ◇ printed **in front of an item** is its **load** (◇ = 1, ◇◇ = 2). ◇ printed after a word, such as "◇◇ uses" or a status, are **boxes to mark off**. A move's marks printed as "◇◇ | ◇" are separate rows (Up With People: 2 for you, 1 for the other person). The converter stores load as `load` on the option.
- **Three kinds of boxes on the Inventory insert** (seen on the printed page, 2026-12-06): ◇ is load; ○ are uses and ammo to mark off ("○○○ hours", "○ low ammo, ○ all out"); □ are small items, of which you mark 4+Prosperity when you Outfit. The insert also has lines to write your own items on (3 with ◇, 5 with ◇◇, and 8 small ones).
- **Weapons** (2026-12-06): everything carried with a range tag (hand, close, reach, near, far) or *thrown* in its tags, except lights (*area*, "lasts", "hours"). ~~Their own list on the Sheet tab.~~ **Changed 2026-12-06 (later):** marked ⚔ in the load card's list on the Sheet tab instead. Marking a weapon "equipped" (at hand) and the GM's overview (`INTERFACE.md` B2) still come in 5.1.
- **Range guide** (2026-12-06): the Sheet tab explains the range tags (hand < close < reach < near < far, Book I p. 21) as bands with a short description each and the character's weapons at each range.
- The app **adds up the load** of what the character carries.
- ~~Before setting out, the player chooses the load level.~~ **Changed 2026-12-06: the load level follows from what is marked**, so nothing marked elsewhere is forgotten. Counted: every picked option with ◇ load in the playbook or an insert (special possessions, weapons of war, a Seeker's arcanum; a nested one counts when the player ticked it, even without its parent), each ◇ marked on an Inventory item, the Inventory's write-in lines, and Undefined ◇. Levels from the Inventory insert: light up to 3 ◇, normal 4–6, heavy 7–9; over 9 is shown as a warning. The Inventory's hand-picked "Load" row is not drawn. **Where (changed 2026-12-06, later):** the **load card** (total, level in the book's words, "What you carry") is on the **Sheet tab**, where you look during play; each thing's uses, ammo or hours (○) can be ticked off right there, the same boxes as on the Gear tab. ~~The Gear tab shows only the total and the level.~~ **Changed 2026-12-06:** the same full card is also on top of the Gear tab, where things are picked. **Prosperity on the card** (2026-12-06): the card shows the Prosperity ticked on the Inventory in plain words (changed 2026-12-06 from the book's shorthand): "+2, weapons marked “x piercing” have 2 piercing", "+0, no effect on your gear", "-1, your gear is crude (rough and poorly made; no effect on rolls, but it shows in the story)" in red (crude is a story cue, Book I p. 21); or that none is ticked yet; in the list, "x piercing" shows the number (x = Prosperity, at least 0). **Uses that follow the Prosperity** (decided 2026-12-06, the user): Supplies, More supplies and Even more supplies have 4+Prosperity uses, so their row of ○ has that many boxes (3 at -1 up to 7 at +3) and the tags say the number ("4+Prosperity = 6 uses"); the Crew's supplies have 4+Prosperity for each of its six. While no Prosperity is ticked, the book's printed 6 (36 for the Crew) are shown. **In sentences too** (decided 2026-12-06, the user): wherever book text on a character says "4+Prosperity" (Outfit: the small items to mark; Recover: the HP regained), the sum follows it, "4+Prosperity (= 6)".
- Options the book prints ticked ("Pick 2, in addition to your composite bow") count as carried and are added to the pick count.
- Small items (□) can be ticked; they are carried without load.
- **Have What You Need** (2026-12-06): marking an Inventory item while Undefined ◇ (or □ for small items) are left offers to take them from there; "Take it" moves the marks, so the load stays the same.
- **Boxes look as in the book** (2026-12-06): uses, ammo and hours are ○ (marking them changes no load), small items □, load ◇. The Inventory's items are **compact rows** (◇ first, then name, tags, uses on the same line), in parallel columns where there is room; small items in narrower columns (2 on a phone). **Groups with headings** (2026-12-06, later): the book prints the items in groups by kind, set apart by space, without headings, and A–Z only within some groups. The app gives each group a heading of its own wording: Supplies, Food & sleep, Clothes & travel, Light & fire, Tools & weapons: hand, Tools & weapons: close, Spears, Ranged, Armor & warmth; small items: Weapons, Light & fire, Handy things, Odds & ends.
- **Followers' gear** (2026-12-06, later): what the Crew carries (their insert's inventory) is theirs: it does not count toward the character's load, but adds up to the Crew's own load, shown on their card on the Sheet tab with its level and their weapons.
- **Ammo on the possessions** (2026-12-06, later): the Heavy's crossbow and the Marshal's and the Ranger's composite bow have their "○ low ammo, ○ all out" as boxes to tick (the extraction had lost the circles).

## 3. Custom items (decided 2026-12-05)
- You can add your own entries **of any existing kind**: a plain item, a special possession, an arcanum, … A custom entry has exactly the same structure as a book entry of that kind (see `DATA_MODEL.md`), so the app shows and handles it the same way.
- Quick start: **"Copy and change"** on any book entry creates a custom entry from it.
- Custom entries live in your own **library** next to the book content, marked as custom, and can be exported/imported (e.g. the GM creates an arcanum and gives it to a player).

## 4. Arcana
- An arcanum has a fixed structure: name, minor/major, description, what it does, its own checkboxes and tracks, and (for many) secrets or conditions that unlock as it's used. The exact structure comes from Book II Appendix C/D when the content is imported.
- **Hidden parts** (decided 2026-12-05): the GM can hand over an arcanum with some parts hidden and reveal them later (`DATA_MODEL.md` 7).
- **Two sides, the second hidden by default** (decided 2026-12-06). A minor arcanum shows its unknown side (what it looks like, its tags, "to unlock it, you must…" with boxes); its true name and powers are hidden. A major arcanum shows its front (what it looks like, its moves and marks); its mysteries (more moves, Consequences) are hidden. The GM reveals the hidden side once it is unlocked.
