// The Google Drive prototype (SYNC_CONCEPT.md 5.10 phase 3), behind the test page #/drive-test: each
// step settles one "to prove" point and writes a line to the log, which the user copies back to Claude.
//   - sign in, and renew the token with no window (with a tap, and on its own a minute later);
//   - create a test file in Drive, and the read, merge, write loop with the real merge engine;
//   - share it with another Google account, and that account picks it (Picker, setFileIds);
//   - the hidden app folder.
// The token is kept in memory only. The test file's id and this device's copy are device prefs.
// Nothing of the app's own data (campaigns, characters, notes) is read or sent.
import { emptyTest, lostAfterWrite, makeTestFile, readTestFile, syncRound, type DriveTestRecord } from '../core/driveTest'
import type { Stamped } from '../core/merge'
import { nowText } from '../core/ids'
import { createFolder, createJsonFile, DriveError, fileInfo, listAppData, readFile, shareFile, whoAmI, writeFile } from '../drive/driveApi'
import { GoogleAuthError, pickFile, pickerReady, requestToken, revokeToken, type GoogleToken } from '../drive/google'
import { redirectTokenKey, signInPageUrl, type RedirectResult } from '../drive/redirectSignIn'
import { database } from './database'
import { loadPref, savePref } from './devicePrefs'

const filePref = 'drive-test-file'
const copyPref = 'drive-test-copy'

/** A short name for this device in the test file ("Windows · Edge"). */
export function deviceLabel(agent = typeof navigator === 'undefined' ? '' : navigator.userAgent): string {
  const system = /iPhone|iPad/.test(agent) ? 'iOS' : /Android/.test(agent) ? 'Android' : /Windows/.test(agent) ? 'Windows' : /Mac/.test(agent) ? 'Mac' : /Linux/.test(agent) ? 'Linux' : '?'
  const browser = /Edg\//.test(agent) ? 'Edge' : /Firefox\//.test(agent) ? 'Firefox' : /Chrome\//.test(agent) ? 'Chrome' : /Safari\//.test(agent) ? 'Safari' : '?'
  const installed = typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches ? ' · app' : ''
  return `${system} · ${browser}${installed}`
}

/** Whether the page is open in another app's built-in browser (Discord, Instagram, an Android WebView): Google refuses to sign in there. */
export const inAppBrowser = (agent = typeof navigator === 'undefined' ? '' : navigator.userAgent): boolean => /; wv\)|Discord|FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok/.test(agent)

const time = () => new Date().toLocaleTimeString()

class DriveTest {
  token: GoogleToken | undefined = $state.raw()
  account: { name?: string; email?: string } | undefined = $state.raw()
  /** The test file: its id, and whether this device made it or joined it. */
  file: { id: string; link?: string; joined: boolean } | undefined = $state.raw(loadPref<{ id: string; link?: string; joined: boolean } | undefined>(filePref, undefined))
  copy: Stamped<DriveTestRecord> | undefined = $state.raw(loadPref<Stamped<DriveTestRecord> | undefined>(copyPref, undefined))
  log: string[] = $state([])
  busy = $state(false)
  /** A file must be picked before this account can open it. */
  needsPick = $state(false)
  autoRenewAt: number | undefined = $state()

  write(line: string): void {
    this.log = [`${time()} ${line}`, ...this.log].slice(0, 200)
  }

  /** Runs a step: one at a time, and every failure goes to the log in plain words. */
  async step(name: string, run: () => Promise<void>): Promise<void> {
    if (this.busy) return
    this.busy = true
    const start = performance.now()
    try {
      await run()
      this.write(`${name}: ok (${Math.round(performance.now() - start)} ms)`)
    } catch (error) {
      const reason = error instanceof DriveError ? `Drive ${error.status} ${error.reason}` : error instanceof GoogleAuthError ? `Google ${error.reason}` : String(error)
      this.write(`${name}: FAILED ${reason} (${Math.round(performance.now() - start)} ms)`)
    } finally {
      this.busy = false
    }
  }

  private took(token: GoogleToken, how: string): void {
    this.token = token
    const minutes = Math.round((token.expiresAt - Date.now()) / 60000)
    this.write(`${how}: token for ${minutes} min, scopes: ${token.scope.replace(/https:\/\/www.googleapis.com\/auth\//g, '')}`)
  }

  private async whoIsIt(): Promise<void> {
    const about = await whoAmI(this.token!.accessToken)
    this.account = { name: about.user?.displayName, email: about.user?.emailAddress }
    this.write(`signed in as ${this.account.email ?? '?'} on ${deviceLabel()}`)
  }

  signIn(): Promise<void> {
    return this.step('sign in', async () => {
      this.took(await requestToken(this.account?.email ? '' : 'select_account', this.account?.email), 'sign in')
      await this.whoIsIt()
    })
  }

  /** Signs in on Google's own page: the app leaves and comes back (./drive/redirectReturn.ts). */
  signInOnPage(): void {
    this.write('going to Google’s sign-in page')
    location.assign(signInPageUrl(location))
  }

  /** After coming back from Google's page: the token it brought (once). */
  pickUpReturn(): Promise<void> | undefined {
    const saved = sessionStorage.getItem(redirectTokenKey)
    if (!saved) return undefined
    sessionStorage.removeItem(redirectTokenKey)
    const result = JSON.parse(saved) as RedirectResult
    return this.step('sign in on Google’s page', async () => {
      if ('error' in result) throw new GoogleAuthError(result.error)
      this.took(result, 'sign in on page')
      await this.whoIsIt()
    })
  }

  /** A new token with no window (the hourly renewal, SYNC_CONCEPT.md 4.2 "to prove"). */
  renewQuietly(trigger: 'tap' | 'timer'): Promise<void> {
    return this.step(`renew without window (${trigger})`, async () => {
      this.took(await requestToken('none', this.account?.email), `renew (${trigger})`)
    })
  }

  /** Tries the quiet renewal on its own a minute from now (no tap: the case of an app left open). */
  renewLater(seconds = 60): void {
    this.autoRenewAt = Date.now() + seconds * 1000
    this.write(`quiet renewal scheduled in ${seconds} s (no tap)`)
    setTimeout(() => {
      this.autoRenewAt = undefined
      void this.renewQuietly('timer')
    }, seconds * 1000)
  }

  signOut(): Promise<void> {
    return this.step('sign out', async () => {
      if (this.token) await revokeToken(this.token.accessToken)
      this.token = undefined
      this.account = undefined
    })
  }

  /** A token that is still good for a minute: else a quiet renewal; else the user has to tap Sign in. */
  private async validToken(): Promise<string> {
    if (this.token && this.token.expiresAt - Date.now() > 60_000) return this.token.accessToken
    if (!this.account) throw new GoogleAuthError('not-signed-in')
    this.took(await requestToken('none', this.account.email), 'renew before a call')
    return this.token!.accessToken
  }

  private remember(file: { id: string; link?: string; joined: boolean } | undefined, copy: Stamped<DriveTestRecord> | undefined): void {
    this.file = file
    this.copy = copy
    savePref(filePref, file)
    savePref(copyPref, copy)
  }

  createFile(): Promise<void> {
    return this.step('create test file', async () => {
      const token = await this.validToken()
      const folder = await createFolder(token, 'Stonetop – Drive test')
      const first = syncRound(emptyTest(nowText()), undefined, database.clock.device, deviceLabel(), database.clock.tick()).next
      const made = await createJsonFile(token, 'drive-test.json', makeTestFile(first, nowText()), folder.id)
      this.remember({ id: made.id, link: made.webViewLink, joined: false }, first)
      this.write(`made folder ${folder.id} and file ${made.id}`)
    })
  }

  /** Opens the test file of an invite link (#/drive-test/<file id>). */
  join(fileId: string): void {
    if (this.file?.id === fileId) return
    this.remember({ id: fileId, joined: true }, undefined)
    this.write(`invite link for file ${fileId}`)
  }

  /** Read, merge, write, read again (SYNC_CONCEPT "Decided": direct writing). */
  syncNow(): Promise<void> {
    return this.step('sync', async () => {
      const file = this.file
      if (!file) throw new Error('no test file')
      const token = await this.validToken()
      let remote: Stamped<DriveTestRecord>
      try {
        remote = readTestFile(await readFile(token, file.id))
      } catch (error) {
        if (error instanceof DriveError && error.status === 404) {
          this.needsPick = true
          throw new Error('this account may not open the file yet: pick it first (or it was not shared with this account)')
        }
        throw error
      }
      this.needsPick = false
      const { next, taken } = syncRound(this.copy ?? emptyTest(nowText()), remote, database.clock.device, deviceLabel(), database.clock.tick())
      database.clock.observe(Object.values(remote.stamps))
      const written = await writeFile(token, file.id, makeTestFile(next, nowText()))
      const back = readTestFile(await readFile(token, file.id))
      const lost = lostAfterWrite(next, back, database.clock.device)
      this.remember({ ...file, link: written.webViewLink ?? file.link }, next)
      this.write(`read, merged ${taken} value(s) from Drive, wrote version ${written.version ?? '?'}; read back: ${lost.length ? `LOST ${lost.join(', ')}` : 'all mine there'}`)
    })
  }

  /** The Picker showing only the shared file: picking it lets this account open it. */
  pick(): Promise<void> {
    return this.step('pick shared file', async () => {
      if (!this.file) throw new Error('no test file')
      const token = await this.validToken()
      const picked = await pickFile(token, this.file.id, 'Stonetop – Drive test')
      if (!picked) throw new Error('cancelled')
      this.needsPick = false
      const info = await fileInfo(token, picked.id)
      this.write(`picked ${picked.id} (${info.name ?? '?'}), owner ${info.owners?.[0]?.emailAddress ?? '?'}`)
    })
  }

  share(email: string): Promise<void> {
    return this.step(`share with ${email}`, async () => {
      if (!this.file) throw new Error('no test file')
      await shareFile(await this.validToken(), this.file.id, email.trim(), 'writer')
    })
  }

  /** Writes a file into the hidden app folder and lists it back. */
  appFolder(): Promise<void> {
    return this.step('hidden app folder', async () => {
      const token = await this.validToken()
      await createJsonFile(token, `private-test-${Date.now()}.json`, JSON.stringify({ writtenAt: nowText(), device: deviceLabel() }), 'appDataFolder')
      const list = await listAppData(token)
      this.write(`hidden app folder holds ${list.files?.length ?? 0} file(s)`)
    })
  }

  /** Forgets the test file on this device (the file in Drive stays). */
  forget(): void {
    this.remember(undefined, undefined)
    this.needsPick = false
    this.write('forgot the test file on this device')
  }

  inviteLink(): string {
    return this.file ? `${location.origin}${location.pathname}#/drive-test/${encodeURIComponent(this.file.id)}` : ''
  }

  get canPick(): boolean {
    return pickerReady()
  }
}

export const driveTest = new DriveTest()
