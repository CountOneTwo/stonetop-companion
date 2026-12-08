// Boxes the arcana print that the converter didn't make tickable (checked against Book II, Appendices C
// and D, 2026-12-06; the user asked how the Red Scepter's charges relate to its marks). Runs after the
// German is added, as it cuts the boxes out of texts in both languages and names each new track by hand.
//   - generic: "(Loyalty ◇◇◇)" in a spirit's or servant's Cost → a Loyalty track under it;
//     "hours: ◇◇◇◇◇", "Souls (max CON): ◇◇◇" → a track; "◇ youthful, ◇ mature, ◇ elderly" (also when read as an item) → a track named
//     after its steps; "(◇◇◇… uses, …)" in an item's tags → a Uses track under the item;
//   - by hand (`boxFixes`): what the book prints as icons the extraction lost (the Red Scepter's 3 blood
//     drops of Charge, the Redwood Effigy's Conduit), and holds whose boxes stood in the text
//     ("◇◇◇ When you wield the Blood-quenched Blade …" → Speed).
// Marks (MARK n) are something else: the progress that unlocks a major arcanum's mysteries.
// Every track of an arcanum or its moves is drawn as ○, as the book prints it (the extraction reads ○ as ◇;
// ◇ stays the shape of load; decided 2026-12-06, the user).
import type { Block, CheckboxBlock, Entry, LocalizedText, TrackBlock } from '../../src/core/model'

const glyphs = /\s*[◇○]+\s*/g
const strip = (text: string) => text.replace(glyphs, ' ').replace(/\s+([.,;:)])/g, '$1').replace(/\(\s+/g, '(').replace(/\s{2,}/g, ' ').trim()
const stripBoth = (t: LocalizedText): LocalizedText => ({ en: strip(t.en), ...(t.de ? { de: strip(t.de) } : {}) })
const count = (text: string) => (text.match(/[◇○]/g) ?? []).length

type Fix = {
  entry: string
  block: string
  /** A track to put after the block (before it with `before`). */
  track?: { id: string; en: string; de: string; maximum: number; before?: boolean }
  /** Cut the boxes out of the block's texts (results too). */
  strip?: boolean
  /** The block's text becomes a box to mark (Hand of Aals Sannan: "◇ Part of your look changes…"). */
  toCheckbox?: boolean
  /** The block is replaced by these (built from it). */
  replace?: (block: Block) => Block[]
  /** The results block gets its miss from this text block ("<b>On a 6-</b>, …"), which stays as printed. */
  missFrom?: string
}

export const boxFixes: Fix[] = [
  // The roll's line also holds the Acumen circles, which split the rule: its "On a 6-, …" (p. 546) is the miss (content audit 2026-12-08).
  { entry: 'arcanum/norubas-ice-sphere', block: 'rule-1/results', missFrom: 'text-12' },
  // Printed as 3 blood drops under "(to a maximum of 3):", lost in the extraction (p. 558).
  { entry: 'arcanum/red-scepter', block: 'text-4', track: { id: 'charge', en: 'Charge', de: 'Ladung', maximum: 3 } },
  // 3 drops under "hold 1 Conduit (max 1 Conduit, at least to start)"; Greater Conduit raises the max to 3 (p. 570).
  { entry: 'arcanum/redwood-effigy', block: 'text-3', track: { id: 'conduit', en: 'Conduit', de: 'Kanal', maximum: 3 } },
  { entry: 'arcanum/norubas-ice-sphere', block: 'rule-1/text-1', strip: true, track: { id: 'acumen', en: 'Acumen', de: 'Scharfsinn', maximum: 2 } },
  { entry: 'arcanum/norubas-ice-sphere', block: 'rule-1/results', strip: true },
  // The blood-rage is printed with three boxes (the other consequences one each), p. 553: it can be marked three times (checked 2026-12-07).
  // BATTERY prints a box after its name with a line (p. 575): ticked while the staff holds stored energy ("You cannot do this again until you use up the energy").
  { entry: 'move/azure-hand/battery', block: 'text-1', replace: (b) => [{ id: 'stored', type: 'track', label: { en: 'Energy stored', de: 'Energie gespeichert' }, style: 'boxes', maximum: 1, ...(b.hidden ? { hidden: true } : {}) }] },
  { entry: 'arcanum/blood-quenched-sword', block: 'consequence-1', replace: (b) => (b.type === 'checkbox' ? [{ ...b, timesTakeable: 3 }] : [b]) },
  // More consequences printed with 2 or 3 boxes (checked in the rendered pages of Book II, p. 541–575, 2026-12-07).
  { entry: 'arcanum/azure-hand', block: 'consequence-1', replace: (b) => (b.type === 'checkbox' ? [{ ...b, timesTakeable: 3 }] : [b]) },
  { entry: 'arcanum/demonhide-cloak', block: 'consequence-1', replace: (b) => (b.type === 'checkbox' ? [{ ...b, timesTakeable: 2 }] : [b]) },
  { entry: 'arcanum/demonhide-cloak', block: 'consequence-2', replace: (b) => (b.type === 'checkbox' ? [{ ...b, timesTakeable: 2 }] : [b]) },
  { entry: 'arcanum/hungering-maw-of-hlad', block: 'consequence-1', replace: (b) => (b.type === 'checkbox' ? [{ ...b, timesTakeable: 3 }] : [b]) },
  { entry: 'arcanum/ineffable-words', block: 'consequence-1', replace: (b) => (b.type === 'checkbox' ? [{ ...b, timesTakeable: 3 }] : [b]) },
  { entry: 'arcanum/ineffable-words', block: 'consequence-2', replace: (b) => (b.type === 'checkbox' ? [{ ...b, timesTakeable: 2 }] : [b]) },
  { entry: 'arcanum/ring-of-daagon', block: 'consequence-5', replace: (b) => (b.type === 'checkbox' ? [{ ...b, timesTakeable: 3 }] : [b]) },
  { entry: 'arcanum/staff-of-the-lidless-orb', block: 'consequence-7', replace: (b) => (b.type === 'checkbox' ? [{ ...b, timesTakeable: 3 }] : [b]) },
  { entry: 'arcanum/storm-markings', block: 'consequence-1', replace: (b) => (b.type === 'checkbox' ? [{ ...b, timesTakeable: 3 }] : [b]) },
  { entry: 'arcanum/storm-markings', block: 'consequence-2', replace: (b) => (b.type === 'checkbox' ? [{ ...b, timesTakeable: 2 }] : [b]) },
  { entry: 'arcanum/whispering-rocks', block: 'consequence-2', replace: (b) => (b.type === 'checkbox' ? [{ ...b, timesTakeable: 3 }] : [b]) },
  { entry: 'arcanum/blood-quenched-sword', block: 'consequence-5', strip: true, track: { id: 'sustenance', en: 'Sustenance', de: 'Sättigung', maximum: 3 } },
  { entry: 'move/blood-quenched-sword/a-flickering-flame', block: 'text-1', strip: true, track: { id: 'speed', en: 'Speed', de: 'Tempo', maximum: 3 } },
  { entry: 'move/demonhide-cloak/unholy-visage', block: 'text-1', strip: true, track: { id: 'guise', en: 'Guise', de: 'Maske', maximum: 3 } },
  { entry: 'move/norubas-ice-sphere/mindwalking', block: 'text-1', strip: true, track: { id: 'power', en: 'Power', de: 'Macht', maximum: 4 } },
  { entry: 'move/shield-of-the-wisent-witch/spirits-of-the-herd', block: 'text-4', strip: true, track: { id: 'might', en: 'Might', de: 'Stärke', maximum: 3 } },
  { entry: 'move/storm-markings/storms-fury', block: 'text-1', strip: true, track: { id: 'fury', en: 'Fury', de: 'Zorn', maximum: 4 } },
  { entry: 'arcanum/fear-of-the-flame', block: 'text-4', strip: true, track: { id: 'terror', en: 'Terror', de: 'Schrecken', maximum: 1, before: true } },
  // "Blaze: ◇ nil, ◇ 1d4, …": the Blaze track is already there; the line keeps the steps.
  { entry: 'arcanum/flaming-sword', block: 'text-3', strip: true },
  { entry: 'arcanum/hand-of-aals-sannan', block: 'text-5', toCheckbox: true },
  { entry: 'arcanum/hand-of-aals-sannan', block: 'text-6', toCheckbox: true },
  { entry: 'arcanum/hand-of-aals-sannan', block: 'text-7', toCheckbox: true },
  // "…you create a ◇ jar of magic butter (◇◇◇" + "◇◇ hours).": the jar's 5 hours.
  { entry: 'arcanum/revealing-light', block: 'text-3', replace: (b) => (b.type === 'text' ? [{ ...b, text: { en: b.text.en.replace(/\s*\(◇+\s*$/, ''), ...(b.text.de ? { de: b.text.de.replace(/\s*\(◇+\s*$/, '') } : {}) } }] : [b]) },
  { entry: 'arcanum/revealing-light', block: 'text-4', replace: (b) => [{ id: 'hours', type: 'track', label: { en: 'Magic butter, hours', de: 'Zauberbutter, Stunden' }, style: 'boxes', maximum: 5, ...(b.hidden ? { hidden: true } : {}) }] },
  // The bow's tags were read as text: "◇, far, …, ignores armor, ◇ plenty left, low ammo, all out ◇◇" (p. 532: ○ plenty left, ○ low ammo, ○ all out).
  {
    entry: 'arcanum/thunderbolt-bow',
    block: 'text-4',
    replace: (b) => {
      if (b.type !== 'text') return [b]
      const tags = (t: string) => strip(t.replace(/^◇,\s*/, '').replace(/,\s*◇.*$/, ''))
      const hidden = b.hidden ? { hidden: true } : {}
      return [
        { id: 'item-2', type: 'item', load: 1, details: { en: tags(b.text.en), ...(b.text.de ? { de: tags(b.text.de) } : {}) }, ...hidden },
        { id: 'ammo', type: 'track', label: { en: 'plenty left, low ammo, all out', de: 'reichlich übrig, wenig Munition, alles verbraucht' }, style: 'boxes', maximum: 3, ...hidden },
      ]
    },
  },
]

const loyalty = /\s*\((Loyalty|Loyalität):?\s*([◇○]+)\s*\)/
const lineTrack = /^([^◇○]{1,30}?):?\s*([◇○]+)$/
const steps = /^[◇○]\s*[^◇○]+(,\s*[◇○]\s*[^◇○]+)+$/

/** A block's own text: a text's, a box's label. */
function textOf(block: Block): LocalizedText | undefined {
  return block.type === 'text' ? block.text : block.type === 'checkbox' ? block.label : undefined
}
function withText(block: Block, text: LocalizedText): Block {
  return block.type === 'text' ? { ...block, text } : block.type === 'checkbox' ? { ...block, label: text } : block
}
const track = (id: string, label: LocalizedText, maximum: number, from: Block): TrackBlock => ({ id, type: 'track', label, style: 'boxes', maximum, ...(from.hidden ? { hidden: true } : {}) })

/** The generic rules, for one entry's blocks. */
function generic(blocks: Block[]): Block[] {
  return blocks.flatMap((block): Block[] => {
    const text = textOf(block)
    const plainEn = text?.en.replace(/<[^>]+>/g, '').trim() ?? ''
    const plainDe = text?.de?.replace(/<[^>]+>/g, '').trim() ?? ''
    if (text && loyalty.test(text.en)) {
      const max = count(loyalty.exec(text.en)![2])
      const cut = (t: string) => t.replace(loyalty, '').trim()
      return [withText(block, { en: cut(text.en), ...(text.de ? { de: cut(text.de) } : {}) }), track(`${block.id}/loyalty`, { en: 'Loyalty', de: 'Loyalität' }, max, block)]
    }
    if (block.type === 'text' && lineTrack.test(plainEn) && /^[a-z]|\(/.test(plainEn)) {
      // "hours: ◇◇◇◇◇", "Souls (max CON): ◇◇◇" (a capitalised "Readiness: ◇◇◇◇" is made a track when converting).
      const en = lineTrack.exec(plainEn)!
      const de = lineTrack.exec(plainDe)
      return [track(block.id.replace(/text-\d+$/, 'boxes'), { en: en[1].trim(), ...(de ? { de: de[1].trim() } : {}) }, count(en[2]), block)]
    }
    if (block.type === 'text' && steps.test(plainEn)) {
      // "◇ youthful, ◇ mature, ◇ elderly": one box per step, named after them (like the Silver Branch's).
      return [track(block.id.replace(/text-\d+$/, 'state'), stripBoth({ en: plainEn, ...(plainDe ? { de: plainDe } : {}) }), count(plainEn), block)]
    }
    if (block.type === 'item' && block.load === 1 && block.details && /^[^◇○,(]+(,\s*[◇○]\s*[^◇○,(]+)+$/.test(block.details.en)) {
      // "◇ youthful, ◇ mature, ◇ elderly" read as an item: its first box taken for a load ◇.
      return [track(block.id.replace(/^item/, 'state'), stripBoth(block.details), count(block.details.en) + 1, block)]
    }
    if (block.type === 'item' && block.details && /\([◇○]+ uses/.test(block.details.en)) {
      // "pouch of powdered cinnabar (◇◇◇◇◇◇◇◇◇◇◇◇ uses, Value 2)": the uses as a track under it.
      const max = count(/\(([◇○]+) uses/.exec(block.details.en)![1])
      const cut = (t: string) => t.replace(/\(([◇○]+)\s*(uses|Anwendungen),?\s*/, '(').replace(/\(\)/, '').trim()
      return [{ ...block, details: { en: cut(block.details.en), ...(block.details.de ? { de: cut(block.details.de) } : {}) } }, track(`${block.id}/uses`, { en: 'Uses', de: 'Anwendungen' }, max, block)]
    }
    return [block]
  })
}

/** Applies the fixes to the arcana and their moves; returns what it couldn't find (for the converter's flags). */
export function arcanumBoxes(entries: Entry[]): string[] {
  const missing: string[] = []
  const byId = new Map(entries.map((e) => [e.id, e]))
  for (const fix of boxFixes) {
    const entry = byId.get(fix.entry)
    const index = entry?.blocks.findIndex((b) => b.id === fix.block) ?? -1
    if (!entry || index < 0) {
      missing.push(`${fix.entry}#${fix.block}`)
      continue
    }
    let block = entry.blocks[index]
    if (fix.missFrom) {
      const source = entry.blocks.find((b) => b.id === fix.missFrom)
      if (block.type !== 'results' || source?.type !== 'text') {
        missing.push(`${fix.entry}#${fix.missFrom}`)
        continue
      }
      const cut = (s: string) => s.replace(/^<b>(On a|Bei) 6-<\/b>,?\s*/, '').replace(/^(\p{Ll})/u, (c) => c.toUpperCase())
      entry.blocks[index] = { ...block, miss: { en: cut(source.text.en), ...(source.text.de ? { de: cut(source.text.de) } : {}) } }
      continue
    }
    if (fix.replace) {
      entry.blocks.splice(index, 1, ...fix.replace(block))
      continue
    }
    if (fix.strip) {
      const text = textOf(block)
      if (text) block = withText(block, stripBoth(text))
      if (block.type === 'results') {
        const r = block
        block = { ...r, ...(r.strongHit ? { strongHit: stripBoth(r.strongHit) } : {}), ...(r.weakHit ? { weakHit: stripBoth(r.weakHit) } : {}), ...(r.miss ? { miss: stripBoth(r.miss) } : {}) }
      }
    }
    if (fix.toCheckbox) {
      const text = textOf(block)
      if (text) block = { id: block.id.replace(/^text/, 'box'), type: 'checkbox', label: stripBoth(text), ...(block.hidden ? { hidden: true } : {}) } satisfies CheckboxBlock
    }
    const added = fix.track && track(fix.track.id, { en: fix.track.en, de: fix.track.de }, fix.track.maximum, block)
    entry.blocks.splice(index, 1, ...(added ? (fix.track!.before ? [added, block] : [block, added]) : [block]))
  }
  for (const entry of entries) entry.blocks = generic(entry.blocks)
  const circles = (blocks: Block[]) => {
    for (const block of blocks) {
      if (block.type === 'track' && block.style === 'boxes') block.shape = 'circle'
      if (block.type === 'choice') for (const option of block.options) if (option.details) circles(option.details)
    }
  }
  for (const entry of entries) circles(entry.blocks)
  return missing
}
