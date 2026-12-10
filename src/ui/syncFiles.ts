// Stamps in files and the smoother file exchange (Phase 11.2–11.3):
//   - every character, campaign and steading file written carries the records' stamps, so the other
//     side's import merges instead of replacing;
//   - "Send to GM" (a player) and "Send to players" (the GM) share a sync file through the phone's share
//     sheet (a download where the browser can't share files). After the first send it holds only what
//     changed since the last one (a whole record each: a character, the steading);
//   - the players' version holds nothing GM-only: the campaign's name and steading (without the
//     improvements the GM hid), every character (players see each other's sheets, view only), and the
//     custom entries they use as a player gets them (forPlayer). Never boards, the fight or notes.
// The file format is in core/syncFile.ts; merging in ui/merging.svelte.ts.
import { forPlayer } from '../core/exports'
import { customEntriesUsed } from '../core/libraryEntries'
import { changedSince, makeStamp, newestStamp, stampsAt, stampsBelow, type Stamped } from '../core/merge'
import { readSteadingFileWithSync } from '../core/steading'
import { baseStampOf } from '../core/syncState'
import { steadings } from './steadings.svelte'
import type { Campaign, CampaignRole, Character, Entry } from '../core/model'
import { campaignPart, campaignPartsForPlayers, campaignPartsFromPlayer, infoOf, makeSyncFile, otherContent, readSyncFile, SyncFileError, type FileSync, type SyncEntry, type SyncFile, type Writer } from '../core/syncFile'
import { syncKey, type SyncState } from '../core/syncState'
import { exportFileName } from '../core/characterFile'
import { getEntry } from '../content/library'
import { listCharacters, loadCharacter } from '../storage/characterStore'
import { loadCampaign } from '../storage/campaignStore'
import { saveLibraryEntry } from '../storage/libraryStore'
import { loadSyncState, markSent, refreshCampaignStamps, refreshStamps } from '../storage/syncStore'
import { nowText } from '../core/ids'
import { t } from '../texts/texts'
import { download } from './characterFiles'
import { database } from './database'
import { changedEntries, entriesToTakeIn, showTakenEntries } from './libraryFiles'
import { findDeleted, mergeInto, mergeTables, newSummary, restoreKeys, showMergeNotice, takeName, type DeletedInFile, type MergeSummary } from './merging.svelte'
import { announceChange } from './otherTabs'

export const appVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'
export const contentVersion = typeof __CONTENT_VERSION__ !== 'undefined' ? __CONTENT_VERSION__ : 'dev'

/** Who writes a file from a campaign of this role. */
export const writerFor = (role: CampaignRole): Writer => ({ device: database.clock.device, role: role === 'run' ? 'gm' : 'player' })

/** The `sync` part of a file for some stamped records. */
export function fileSyncOf(role: CampaignRole, records: Record<string, Stamped<unknown>>): FileSync {
  return { writer: writerFor(role), appVersion, contentVersion, records: Object.fromEntries(Object.entries(records).map(([key, stamped]) => [key, infoOf(stamped)])) }
}

/** The steading's stamps out of its campaign's, for the steading file. */
export async function steadingSync(campaignId: string): Promise<FileSync | undefined> {
  const stamped = await refreshStamps(database, 'campaign', campaignId)
  if (!stamped) return undefined
  return fileSyncOf(stamped.record.role, { steading: { record: undefined, stamps: stampsBelow(stamped.stamps, '/steading'), base: stamped.base, seen: stamped.seen } })
}

/**
 * Merges a steading file into a campaign's steading (Phase 11.2): for each value the newer one stays;
 * lines, residents and improvements merge one by one. Undefined when the text isn't a steading file.
 */
export async function mergeSteadingFile(campaignId: string, text: string): Promise<MergeSummary | undefined> {
  const read = readSteadingFileWithSync(text)
  if (!read) return undefined
  await steadings.flush(campaignId)
  const summary = newSummary()
  const info = read.sync?.records.steading
  const incoming = {
    record: { id: campaignId, steading: read.steading } as unknown as Campaign,
    stamps: info ? stampsAt(info.stamps, '/steading') : {},
    base: info?.base ?? baseStampOf({ updatedAt: read.exportedAt }),
    seen: info?.seen ?? {},
  }
  await database.transaction('rw', mergeTables(), async () => {
    await mergeInto('campaign', incoming, summary)
  })
  showMergeNotice(summary)
  announceChange('campaign', campaignId)
  await steadings.load(campaignId)
  return summary
}

// --- Send to GM / Send to players ---------------------------------------------------------------------

export type SendItem = { key: string; label: string; changed: boolean; entry: SyncEntry; stamp?: string }
export type SendPlan = { campaign: Campaign; to: 'gm' | 'players'; items: SendItem[]; library: Entry[]; lastSent?: string }

/** The players' steading leaves out the improvements the GM hid (and their stamps). */
export function forPlayers(entry: SyncEntry): SyncEntry {
  const record = { ...(entry.record as Campaign) }
  if (record.steading) {
    const steading = { ...record.steading } as Partial<NonNullable<Campaign['steading']>>
    delete steading.hiddenImprovements
    record.steading = steading as NonNullable<Campaign['steading']>
  }
  const stamps = Object.fromEntries(Object.entries(entry.stamps).filter(([path]) => !path.startsWith('/steading/hiddenImprovements')))
  return { ...entry, record, stamps }
}

/** What "Send to GM" / "Send to players" would send, and what changed since the last send. */
export async function planSend(campaignId: string): Promise<SendPlan | undefined> {
  const campaign = await loadCampaign(database, campaignId)
  if (!campaign) return undefined
  await refreshCampaignStamps(database, campaignId)
  const to = campaign.role === 'run' ? 'players' : 'gm'
  const stampedCampaign = (await refreshStamps(database, 'campaign', campaignId))!
  const items: SendItem[] = []
  const sentOf = (state: SyncState | undefined) => state?.sent?.[to]
  const campaignState = await loadSyncState(database, 'campaign', campaignId)
  let part = campaignPart(stampedCampaign, to === 'players' ? campaignPartsForPlayers : campaignPartsFromPlayer)
  if (to === 'players') part = forPlayers(part)
  if ((part.record as Campaign).steading || to === 'players') {
    items.push({ key: syncKey('campaign', campaignId), label: t('send.steading'), changed: changedSince(part.stamps, sentOf(campaignState)) || !sentOf(campaignState), entry: part, stamp: newestStamp(part.stamps) ?? part.base })
  }
  const characters = (await listCharacters(database, campaignId)).filter((c) => to === 'players' || !c.viewOnly)
  for (const character of characters) {
    const stamped = (await refreshStamps(database, 'character', character.id))!
    const state = await loadSyncState(database, 'character', character.id)
    items.push({
      key: syncKey('character', character.id),
      label: character.name || t('character.unnamed'),
      changed: !sentOf(state) || changedSince(stamped.stamps, sentOf(state)),
      entry: { type: 'character', record: stamped.record, ...infoOf(stamped) },
      stamp: newestStamp(stamped.stamps) ?? stamped.base,
    })
  }
  // The custom entries the characters use; for players as a player gets them (hidden parts left out
  // unless an arcanum is revealed on a character).
  const used = customEntriesUsed(characters, getEntry)
  const library = to === 'players' ? used.map((entry) => forPlayer(entry, characters.some((c) => c.inventory.some((i) => i.entryId === entry.id && i.revealed)))) : used
  const lastSent = [campaignState, ...(await Promise.all(characters.map((c) => loadSyncState(database, 'character', c.id))))].map(sentOf).filter((s): s is string => !!s).sort().at(-1)
  return { campaign, to, items, library, lastSent }
}

/** The file's text for what is sent. */
export function sendFileText(plan: SendPlan, onlyChanged: boolean): { text: string; items: SendItem[] } {
  const items = plan.items.filter((item) => !onlyChanged || item.changed)
  const text = makeSyncFile({
    appVersion,
    contentVersion,
    writer: writerFor(plan.campaign.role),
    writtenAt: nowText(),
    campaign: { id: plan.campaign.id, name: plan.campaign.name },
    for: plan.to,
    records: items.map((i) => i.entry),
    ...(plan.library.length ? { library: plan.library } : {}),
  })
  return { text, items }
}

/**
 * Sends: the phone's share sheet with the file (Web Share), or a download where the browser can't
 * share files (most PCs). What was sent is remembered, so the next send holds only what changed.
 */
export async function send(plan: SendPlan, onlyChanged: boolean): Promise<'shared' | 'downloaded' | 'cancelled' | 'nothing'> {
  const { text, items } = sendFileText(plan, onlyChanged)
  if (!items.length) return 'nothing'
  const base = exportFileName(plan.campaign.name).replace(/\.stonetop\.json$/, '')
  const fileName = `${base}.${plan.to === 'gm' ? 'to-gm' : 'to-players'}.json`
  let how: 'shared' | 'downloaded' = 'downloaded'
  const file = typeof File !== 'undefined' ? new File([text], fileName, { type: 'application/json' }) : undefined
  if (file && typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: fileName })
      how = 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      download(fileName, text)
    }
  } else download(fileName, text)
  for (const item of items) {
    const [type, ...id] = item.key.split(':')
    if (item.stamp) await markSent(database, type as 'character' | 'campaign', id.join(':'), plan.to, item.stamp)
  }
  return how
}

// --- Importing a sync file -----------------------------------------------------------------------------

export type SyncImport = {
  file: SyncFile
  /** The campaign here it goes into (by id, or the one holding its characters); undefined: ask or make one. */
  target?: Campaign
  /** Campaigns to choose from when it's unclear (a player's file at a GM with several campaigns). */
  choices: Campaign[]
  /** Characters already here (merged) and new ones (added; from the GM's file: view only). */
  merging: string[]
  adding: string[]
  /**
   * The file's characters (for "Which one is yours?" on a player's device, decided 2026-12-09): each
   * with whether it is here already and whether it is view only here.
   */
  characters: { id: string; name: string; here: boolean; viewOnly: boolean; deleted?: boolean }[]
  /** The one to suggest as yours: one of yours that is here and editable. */
  suggestedMine?: string
  /** The file was made with other book content (renamed ids are carried over; texts may differ). */
  otherContent: boolean
  /** Custom entries in the file that differ from the ones in your library (replaced only if ticked). */
  changedEntries: Entry[]
  /**
   * Records in the file deleted on this device (characters; the campaign when it would be made anew):
   * they stay deleted unless ticked (decided 2026-12-09, the user).
   */
  deleted: DeletedInFile[]
}

/** Reads a sync file and finds where it goes. */
export async function readSyncImport(text: string): Promise<SyncImport | { error: string }> {
  let file: SyncFile
  try {
    file = readSyncFile(text)
  } catch (error) {
    return { error: t(`syncFile.error.${error instanceof SyncFileError ? error.reason : 'damaged'}`) }
  }
  const merging: string[] = []
  const characters: SyncImport['characters'] = []
  let target = await loadCampaign(database, file.campaign.id)
  for (const entry of file.records) {
    if (entry.type !== 'character') continue
    const here = await loadCharacter(database, entry.record.id)
    const name = (here ?? (entry.record as Character)).name || t('character.unnamed')
    characters.push({ id: entry.record.id, name, here: !!here, viewOnly: !!here?.viewOnly })
    if (here) {
      merging.push(name)
      if (!target) target = await loadCampaign(database, here.campaignId)
    }
  }
  const suggestedMine = characters.find((c) => c.here && !c.viewOnly)?.id
  const wanted: CampaignRole = file.for === 'players' ? 'play' : 'run'
  const choices = target ? [] : (await database.campaigns.toArray()).filter((c) => c.role === wanted)
  // The campaign counts as deleted only where it would be made anew with the file's id.
  const campaignRecord = !target && !choices.length ? [{ type: 'campaign' as const, record: { id: file.campaign.id, name: file.campaign.name } as Campaign, label: file.campaign.name }] : []
  const deleted = await findDeleted([...campaignRecord, ...file.records.filter((e) => e.type === 'character').map((e) => ({ type: 'character' as const, record: e.record }))])
  const isDeleted = new Set(deleted.flatMap((d) => d.keys))
  return {
    file,
    target,
    choices,
    merging,
    adding: characters.filter((c) => !c.here && !isDeleted.has(syncKey('character', c.id))).map((c) => c.name),
    characters: characters.map((c) => ({ ...c, deleted: isDeleted.has(syncKey('character', c.id)) })),
    suggestedMine,
    otherContent: otherContent(contentVersion, file.contentVersion),
    changedEntries: changedEntries(file.library ?? []),
    deleted,
  }
}

/** Whether a read sync file asks "Which one is yours?" (the GM's file with characters in it). */
export const asksWhichIsMine = (read: SyncImport): boolean => read.file.for === 'players' && read.characters.length > 0

/**
 * Merges a read sync file into a campaign (the one found, the one chosen, or a new one): its
 * campaign part (the steading, for players also the name), its characters. All or nothing; then the
 * notice shows clashes and what the GM changed.
 * From the GM's file, `mine` is the player's answer to "Which one is yours?" (decided 2026-12-09, the
 * user; `null`: none of them): that one is editable on this device (one that was view only here
 * becomes editable); the others arriving new come in view only; ones already here stay as they are.
 * Without an answer (`undefined`), every new one comes in view only.
 */
export async function applySyncImport(read: SyncImport, chosenCampaignId?: string, options: { replaceEntries?: boolean; mine?: string | null; restore?: string[]; byStamps?: boolean; gmBy?: (stamp: string) => boolean; campaignParts?: readonly string[] } = {}): Promise<{ summary: MergeSummary; campaign: Campaign; stayedDeleted?: boolean }> {
  const { file } = read
  const summary = newSummary()
  const restore = restoreKeys(read.deleted, options.restore ?? [])
  let campaign = read.target ?? (chosenCampaignId ? await loadCampaign(database, chosenCampaignId) : undefined)
  const campaignKey = syncKey('campaign', file.campaign.id)
  if (!campaign && read.deleted.some((d) => d.key === campaignKey) && !restore.has(campaignKey)) {
    // The campaign was deleted here and stays deleted (decided 2026-12-09): nothing of the file comes in.
    summary.heldBack.push(file.campaign.name)
    return { summary, campaign: { id: file.campaign.id, name: file.campaign.name, role: 'play', createdAt: '', updatedAt: '' }, stayedDeleted: true }
  }
  const entries = entriesToTakeIn(file.library ?? [], options.replaceEntries ?? false)
  const viewOnly = new Set((await Promise.all(file.records.filter((e) => e.type === 'character').map((e) => loadCharacter(database, e.record.id)))).filter((c) => c?.viewOnly).map((c) => c!.id))
  await database.transaction('rw', mergeTables(), async () => {
    for (const entry of entries) await saveLibraryEntry(database, entry)
    if (!campaign) {
      const now = nowText()
      campaign = { id: file.campaign.id, name: file.campaign.name, role: file.for === 'players' ? 'play' : 'run', createdAt: now, updatedAt: now }
      await database.campaigns.put(campaign)
    }
    const target = campaign
    // The campaign's name always follows the GM's (decided 2026-12-09, the user): a player's rename is
    // overwritten by the next file from the GM. The envelope always holds the name, even when only the
    // changes were sent.
    let gmNameStamp = makeStamp(file.writtenAt || nowText(), file.writer.device)
    for (const entry of file.records) {
      if (entry.type === 'campaign') {
        // At the GM, the players' file brings only what players may change (the steading, Phase 13).
        const part = options.campaignParts ? campaignPart({ record: entry.record as Campaign, stamps: entry.stamps, base: entry.base, seen: entry.seen }, options.campaignParts) : entry
        await mergeInto('campaign', { record: { ...(part.record as Campaign), id: target.id }, stamps: part.stamps, base: part.base, seen: part.seen }, summary)
        gmNameStamp = entry.stamps['/name'] ?? gmNameStamp
      } else if (entry.type === 'character') {
        const character = entry.record as Character
        const isMine = options.mine === character.id
        if (isMine && viewOnly.has(character.id)) {
          // Picked as yours: editable from now on (viewOnly isn't merged, it is this device's own).
          const here = await database.characters.get(character.id)
          if (here) {
            const { viewOnly: _viewOnly, ...rest } = here
            await database.characters.put(rest)
          }
          viewOnly.delete(character.id)
        }
        // Phase 13: in the players' file, the GM's changes are told apart by the device that made them.
        const gmNotice = target.role === 'play' && !viewOnly.has(character.id) ? (options.gmBy ?? file.writer.role === 'gm') : false
        await mergeInto('character', { record: character, stamps: entry.stamps, base: entry.base, seen: entry.seen }, summary, {
          gmNotice,
          restore: restore.has(syncKey('character', character.id)),
          byStamps: options.byStamps,
          prepareNew: (c) => ({ ...c, campaignId: target.id, lastTab: c.lastTab ?? 'sheet', ...(file.for === 'players' && target.role === 'play' && !isMine ? { viewOnly: true } : {}) }),
        })
      }
    }
    if (file.for === 'players' && (file.writer.role === 'gm' || options.gmBy) && target.role === 'play') await takeName(target.id, file.campaign.name, gmNameStamp, summary)
  })
  await showTakenEntries(entries)
  showMergeNotice(summary)
  announceChange('everything')
  return { summary, campaign: (await loadCampaign(database, campaign!.id)) ?? campaign! }
}
