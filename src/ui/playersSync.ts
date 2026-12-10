// The players' file (Phase 13, core/playersFile.ts): what each side writes into it and how each side
// merges it in. Reuses "Send to players" (planSend: nothing GM-only) and the sync file import
// (applySyncImport: the name follows the GM, other players' sheets view only, the GM's changes with a
// notice), with deletions merged by stamps as in Phase 12.
//   - The GM writes the players' view of the campaign, the characters the GM deleted, and its device id.
//   - A player writes back what the file held, with their own steading and their characters merged in.
//     They never write deletions (a character a player deletes is gone on their device only), and the
//     GM's name and the campaign's other parts stay as the GM wrote them.
//   - At the GM, only what players may change comes in: characters and the steading.
import { customEntriesUsed } from '../core/libraryEntries'
import { mergeSeen, newerStamp, type Stamp } from '../core/merge'
import type { Campaign, Character, Entry } from '../core/model'
import { campaignPart, campaignPartsFromPlayer, infoOf, SyncFileError, type SyncEntry } from '../core/syncFile'
import { syncKey } from '../core/syncState'
import { nowText } from '../core/ids'
import { tombstonesToWrite } from '../core/driveCampaign'
import { byGm, campaignEntryOf, charactersOf, makePlayersFile, readPlayersFile, withGmDevice, withJoined, type PlayersFile } from '../core/playersFile'
import { getEntry } from '../content/library'
import { loadCampaign } from '../storage/campaignStore'
import { listCharacters } from '../storage/characterStore'
import { applyTombstone, localTombstones, refreshStamps } from '../storage/syncStore'
import { database } from './database'
import { mergeTables, type MergeSummary } from './merging.svelte'
import { appVersion, applySyncImport, contentVersion, planSend, readSyncImport, writerFor } from './syncFiles'

export type BuiltPlayersFile = { text: string; file: PlayersFile }

/** The GM's version of the players' file: the players' view of the campaign (as Send to players). */
export async function gmPlayersFile(campaignId: string, remote?: PlayersFile): Promise<BuiltPlayersFile | undefined> {
  const plan = await planSend(campaignId)
  if (!plan || plan.to !== 'players') return undefined
  const records = plan.items.map((item) => item.entry)
  const written = new Set(records.map((e) => syncKey(e.type, e.record.id)))
  const local = (await localTombstones(database)).filter((t) => t.type === 'character')
  const deleted = tombstonesToWrite(remote ? remote.records.map((e) => syncKey(e.type, e.record.id)) : [], remote?.deleted ?? [], local, written)
  const file: Omit<PlayersFile, 'format' | 'version'> = {
    appVersion,
    contentVersion,
    writer: writerFor('run'),
    writtenAt: nowText(),
    campaign: { id: plan.campaign.id, name: plan.campaign.name },
    for: 'players',
    records,
    ...(plan.library.length ? { library: plan.library } : {}),
    deleted,
    gmDevices: withGmDevice(remote?.gmDevices ?? [], database.clock.device),
    // Joined marks only for characters still shared (Stop sharing drops them).
    joined: (remote?.joined ?? []).filter((m) => (plan.campaign as Campaign).invites?.[m.character]),
  }
  return { text: makePlayersFile(file), file: { format: 'stonetop-companion/sync', version: 1, ...file } as PlayersFile }
}

/**
 * A player's version: the file as read, with this device's steading and characters in it (the others'
 * characters it doesn't have stay as they were in the file).
 */
export async function playerPlayersFile(campaignId: string, remote: PlayersFile): Promise<BuiltPlayersFile | undefined> {
  const stamped = await refreshStamps(database, 'campaign', campaignId)
  if (!stamped) return undefined
  const records: SyncEntry[] = []
  const remoteCampaign = campaignEntryOf(remote)
  const steading = campaignPart(stamped, campaignPartsFromPlayer)
  const otherStamps = Object.fromEntries(Object.entries(remoteCampaign?.stamps ?? {}).filter(([path]) => !path.startsWith('/steading')))
  // The file's campaign id (a player who used files before may keep the campaign under another id here).
  const record = { ...((remoteCampaign?.record as unknown as Record<string, unknown>) ?? {}), id: remote.campaign.id } as Record<string, unknown>
  if ((steading.record as Campaign).steading) record.steading = (steading.record as Campaign).steading
  records.push({
    type: 'campaign',
    record: record as unknown as Campaign,
    stamps: { ...otherStamps, ...steading.stamps },
    base: (newerStamp(remoteCampaign?.base, steading.base) ?? steading.base) as Stamp,
    seen: mergeSeen(remoteCampaign?.seen ?? {}, steading.seen),
  })
  const characters = await listCharacters(database, campaignId)
  const here = new Set(characters.map((c) => c.id))
  for (const character of characters) {
    const s = await refreshStamps(database, 'character', character.id)
    if (s) records.push({ type: 'character', record: s.record, ...infoOf(s) })
  }
  for (const [id, entry] of charactersOf(remote)) if (!here.has(id)) records.push(entry)
  // The custom entries: the file's, with this player's own for their own characters.
  const own = customEntriesUsed(characters.filter((c: Character) => !c.viewOnly), getEntry)
  const library = new Map<string, Entry>((remote.library ?? []).map((e) => [e.id, e]))
  for (const entry of own) library.set(entry.id, entry)
  const file: Omit<PlayersFile, 'format' | 'version'> = {
    appVersion,
    contentVersion,
    writer: writerFor('play'),
    writtenAt: nowText(),
    campaign: remote.campaign,
    for: 'players',
    records,
    ...(library.size ? { library: [...library.values()] } : {}),
    deleted: remote.deleted,
    gmDevices: remote.gmDevices,
    // This device's mark for each character it plays (its own, editable ones).
    joined: withJoined(remote.joined, database.clock.device, characters.filter((c) => !c.viewOnly).map((c) => c.id), nowText()),
  }
  return { text: makePlayersFile(file), file: { format: 'stonetop-companion/sync', version: 1, ...file } as PlayersFile }
}

/** At the GM: the players' characters and steading merged in (nothing else of the campaign). */
export async function applyPlayersFileAtGm(text: string, campaignId: string): Promise<MergeSummary> {
  const read = await readSyncImport(text)
  if ('error' in read) throw new SyncFileError('damaged')
  const { summary } = await applySyncImport(read, campaignId, { byStamps: true, campaignParts: campaignPartsFromPlayer })
  return summary
}

/**
 * At a player: the file merged in (the name follows the GM; others' sheets view only; the GM's changes
 * to their own character with the notice), and the characters the GM deleted removed. `mine`: when
 * joining, the answer to "Which one is yours?". `restore`: when joining, a campaign or characters
 * deleted here come back (joining asks for them).
 */
export async function applyPlayersFileAtPlayer(text: string, campaignId: string | undefined, options: { mine?: string | null; restore?: boolean } = {}): Promise<{ summary: MergeSummary; campaign: Campaign; stayedDeleted?: boolean }> {
  const file = readPlayersFile(text)
  const read = await readSyncImport(text)
  if ('error' in read) throw new SyncFileError('damaged')
  const result = await applySyncImport(read, campaignId, {
    byStamps: true,
    gmBy: byGm(file.gmDevices),
    ...(options.mine !== undefined ? { mine: options.mine } : {}),
    ...(options.restore ? { restore: read.deleted.map((d) => d.key) } : {}),
  })
  if (!result.stayedDeleted && file.deleted.length) {
    await database.transaction('rw', mergeTables(), async () => {
      for (const t of file.deleted) {
        // Only characters of this campaign (never one the player has elsewhere).
        const here = await database.characters.get(t.id)
        if (here && here.campaignId !== result.campaign.id) continue
        await applyTombstone(database, 'character', t.id, t.stamp)
      }
    })
  }
  return { ...result, campaign: (await loadCampaign(database, result.campaign.id)) ?? result.campaign }
}
