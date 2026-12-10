// One round with the players' file (Phase 13, docs/PHASE13_PLAYERS_SYNC.md 3.2/3.3), for the GM and for
// a player alike:
//   1. look at the file's version, and at what this device would put in it (without reading the file);
//   2. neither changed since the last round: done (the usual case: one small request);
//   3. otherwise read the file, merge it in, build this device's version from it, and write it only if
//      it holds something the file lacks.
// Last writer wins between two devices writing at the same moment, as in Phase 12: the next round of
// the one that lost reads the other's file, merges it and writes again.
import { playersFingerprint, readPlayersFile, seatsOf, type PlayersFile } from '../core/playersFile'
import { fileInfo, readFile, writeFile } from '../drive/driveApi'
import { reloadEverywhere } from './otherTabs'
import { loadCampaign } from '../storage/campaignStore'
import { database } from './database'
import { applyPlayersFileAtGm, applyPlayersFileAtPlayer, gmPlayersFile, playerPlayersFile } from './playersSync'

/** What a device remembers of the players' file after a round. */
export type PlayersState = {
  version?: string
  local?: string
  syncedAt?: string
  /** At the GM: per character, when a player joined and their last change (from the last file read). */
  seats?: Record<string, { joinedAt?: string; changedAt?: string }>
}

export type PlayersRole = 'gm' | 'player'

/** An empty file: what a device builds from when it only wants its own part's fingerprint. */
const emptyFile = (campaignId: string): PlayersFile => ({
  format: 'stonetop-companion/sync',
  version: 1,
  appVersion: '',
  contentVersion: '',
  writer: { device: '', role: 'player' },
  writtenAt: '',
  campaign: { id: campaignId, name: '' },
  for: 'players',
  records: [],
  deleted: [],
  gmDevices: [],
  joined: [],
})

/** The fingerprint of what this device would put into the file, the file aside. */
export async function localPrint(role: PlayersRole, campaignId: string): Promise<string | undefined> {
  const built = role === 'gm' ? await gmPlayersFile(campaignId) : await playerPlayersFile(campaignId, emptyFile(campaignId))
  if (!built) return undefined
  // At the GM, who is invited counts too: Stop sharing drops that character's joined mark from the file.
  const invited = role === 'gm' ? Object.keys((await loadCampaign(database, campaignId))?.invites ?? {}).sort().join(',') : ''
  return `${playersFingerprint(built.file)}|${invited}`
}

export async function playersRound(token: string, role: PlayersRole, campaignId: string, fileId: string, state: PlayersState, drive = { fileInfo, readFile, writeFile }): Promise<PlayersState> {
  const info = await drive.fileInfo(token, fileId)
  const before = await localPrint(role, campaignId)
  if (before === undefined) throw new Error('campaign-gone')
  const now = new Date().toISOString()
  if (state.version && info.version === state.version && before === state.local) return { ...state, syncedAt: now }
  const text = await drive.readFile(token, fileId)
  const remote = readPlayersFile(text)
  if (role === 'gm' && remote.campaign.id !== campaignId) throw new Error('other-campaign')
  const { summary } = role === 'gm' ? { summary: await applyPlayersFileAtGm(text, campaignId) } : await applyPlayersFileAtPlayer(text, campaignId)
  if (summary.taken || summary.added || summary.restored) reloadEverywhere('everything')
  const built = role === 'gm' ? await gmPlayersFile(campaignId, remote) : await playerPlayersFile(campaignId, remote)
  if (!built) throw new Error('campaign-gone')
  let version = info.version
  if (playersFingerprint(built.file) !== playersFingerprint(remote)) version = (await drive.writeFile(token, fileId, built.text)).version
  return { version, local: await localPrint(role, campaignId), syncedAt: now, ...(role === 'gm' ? { seats: seatsOf(built.file) } : {}) }
}
