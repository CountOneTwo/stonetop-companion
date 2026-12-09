// The Drive calls (src/drive/driveApi.ts) with a fake fetch: the requests they make and how a Drive
// error comes back.
import { describe, expect, it, vi } from 'vitest'
import { createJsonFile, DriveError, readFile, shareFile, writeFile } from '../../src/drive/driveApi'
import { googleAppId, googleScopes } from '../../src/drive/googleConfig'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

describe('Drive calls', () => {
  it('make a JSON file in one multipart request with the token', async () => {
    const fetcher = vi.fn(async () => json({ id: 'f1' }))
    expect(await createJsonFile('tok', 'drive-test.json', '{"a":1}', 'folder-1', fetcher)).toEqual({ id: 'f1' })
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toContain('/upload/drive/v3/files?uploadType=multipart')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok')
    expect(String(init.body)).toContain('"parents":["folder-1"]')
    expect(String(init.body)).toContain('{"a":1}')
  })

  it('write and read the content; JSON from Drive comes back as text', async () => {
    const fetcher = vi.fn(async () => json({ format: 'x' }))
    expect(await readFile('tok', 'f1', fetcher)).toBe('{"format":"x"}')
    await writeFile('tok', 'f1', '{}', fetcher)
    const [url, init] = fetcher.mock.calls[1] as unknown as [string, RequestInit]
    expect(url).toContain('/upload/drive/v3/files/f1?uploadType=media')
    expect(init.method).toBe('PATCH')
  })

  it('share as a user permission', async () => {
    const fetcher = vi.fn(async () => json({ id: 'p1' }))
    await shareFile('tok', 'f1', 'player@example.com', 'writer', fetcher)
    const [, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(JSON.parse(String(init.body))).toEqual({ type: 'user', role: 'writer', emailAddress: 'player@example.com' })
  })

  it("turn Drive's error into its status and reason", async () => {
    const fetcher = vi.fn(async () => json({ error: { message: 'File not found', errors: [{ reason: 'notFound' }] } }, 404))
    await expect(readFile('tok', 'nope', fetcher)).rejects.toEqual(new DriveError(404, 'notFound'))
  })
})

describe('the registration', () => {
  it('asks for exactly the two scopes on the consent screen', () => {
    expect(googleScopes.map((s) => s.split('/').at(-1))).toEqual(['drive.file', 'drive.appdata'])
    expect(googleAppId).toBe('703283111494')
  })
})
