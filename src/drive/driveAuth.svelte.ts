// Being signed in to Google for Drive sync (Phase 12, docs/PHASE12_DRIVE_SYNC.md decisions 7 and the
// user's "Tap to reconnect"). Google gives an access token for about an hour and never renews it
// without a tap (prototype, SYNC_CONCEPT 5.10). So: the token is kept on this device for its hour
// (reopening the app within it needs no tap), then the app asks for one tap ("☁ Tap to reconnect").
// The Google address is kept to pre-select the account. Nothing else about the account is stored.
import { loadPref, savePref } from '../ui/devicePrefs'
import { whoAmI } from './driveApi'
import { requestToken, revokeToken, type GoogleToken } from './google'

const tokenKey = 'drive/token'
const accountKey = 'drive/account'
/** A token with less than this left counts as run out (a sync takes a few seconds). */
const margin = 60_000

/** Thrown when Drive needs a tap first (no token, or it ran out). */
export class ReconnectNeeded extends Error {
  constructor() {
    super('reconnect-needed')
  }
}

class DriveAuth {
  token: GoogleToken | undefined = $state.raw(loadPref<GoogleToken | undefined>(tokenKey, undefined))
  /** The Google address this device signed in with (kept after the token runs out). */
  account: string | undefined = $state(loadPref<string | undefined>(accountKey, undefined))
  /** Goes up when the token runs out, so what shows the state looks again. */
  private tick = $state(0)
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor() {
    this.watchExpiry()
  }

  /** Whether there is a token good for at least another minute. */
  get connected(): boolean {
    void this.tick
    return !!this.token && this.token.expiresAt - Date.now() > margin
  }

  /** Signed in before, but the token ran out: one tap renews it. */
  get needsReconnect(): boolean {
    return !!this.account && !this.connected
  }

  private watchExpiry(): void {
    clearTimeout(this.timer)
    if (!this.token || typeof window === 'undefined') return
    const wait = this.token.expiresAt - margin - Date.now()
    if (wait > 0) this.timer = setTimeout(() => this.tick++, Math.min(wait, 2 ** 31 - 1))
  }

  private keep(token: GoogleToken | undefined): void {
    this.token = token
    savePref(tokenKey, token)
    this.watchExpiry()
  }

  /**
   * Signs in or reconnects: must run from a tap (Google opens its window). Quietly for an account that
   * was used here before; asks which account otherwise.
   */
  async connect(): Promise<void> {
    const token = await requestToken(this.account ? '' : 'select_account', this.account)
    this.keep(token)
    if (!this.account) {
      const about = await whoAmI(token.accessToken)
      this.account = about.user?.emailAddress
      savePref(accountKey, this.account)
    }
  }

  /** The token for a Drive call; throws ReconnectNeeded when a tap is needed first. */
  accessToken(): string {
    if (!this.connected) throw new ReconnectNeeded()
    return this.token!.accessToken
  }

  /** Drive refused the token (401): it's of no use any more. */
  dropToken(): void {
    this.keep(undefined)
    this.tick++
  }

  /** Signs out on this device: the token goes back to Google; the account is forgotten. */
  async signOut(): Promise<void> {
    const token = this.token
    this.keep(undefined)
    this.account = undefined
    savePref(accountKey, undefined)
    if (token) await revokeToken(token.accessToken).catch(() => {})
  }
}

export const driveAuth = new DriveAuth()
