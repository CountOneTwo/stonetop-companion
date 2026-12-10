// The few Google Drive v3 calls sync needs, as plain requests from the browser (no server of ours,
// no Google library). Every call takes the access token from ./google.ts. With `drive.file` they only
// reach files this app created or that were picked with it.
const api = 'https://www.googleapis.com/drive/v3'
const upload = 'https://www.googleapis.com/upload/drive/v3'

export class DriveError extends Error {
  constructor(
    readonly status: number,
    readonly reason: string,
  ) {
    super(`${status} ${reason}`)
  }
}

export type DriveFile = { id: string; name?: string; modifiedTime?: string; version?: string; webViewLink?: string; parents?: string[]; appProperties?: Record<string, string>; owners?: { emailAddress?: string; displayName?: string }[] }

type Fetch = typeof fetch

async function call<T>(token: string, url: string, init: RequestInit = {}, fetcher: Fetch = fetch): Promise<T> {
  const response = await fetcher(url, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.headers ?? {}) } })
  if (!response.ok) {
    let reason = response.statusText
    try {
      const body = (await response.json()) as { error?: { message?: string; errors?: { reason?: string }[] } }
      reason = body.error?.errors?.[0]?.reason ?? body.error?.message ?? reason
    } catch {
      // not JSON: keep the status text
    }
    throw new DriveError(response.status, reason)
  }
  const type = response.headers.get('content-type') ?? ''
  return (type.includes('application/json') ? response.json() : response.text()) as Promise<T>
}

const fileFields = 'id,name,modifiedTime,version,webViewLink,parents,appProperties,owners(emailAddress,displayName)'

/** Who is signed in. */
export const whoAmI = (token: string, fetcher?: Fetch) =>
  call<{ user?: { displayName?: string; emailAddress?: string } }>(token, `${api}/about?fields=user(displayName,emailAddress)`, {}, fetcher)

/** Makes a folder (in My Drive, or inside `parent`). */
export const createFolder = (token: string, name: string, parent?: string, fetcher?: Fetch) =>
  call<DriveFile>(token, `${api}/files?fields=${fileFields}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder', ...(parent ? { parents: [parent] } : {}) }) }, fetcher)

/**
 * Makes a JSON file with its content in one request. `parent` 'appDataFolder': the hidden app folder.
 * `appProperties`: private labels only this app sees (to find its files again).
 */
export function createJsonFile(token: string, name: string, text: string, parent?: string, fetcher?: Fetch, appProperties?: Record<string, string>): Promise<DriveFile> {
  const boundary = `stonetop-${Math.random().toString(36).slice(2)}`
  const metadata = { name, mimeType: 'application/json', ...(parent ? { parents: [parent] } : {}), ...(appProperties ? { appProperties } : {}) }
  const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${boundary}--`
  return call<DriveFile>(token, `${upload}/files?uploadType=multipart&fields=${fileFields}`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body }, fetcher)
}

/** Writes a file's content (the whole file). */
export const writeFile = (token: string, fileId: string, text: string, fetcher?: Fetch) =>
  call<DriveFile>(token, `${upload}/files/${encodeURIComponent(fileId)}?uploadType=media&fields=${fileFields}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: text }, fetcher)

/** Reads a file's content as text. */
export const readFile = (token: string, fileId: string, fetcher?: Fetch) => call<string | object>(token, `${api}/files/${encodeURIComponent(fileId)}?alt=media`, {}, fetcher).then((body) => (typeof body === 'string' ? body : JSON.stringify(body)))

/** A file's details (version goes up with every change). */
export const fileInfo = (token: string, fileId: string, fetcher?: Fetch) => call<DriveFile>(token, `${api}/files/${encodeURIComponent(fileId)}?fields=${fileFields}`, {}, fetcher)

/** Shares a file with a Google account (Google sends them an email). */
export const shareFile = (token: string, fileId: string, email: string, role: 'reader' | 'writer', fetcher?: Fetch) =>
  call<{ id: string }>(token, `${api}/files/${encodeURIComponent(fileId)}/permissions?sendNotificationEmail=true&fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'user', role, emailAddress: email }) }, fetcher)

/** Changes a file's labels (appProperties), e.g. the campaign name shown in "Open from Drive". */
export const setAppProperties = (token: string, fileId: string, appProperties: Record<string, string>, fetcher?: Fetch) =>
  call<DriveFile>(token, `${api}/files/${encodeURIComponent(fileId)}?fields=${fileFields}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ appProperties }) }, fetcher)

/** The app's files that carry a label (with `drive.file`: only files this app made or was given), not in the bin. */
export function findByAppProperty(token: string, key: string, value: string, fetcher?: Fetch): Promise<DriveFile[]> {
  const q = `appProperties has { key='${key.replace(/'/g, "\'")}' and value='${value.replace(/'/g, "\'")}' } and trashed=false`
  return call<{ files?: DriveFile[] }>(token, `${api}/files?q=${encodeURIComponent(q)}&orderBy=modifiedTime desc&pageSize=100&fields=files(${fileFields})`, {}, fetcher).then((r) => r.files ?? [])
}

/** The files in the hidden app folder. */
export const listAppData = (token: string, fetcher?: Fetch) => call<{ files?: DriveFile[] }>(token, `${api}/files?spaces=appDataFolder&fields=files(id,name,modifiedTime)`, {}, fetcher)

/** Takes a sharing away again (Phase 13: "Stop sharing with them"). */
export const deletePermission = (token: string, fileId: string, permissionId: string, fetcher?: Fetch) =>
  call<string>(token, `${api}/files/${encodeURIComponent(fileId)}/permissions/${encodeURIComponent(permissionId)}`, { method: 'DELETE' }, fetcher)
