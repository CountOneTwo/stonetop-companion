// Files for others (step 6.6, decided 2026-12-06, the user):
//   - ⇩ Give to player: one entry as a library file. Hidden parts stay hidden (they are not in the file)
//     unless "Reveal before giving" is ticked; the player takes it into their library or straight onto
//     a character (an arcanum or item to their Gear).
//   - ⇩ Export campaign: everything of a campaign you run in one file (the campaign with its boards and
//     opponents, its characters, the GM's notes, the custom entries used); Import campaign on the start
//     screen asks before replacing a campaign with the same id. No player version yet (SYNC.md 2a).
// No saving or downloading here.
import { nowText } from './ids'
import { backupFileFormat } from './backup'
import { completeNote, isCampaign, isCharacter, isNote } from './records'
import { migrateCharacter } from './idMigration'
import { readSyncPart, syncFileFormat, type FileSync } from './syncFile'
import { linkedEntries } from './notes'
import { shownName } from './arcana'
import type { Block, Campaign, Character, Entry, Note } from './model'
import { customEntriesUsed, isCustomEntry, libraryFileFormat, libraryFileVersion } from './libraryEntries'

// --- Give to player ---------------------------------------------------------------------------------

/** The placeholder left where the hidden parts were: the player sees that something is hidden, not what. */
const hiddenPlaceholder = (): Block => ({ id: 'hidden', type: 'text', style: 'paragraph', text: { en: '…', de: '…' }, hidden: true })

/**
 * The entry as a player gets it. Revealed: everything shown (no part hidden any more). Not revealed: the
 * hidden parts are left out (one hidden placeholder says something is there) and a minor arcanum goes by
 * its unknown side's name. Never the GM's own working data (a monster's creation answers, a place's picks).
 * A book place (step 8.6) comes as the player's own copy ("place/given-…"): the book's place, GM-only
 * sections and all, is on every device, so only a copy can leave those out.
 */
export function forPlayer(entry: Entry, reveal: boolean): Entry {
  const copy: Entry = JSON.parse(JSON.stringify(entry))
  delete copy.making
  delete copy.picks
  const own: Entry = copy.kind === 'place' && copy.source.type === 'book' ? { ...copy, id: copy.id.replace(/^place\//, 'place/given-'), source: { type: 'custom' } } : copy
  if (reveal) return { ...own, blocks: own.blocks.map(({ hidden: _hidden, ...block }) => block as Block) }
  if (!own.blocks.some((b) => b.hidden)) return own
  const blocks = own.blocks.filter((b) => !b.hidden)
  return { ...own, name: shownName(entry, false), blocks: [...blocks, hiddenPlaceholder()] }
}

export type GiveFile = { format: typeof libraryFileFormat; version: number; exportedAt: string; entries: Entry[]; given: true; revealed: boolean }

/** The file's text for one entry given to a player (the library file format, one entry). */
export function makeGiveFile(entry: Entry, reveal: boolean): string {
  const file: GiveFile = { format: libraryFileFormat, version: libraryFileVersion, exportedAt: nowText(), entries: [forPlayer(entry, reveal)], given: true, revealed: reveal }
  return `${JSON.stringify(file, null, 2)}\n`
}

/** What a player can put straight onto a character: an arcanum or an item (to the Gear). */
export const goesOnCharacter = (entry: Entry): boolean => entry.kind === 'arcanum' || entry.kind === 'item'

// --- Campaign file ----------------------------------------------------------------------------------

export const campaignFileFormat = 'stonetop-companion/campaign'
export const campaignFileVersion = 1

export type CampaignFile = {
  format: typeof campaignFileFormat
  version: number
  exportedAt: string
  campaign: Campaign
  characters: Character[]
  /** The GM's notes of the campaign and the characters' own (all of this device's notes for it). */
  notes: Note[]
  /** The custom entries the campaign uses (characters, opponents, board cards, linked from notes). */
  library: Entry[]
  /** The records' stamps and who wrote the file (Phase 11.2): an import merges by them. Older files have none. */
  sync?: FileSync
}

/** The custom entries a campaign uses: its characters', its opponents' monsters, its board cards and their attachments, its notes' links. */
export function campaignEntriesUsed(campaign: Campaign, characters: Character[], notes: Note[], entryOf: (id: string) => Entry | undefined): Entry[] {
  const used = new Map(customEntriesUsed(characters, entryOf).map((e) => [e.id, e]))
  const ids = [
    ...(campaign.opponents ?? []).map((o) => o.entryId),
    ...(campaign.boards ?? []).flatMap((b) => b.cards.filter((c) => c.kind === 'entry').map((c) => c.ref)),
    ...(campaign.boards ?? []).flatMap((b) => b.cards.flatMap((c) => (c.attachments ?? []).map((a) => a.entryId))),
    ...notes.flatMap(linkedEntries),
  ]
  for (const id of ids) {
    const entry = id ? entryOf(id) : undefined
    if (entry?.source.type === 'custom') used.set(entry.id, entry)
  }
  return [...used.values()]
}

export function makeCampaignFile(campaign: Campaign, characters: Character[], notes: Note[], library: Entry[], sync?: FileSync): string {
  const file: CampaignFile = { format: campaignFileFormat, version: campaignFileVersion, exportedAt: nowText(), campaign, characters, notes, library, ...(sync ? { sync } : {}) }
  return `${JSON.stringify(file, null, 2)}\n`
}

export class CampaignFileError extends Error {
  constructor(readonly reason: 'not-json' | 'not-a-campaign-file' | 'newer-version' | 'damaged') {
    super(reason)
  }
}

/** Reads a campaign file; throws a CampaignFileError when it isn't one this app can read. */
export function readCampaignFile(text: string): Omit<CampaignFile, 'format' | 'version' | 'exportedAt'> & { exportedAt?: string } {
  let data: Partial<CampaignFile>
  try {
    data = JSON.parse(text)
  } catch {
    throw new CampaignFileError('not-json')
  }
  if (data?.format !== campaignFileFormat) throw new CampaignFileError('not-a-campaign-file')
  if (typeof data.version !== 'number' || data.version > campaignFileVersion) throw new CampaignFileError('newer-version')
  const campaign = data.campaign
  // Every record is checked before anything is saved: a damaged file is refused as a whole (review finding 9).
  if (!isCampaign(campaign) || !Array.isArray(data.characters) || !data.characters.every(isCharacter)) throw new CampaignFileError('damaged')
  const notes = data.notes === undefined ? [] : data.notes
  if (!Array.isArray(notes) || !notes.every(isNote)) throw new CampaignFileError('damaged')
  return {
    campaign,
    // Everything joins this campaign, whatever the file says.
    characters: data.characters.map((c) => ({ ...migrateCharacter(c).character, campaignId: campaign.id })),
    notes: notes.map((n) => ({ ...completeNote(n), campaignId: campaign.id })),
    library: (Array.isArray(data.library) ? data.library : []).filter(isCustomEntry),
    sync: readSyncPart(data.sync),
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : undefined,
  }
}

/** Which kind of file a text is, by its format line (the start screen's one Import button reads all three). */
export function fileKind(text: string): 'characters' | 'library' | 'campaign' | 'backup' | 'sync' | undefined {
  try {
    const format = (JSON.parse(text) as { format?: string })?.format
    if (format === 'stonetop-companion/characters') return 'characters'
    if (format === libraryFileFormat) return 'library'
    if (format === campaignFileFormat) return 'campaign'
    if (format === backupFileFormat) return 'backup'
    if (format === syncFileFormat) return 'sync'
  } catch {
    // not JSON: the importers say so
  }
  return undefined
}
