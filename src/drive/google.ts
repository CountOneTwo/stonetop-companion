// Google's sign-in (Google Identity Services, token model) and Picker, loaded from Google at runtime
// (never bundled; SYNC_CONCEPT.md 6.6). The browser gets a short-lived access token (about 1 hour) and
// no refresh token. Whether a new one comes without any window is what the prototype measures
// (`prompt: 'none'`).
import { googleApiKey, googleAppId, googleClientId, googleScopes } from './googleConfig'

const gisUrl = 'https://accounts.google.com/gsi/client'
const gapiUrl = 'https://apis.google.com/js/api.js'

/* Just the parts of Google's scripts used here. */
type TokenResponse = { access_token?: string; expires_in?: number | string; scope?: string; error?: string; error_description?: string }
type TokenClient = { requestAccessToken(options?: { prompt?: string; login_hint?: string }): void }
type GoogleAccounts = {
  oauth2: {
    initTokenClient(config: { client_id: string; scope: string; callback: (response: TokenResponse) => void; error_callback?: (error: { type?: string; message?: string }) => void }): TokenClient
    revoke(token: string, done?: () => void): void
  }
}
type PickerDoc = { id: string; name?: string }
type PickerNamespace = {
  DocsView: new (viewId?: string) => { setFileIds(ids: string): unknown; setMode(mode: string): unknown; setIncludeFolders(on: boolean): unknown; setOwnedByMe(on: boolean): unknown; setMimeTypes(types: string): unknown; setQuery(query: string): unknown; setLabel(label: string): unknown }
  ViewId: { DOCS: string }
  DocsViewMode: { LIST: string }
  Action: { PICKED: string; CANCEL: string }
  PickerBuilder: new () => {
    setAppId(id: string): PickerBuilderChain
  }
}
type PickerBuilderChain = {
  setOAuthToken(token: string): PickerBuilderChain
  setDeveloperKey(key: string): PickerBuilderChain
  addView(view: unknown): PickerBuilderChain
  setCallback(callback: (data: { action: string; docs?: PickerDoc[] }) => void): PickerBuilderChain
  setTitle(title: string): PickerBuilderChain
  setOrigin(origin: string): PickerBuilderChain
  build(): { setVisible(on: boolean): void }
}
declare global {
  interface Window {
    google?: { accounts?: GoogleAccounts; picker?: PickerNamespace }
    gapi?: { load(name: string, callback: () => void): void }
  }
}

const loaded = new Map<string, Promise<void>>()

/** Loads one of Google's scripts once (offline: fails, and the caller says so). */
export function loadScript(url: string): Promise<void> {
  let promise = loaded.get(url)
  if (!promise) {
    promise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = url
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => {
        loaded.delete(url)
        reject(new Error(`Could not load ${url}`))
      }
      document.head.append(script)
    })
    loaded.set(url, promise)
  }
  return promise
}

/** An access token and when it runs out. */
export type GoogleToken = { accessToken: string; expiresAt: number; scope: string }

export class GoogleAuthError extends Error {
  constructor(readonly reason: string) {
    super(reason)
  }
}

let client: TokenClient | undefined
let pending: { resolve: (token: GoogleToken) => void; reject: (error: Error) => void } | undefined

async function tokenClient(): Promise<TokenClient> {
  await loadScript(gisUrl)
  const accounts = window.google?.accounts
  if (!accounts) throw new GoogleAuthError('script-missing')
  client ??= accounts.oauth2.initTokenClient({
    client_id: googleClientId,
    scope: googleScopes.join(' '),
    callback: (response) => {
      const waiting = pending
      pending = undefined
      if (!waiting) return
      if (response.error || !response.access_token) waiting.reject(new GoogleAuthError(response.error ?? 'no-token'))
      else waiting.resolve({ accessToken: response.access_token, expiresAt: Date.now() + Number(response.expires_in ?? 3600) * 1000, scope: response.scope ?? '' })
    },
    error_callback: (error) => {
      const waiting = pending
      pending = undefined
      waiting?.reject(new GoogleAuthError(error.type ?? 'unknown'))
    },
  })
  return client
}

/**
 * Asks Google for an access token. `prompt`: '' (a window only if needed), 'none' (never a window:
 * fails when one would be needed), 'consent' or 'select_account'. `hint`: the account to use.
 */
export async function requestToken(prompt: '' | 'none' | 'consent' | 'select_account', hint?: string): Promise<GoogleToken> {
  const tokens = await tokenClient()
  pending?.reject(new GoogleAuthError('superseded'))
  return new Promise<GoogleToken>((resolve, reject) => {
    pending = { resolve, reject }
    tokens.requestAccessToken({ prompt, ...(hint ? { login_hint: hint } : {}) })
  })
}

/** Signs out: the token is given back to Google. */
export async function revokeToken(token: string): Promise<void> {
  await loadScript(gisUrl)
  await new Promise<void>((resolve) => window.google?.accounts?.oauth2.revoke(token, () => resolve()) ?? resolve())
}

/** Whether the Picker can be used (it needs the API key). */
export const pickerReady = (): boolean => googleApiKey !== ''

/**
 * Opens Google's Picker showing exactly the given file (`setFileIds`): picking it gives this app access
 * to it (drive.file). The key to joining a campaign (SYNC_CONCEPT.md 4.2). Undefined when cancelled.
 */
export async function pickFile(token: string, fileId: string, title: string): Promise<PickerDoc | undefined> {
  if (!pickerReady()) throw new GoogleAuthError('no-api-key')
  await loadScript(gapiUrl)
  await new Promise<void>((resolve) => window.gapi!.load('picker', () => resolve()))
  const picker = window.google?.picker
  if (!picker) throw new GoogleAuthError('script-missing')
  return new Promise<PickerDoc | undefined>((resolve) => {
    const view = new picker.DocsView(picker.ViewId.DOCS)
    view.setFileIds(fileId)
    view.setMode(picker.DocsViewMode.LIST)
    // A second tab, in case Google's window can't show the file by its id (seen 2026-12-10: "no
    // documents"): the JSON files shared with this account.
    const shared = new picker.DocsView(picker.ViewId.DOCS)
    shared.setOwnedByMe(false)
    shared.setIncludeFolders(false)
    shared.setMimeTypes('application/json')
    shared.setMode(picker.DocsViewMode.LIST)
    new picker.PickerBuilder()
      .setAppId(googleAppId)
      .setOAuthToken(token)
      .setDeveloperKey(googleApiKey)
      .addView(view)
      .addView(shared)
      .setOrigin(window.location.origin)
      .setTitle(title)
      .setCallback((data) => {
        if (data.action === picker.Action.PICKED) resolve(data.docs?.[0])
        else if (data.action === picker.Action.CANCEL) resolve(undefined)
      })
      .build()
      .setVisible(true)
  })
}

/** Starts loading Google's sign-in script, so a tap that needs it opens Google's window at once. */
export function preloadGoogle(): void {
  void loadScript(gisUrl).catch(() => undefined)
}
