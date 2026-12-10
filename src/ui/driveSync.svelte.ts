// Drive sync for the campaigns you run (Phase 12, docs/PHASE12_DRIVE_SYNC.md). Each linked campaign has
// one file in your Drive (core/driveCampaign.ts). A round: wait until nothing is still saving here →
// look at the file's version → if it changed, read it and merge it in (the campaign import without a
// window, deletions by stamps) → build the file from this device → write it only if this device has
// something the file lacks → remember the version. Rounds run 0.5 s after a change saved here, every 3 s
// while the app is visible, when it comes back to the front, and on "Sync now"; never while hidden.
// The link between a campaign and its file is this device's own (device prefs, decision 4).
import { CampaignFileError } from '../core/exports'
import { SyncFileError } from '../core/syncFile'
import { driveCampaignFileName, driveCampaignKind, driveFolderName, fingerprintOf, makeDriveCampaign, readDriveCampaign, recordKeysOf, tombstonesToWrite, type DriveTombstone } from '../core/driveCampaign'
import type { Campaign } from '../core/model'
import { createFolder, createJsonFile, deletePermission, DriveError, shareFile, fileInfo, findByAppProperty, readFile, setAppProperties, writeFile, type DriveFile } from '../drive/driveApi'
import { driveAuth, ReconnectNeeded } from '../drive/driveAuth.svelte'
import { GoogleAuthError } from '../drive/google'
import { loadCampaign } from '../storage/campaignStore'
import { applyTombstone, localTombstones } from '../storage/syncStore'
import { applyCampaignImport, campaignFileText, readCampaignImport } from './campaignFiles'
import { database } from './database'
import { loadPref, savePref } from './devicePrefs'
import { mergeTables } from './merging.svelte'
import { onLocalChange, reloadEverywhere } from './otherTabs'
import { hasPendingSaves } from './pendingSaves'
import { playersRound, type PlayersState } from './playersRound'
import { playersFileKind, playersFileName, readPlayersFile } from '../core/playersFile'
import { applyPlayersFileAtPlayer, gmPlayersFile } from './playersSync'
import { readSyncImport, type SyncImport } from './syncFiles'
import { saving } from './saveStatus.svelte'

/** A campaign's file in Drive, as this device knows it. */
export type DriveLink = {
  /**
   * gm (default): the campaign's own file (Phase 12), and the players' file when there is one; player:
   * a campaign you play, linked to the GM's players' file (Phase 13), which fileId then is.
   */
  kind?: 'gm' | 'player'
  fileId: string
  folderId?: string
  link?: string
  /** The file's Drive version after this device's last read or write, and what it held then. */
  version?: string
  fingerprint?: string
  /** The records the file held then (to know which deletions concern it), and its tombstones. */
  keys?: string[]
  deleted?: DriveTombstone[]
  syncedAt?: string
  /** The players' file after this device's last round with it (Phase 13). */
  players?: PlayersState
}

/** What the chip shows. */
export type DriveStatus =
  | { state: 'synced'; at?: string }
  | { state: 'syncing' }
  | { state: 'waiting'; reason: string }
  | { state: 'reconnect' }
  | { state: 'problem'; reason: string }
  | { state: 'update' }
  /** A player's campaign whose players' file the GM stopped sharing with them (Phase 13.5). */
  | { state: 'unshared' }

const linkKey = (campaignId: string) => `drive-link/${campaignId}`
const indexKey = 'drive/linked'
const afterChange = 500
const checkEvery = 3_000

class DriveSync {
  /** The campaigns linked on this device. */
  linked: string[] = $state(loadPref<string[]>(indexKey, []))
  status: Record<string, DriveStatus> = $state({})
  private running = new Set<string>()
  private again = new Set<string>()
  private soon: ReturnType<typeof setTimeout> | undefined
  private started = false

  linkOf(campaignId: string): DriveLink | undefined {
    return this.linked.includes(campaignId) ? loadPref<DriveLink | undefined>(linkKey(campaignId), undefined) : undefined
  }

  /** At the GM: whether a player joined with the character, and their last change (Phase 13). */
  seatOf(campaignId: string, characterId: string): { joinedAt?: string; changedAt?: string } | undefined {
    void this.status[campaignId] // read again after every round
    return this.linkOf(campaignId)?.players?.seats?.[characterId]
  }

  statusOf(campaignId: string): DriveStatus | undefined {
    if (!this.linked.includes(campaignId)) return undefined
    const status = this.status[campaignId]
    if (driveAuth.needsReconnect || (!driveAuth.connected && !driveAuth.account)) return { state: 'reconnect' }
    return status ?? { state: 'synced', at: this.linkOf(campaignId)?.syncedAt }
  }

  private setLink(campaignId: string, link: DriveLink | undefined): void {
    savePref(linkKey(campaignId), link)
    const next = link ? [...new Set([...this.linked, campaignId])] : this.linked.filter((id) => id !== campaignId)
    if (next.length !== this.linked.length) {
      this.linked = next
      savePref(indexKey, next)
    }
  }

  /** Starts the schedule (once, from main.ts). */
  start(): void {
    if (this.started || typeof window === 'undefined') return
    this.started = true
    onLocalChange(() => this.syncSoon())
    setInterval(() => {
      if (document.visibilityState === 'visible') this.syncAll(true)
    }, checkEvery)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.syncAll(true)
    })
    window.addEventListener('online', () => this.syncAll())
    this.syncAll()
  }

  /** A round for every linked campaign a few seconds from now (after a change saved here). */
  syncSoon(): void {
    if (!this.linked.length) return
    clearTimeout(this.soon)
    this.soon = setTimeout(() => this.syncAll(), afterChange)
  }

  /** quiet: a background check, which keeps the chip on "Synced" instead of flashing "Syncing …". */
  syncAll(quiet = false): void {
    if (!driveAuth.connected) return
    for (const id of this.linked) void this.sync(id, quiet)
  }

  private async token(): Promise<string> {
    return driveAuth.accessToken()
  }

  /** Puts a failure into the chip's words; true when it was handled. */
  private failed(campaignId: string, error: unknown): void {
    // A player's file that can't be seen any more: the GM stopped sharing it (or deleted it).
    if (this.linkOf(campaignId)?.kind === 'player' && error instanceof DriveError && (error.status === 404 || (error.status === 403 && !/rate|limit/i.test(error.reason)))) this.status[campaignId] = { state: 'unshared' }
    else if (error instanceof ReconnectNeeded) this.status[campaignId] = { state: 'reconnect' }
    else if (error instanceof DriveError && error.status === 401) {
      driveAuth.dropToken()
      this.status[campaignId] = { state: 'reconnect' }
    } else if (error instanceof DriveError && error.status === 404) this.status[campaignId] = { state: 'problem', reason: 'file-gone' }
    else if (error instanceof DriveError && (error.status === 403 || error.status === 429 || error.status >= 500)) this.status[campaignId] = { state: 'waiting', reason: `drive-${error.status}` }
    else if (error instanceof CampaignFileError && error.reason === 'newer-version') this.status[campaignId] = { state: 'update' }
    else if (error instanceof CampaignFileError) this.status[campaignId] = { state: 'problem', reason: 'damaged' }
    else if (error instanceof SyncFileError) this.status[campaignId] = error.reason === 'newer-version' ? { state: 'update' } : { state: 'problem', reason: 'damaged' }
    else if (error instanceof GoogleAuthError) this.status[campaignId] = { state: 'reconnect' }
    else if (error instanceof TypeError || (typeof navigator !== 'undefined' && !navigator.onLine)) this.status[campaignId] = { state: 'waiting', reason: 'offline' }
    else {
      console.error(error)
      this.status[campaignId] = { state: 'problem', reason: String(error instanceof Error ? error.message : error) }
    }
  }

  /** One round for one campaign (a second call while it runs waits for the next round). */
  async sync(campaignId: string, quiet = false): Promise<void> {
    if (this.running.has(campaignId)) {
      this.again.add(campaignId)
      return
    }
    const link = this.linkOf(campaignId)
    if (!link) return
    // No longer shared: background checks stop; "Sync now" still tries.
    if (quiet && this.status[campaignId]?.state === 'unshared') return
    this.running.add(campaignId)
    try {
      const token = await this.token()
      if (!quiet || this.status[campaignId]?.state !== 'synced') this.status[campaignId] = { state: 'syncing' }
      await untilSaved()
      let next: DriveLink
      if (link.kind === 'player') {
        const players = await playersRound(token, 'player', campaignId, link.fileId, link.players ?? {})
        next = { ...link, players, syncedAt: players.syncedAt }
      } else {
        next = await syncRound(token, campaignId, link)
        // The players' file, once the GM invited someone (its id comes with the campaign, Phase 13).
        const playersFile = (await loadCampaign(database, campaignId))?.playersFile
        if (playersFile) next = { ...next, players: await playersRound(token, 'gm', campaignId, playersFile, next.players ?? {}) }
      }
      this.setLink(campaignId, next)
      this.status[campaignId] = { state: 'synced', at: next.syncedAt }
    } catch (error) {
      this.failed(campaignId, error)
    } finally {
      this.running.delete(campaignId)
      if (this.again.delete(campaignId)) void this.sync(campaignId)
    }
  }

  /** "☁ Sync with Google Drive" (from a tap): signs in if needed, makes the folder and file, links them. */
  async connect(campaignId: string): Promise<void> {
    if (!driveAuth.connected) await driveAuth.connect()
    const token = await this.token()
    const made = await campaignFileText(campaignId)
    if (!made) return
    this.status[campaignId] = { state: 'syncing' }
    try {
      const folder = await createFolder(token, driveFolderName(made.campaign.name))
      const deleted = tombstonesToWrite([], [], [], made.keys)
      const text = makeDriveCampaign(made.text, deleted)
      const file = await createJsonFile(token, driveCampaignFileName, text, folder.id, undefined, labels(made.campaign))
      this.setLink(campaignId, { fileId: file.id, folderId: folder.id, link: folder.id ? `https://drive.google.com/drive/folders/${folder.id}` : file.webViewLink, version: file.version, fingerprint: fingerprintOf(readDriveCampaign(text)), keys: [...made.keys], deleted, syncedAt: new Date().toISOString() })
      this.status[campaignId] = { state: 'synced', at: new Date().toISOString() }
    } catch (error) {
      this.failed(campaignId, error)
      throw error
    }
  }

  /** "Open a campaign from Drive": the campaign files this app made in your Drive (from a tap). */
  async listFiles(): Promise<DriveFile[]> {
    if (!driveAuth.connected) await driveAuth.connect()
    return findByAppProperty(await this.token(), 'stonetopKind', driveCampaignKind)
  }

  /**
   * Opens a campaign file from Drive on this device: imports it (merging if the campaign is here; one
   * deleted here comes back, since opening it is asked for), links it, and syncs once.
   */
  async open(file: DriveFile): Promise<Campaign | undefined> {
    const token = await this.token()
    const text = await readFile(token, file.id)
    const content = readDriveCampaign(text)
    const read = await readCampaignImport(text)
    if ('error' in read) throw new CampaignFileError('damaged')
    const { campaign } = await applyCampaignImport(read, [], { byStamps: true, restore: read.deleted.map((d) => d.key) })
    await applyTombstones(content.deleted)
    const info = await fileInfo(token, file.id)
    this.setLink(campaign.id, { fileId: file.id, folderId: info.parents?.[0], link: info.parents?.[0] ? `https://drive.google.com/drive/folders/${info.parents[0]}` : info.webViewLink, version: undefined, keys: recordKeysOf(content), deleted: content.deleted })
    reloadEverywhere('everything')
    await this.sync(campaign.id)
    return loadCampaign(database, campaign.id)
  }

  /**
   * "Invite" on a player card (Phase 13.3, from a tap): makes the players' file if there is none yet
   * (next to the campaign's own file), shares it with the address as "can edit" (Google emails them),
   * and remembers the invite on the campaign (GM-only). Returns the link to send the player.
   */
  async invite(campaignId: string, characterId: string, email: string): Promise<string> {
    if (!driveAuth.connected) await driveAuth.connect()
    if (!this.linkOf(campaignId)) await this.connect(campaignId)
    const link = this.linkOf(campaignId)
    const campaign = await loadCampaign(database, campaignId)
    if (!link || !campaign) throw new Error('not-linked')
    const token = await this.token()
    let fileId = campaign.playersFile
    if (!fileId) {
      const built = await gmPlayersFile(campaignId)
      if (!built) throw new Error('campaign-gone')
      const file = await createJsonFile(token, playersFileName, built.text, link.folderId, undefined, { stonetopKind: playersFileKind, campaignId, campaignName: campaign.name.slice(0, 100) })
      fileId = file.id
      await saveDriveFields(campaignId, { playersFile: fileId })
    }
    const permission = await shareFile(token, fileId, email.trim(), 'writer')
    const now = (await loadCampaign(database, campaignId))?.invites ?? {}
    await saveDriveFields(campaignId, { invites: { ...now, [characterId]: { email: email.trim(), permissionId: permission.id, at: new Date().toISOString() } } })
    void this.sync(campaignId)
    return joinLink(fileId, characterId)
  }

  /** "Stop sharing with them" (Phase 13.3): the address loses the players' file; the character stays. */
  async stopSharing(campaignId: string, characterId: string): Promise<void> {
    const campaign = await loadCampaign(database, campaignId)
    const invite = campaign?.invites?.[characterId]
    if (!campaign || !invite) return
    if (!driveAuth.connected) await driveAuth.connect()
    if (campaign.playersFile) {
      try {
        await deletePermission(await this.token(), campaign.playersFile, invite.permissionId)
      } catch (error) {
        if (!(error instanceof DriveError && error.status === 404)) throw error
      }
    }
    const rest = { ...campaign.invites }
    delete rest[characterId]
    await saveDriveFields(campaignId, { invites: rest })
  }

  /**
   * Joining (Phase 13.4): reads the players' file. Throws DriveError 404 when this account can't open it
   * (not picked in Google's window yet, or not the invited account).
   */
  async readForJoin(fileId: string): Promise<{ text: string; read: SyncImport }> {
    const text = await readFile(await this.token(), fileId)
    readPlayersFile(text)
    const read = await readSyncImport(text)
    if ('error' in read) throw new SyncFileError('damaged')
    return { text, read }
  }

  /** "Join": merges the file in (mine: the character picked as yours), links the campaign, syncs once. */
  async join(fileId: string, text: string, mine: string | null): Promise<Campaign> {
    const { campaign } = await applyPlayersFileAtPlayer(text, undefined, { mine, restore: true })
    const info = await fileInfo(await this.token(), fileId).catch(() => undefined)
    this.setLink(campaign.id, { kind: 'player', fileId, link: info?.webViewLink, players: {} })
    delete this.status[campaign.id]
    reloadEverywhere('everything')
    await this.sync(campaign.id)
    return campaign
  }

  /** "Stop syncing on this device": the link goes; the campaign here and the file in Drive stay. */
  unlink(campaignId: string): void {
    this.setLink(campaignId, undefined)
    delete this.status[campaignId]
  }
}

/** The file's private labels: what it is and which campaign (its name for "Open from Drive"). */
const labels = (campaign: Campaign): Record<string, string> => ({ stonetopKind: driveCampaignKind, campaignId: campaign.id, campaignName: campaign.name.slice(0, 100) })

/** The link a player opens to join (only ids: access comes from Drive's sharing). */
export function joinLink(fileId: string, characterId: string): string {
  const base = typeof location === 'undefined' ? '' : `${location.origin}${import.meta.env.BASE_URL}`
  return `${base}#/join/${fileId}/${characterId}`
}

/** Saves the campaign's Drive fields (stamped and announced like any change, so they sync). */
async function saveDriveFields(campaignId: string, fields: Pick<Campaign, 'playersFile'> | Pick<Campaign, 'invites'>): Promise<void> {
  await saving('campaign', () => database.campaigns.update(campaignId, { ...fields, updatedAt: new Date().toISOString() }), ['campaign', campaignId])
}

/** Waits (up to 20 s) until nothing typed or tapped here is still waiting to be saved. */
async function untilSaved(): Promise<void> {
  for (let i = 0; i < 40 && hasPendingSaves(); i++) await new Promise((r) => setTimeout(r, 500))
}

async function applyTombstones(deleted: DriveTombstone[]): Promise<number> {
  let count = 0
  await database.transaction('rw', mergeTables(), async () => {
    for (const t of deleted) if ((await applyTombstone(database, t.type, t.id, t.stamp)) === 'deleted') count++
  })
  return count
}

/** One round (the network and database parts; exported for tests with a fake Drive). */
export async function syncRound(token: string, campaignId: string, link: DriveLink, drive = { fileInfo, readFile, writeFile, setAppProperties }): Promise<DriveLink> {
  const info = await drive.fileInfo(token, link.fileId)
  let fileKeys = link.keys ?? []
  let fileDeleted = link.deleted ?? []
  let inDrive = link.fingerprint
  let version = link.version
  if (!link.version || info.version !== link.version) {
    const text = await drive.readFile(token, link.fileId)
    const content = readDriveCampaign(text)
    if (content.campaign.id !== campaignId) throw new Error('other-campaign')
    const read = await readCampaignImport(text)
    if ('error' in read) throw new CampaignFileError('damaged')
    const { summary, stayedDeleted } = await applyCampaignImport(read, [], { byStamps: true })
    if (stayedDeleted) throw new Error('campaign-deleted-here')
    const gone = await applyTombstones(content.deleted)
    if (summary.taken || summary.added || summary.restored || gone) reloadEverywhere('everything')
    fileKeys = recordKeysOf(content)
    fileDeleted = content.deleted
    inDrive = fingerprintOf(content)
    version = info.version
  }
  const made = await campaignFileText(campaignId)
  if (!made) throw new Error('campaign-gone')
  const deleted = tombstonesToWrite(fileKeys, fileDeleted, await localTombstones(database), made.keys)
  const text = makeDriveCampaign(made.text, deleted)
  const mine = readDriveCampaign(text)
  const fingerprint = fingerprintOf(mine)
  const now = new Date().toISOString()
  if (fingerprint === inDrive) return { ...link, version, fingerprint, keys: fileKeys, deleted: fileDeleted, syncedAt: now }
  const written = await drive.writeFile(token, link.fileId, text)
  if (info.appProperties?.campaignName !== made.campaign.name.slice(0, 100)) await drive.setAppProperties(token, link.fileId, labels(made.campaign)).catch(() => undefined)
  return { ...link, version: written.version, fingerprint, keys: recordKeysOf(mine), deleted, syncedAt: now }
}

export const driveSync = new DriveSync()
