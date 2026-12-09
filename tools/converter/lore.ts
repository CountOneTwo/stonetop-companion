// Lore entries (9.6, decided 2026-12-08, OPEN_QUESTIONS 85 b, 98 c): the Book II chapters about the world
// that aren't places (the gods, peoples, the Lords, the powers and creatures) become entries of kind
// `lore`. They are read like places (places.ts convertPlace: headings, pick-or-roll tables, value rows,
// the chapter's monsters linked), then made lore: their own id, a group tag for the library, and no
// GM-only parts for now (nothing hidden).
import type { Entry } from '../../src/core/model'

/** The library's groups, by chapter. */
export const loreGroups: Record<string, 'gods' | 'peoples' | 'lords' | 'powers'> = {
  'gods-and-religion': 'gods', 'aratis-the-lawkeeper': 'gods', 'danu-the-earth-mother': 'gods', 'helior-the-daybringer': 'gods', 'tor-the-rain-maker': 'gods',
  'hillfolk': 'peoples', 'forest-folk': 'peoples', 'fae': 'peoples', 'the-makers': 'peoples', 'barrow-builders': 'peoples',
  'rime-lords': 'lords', 'stone-lords': 'lords', 'tempest-lords': 'lords', 'green-lords': 'lords', 'forge-lords': 'lords',
  'primordial-powers': 'powers', 'spirits-of-the-wild': 'powers', 'the-things-below': 'powers', 'death-and-the-undying': 'powers',
  'the-pale-hunter': 'powers', 'fomoraij': 'powers', 'crinwin': 'powers', 'the-crombil': 'powers',
}

/** A chapter read as a place, made a lore entry. */
export function asLore(place: Entry, name: string): Entry {
  return {
    ...place,
    id: `lore/${name}`,
    kind: 'lore',
    tags: ['lore', `lore/${loreGroups[name] ?? 'powers'}`],
    blocks: place.blocks.map(({ hidden: _hidden, ...block }) => block as typeof place.blocks[number]),
  }
}
