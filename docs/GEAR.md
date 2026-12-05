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

## 2. Inventory and load (decided 2026-12-05)
- Each item shows its name, tags and **use boxes** (◇) that can be ticked off.
- **What ◇ means in the book** (confirmed by the user 2026-12-05): ◇ printed **in front of an item** is its **load** (◇ = 1, ◇◇ = 2). ◇ printed after a word, such as "◇◇ uses" or a status, are **boxes to mark off**. A move's marks printed as "◇◇ | ◇" are separate rows (Up With People: 2 for you, 1 for the other person). The converter stores load as `load` on the option.
- Weapons can be marked **equipped** (at hand); equipped weapons and their tags show on the Sheet tab and in the GM's overview (`INTERFACE.md` B2).
- The app **adds up the load** of what the character carries.
- Before setting out, the player chooses the **load level** they go out with (the book has named levels, e.g. light / normal / heavy; exact names and limits from the Inventory insert). The chosen level is shown on the sheet.
- Going over the chosen level's limit shows a **warning** (warnings only, as in `RULE_CHECKS.md`).

## 3. Custom items (decided 2026-12-05)
- You can add your own entries **of any existing kind**: a plain item, a special possession, an arcanum, … A custom entry has exactly the same structure as a book entry of that kind (see `DATA_MODEL.md`), so the app shows and handles it the same way.
- Quick start: **"Copy and change"** on any book entry creates a custom entry from it.
- Custom entries live in your own **library** next to the book content, marked as custom, and can be exported/imported (e.g. the GM creates an arcanum and gives it to a player).

## 4. Arcana
- An arcanum has a fixed structure: name, minor/major, description, what it does, its own checkboxes and tracks, and (for many) secrets or conditions that unlock as it's used. The exact structure comes from Book II Appendix C/D when the content is imported.
- **Hidden parts** (decided 2026-12-05): the GM can hand over an arcanum with some parts hidden and reveal them later (`DATA_MODEL.md` 6).
