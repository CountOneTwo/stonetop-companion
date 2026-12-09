// When saving fails (review 2026-12-09, finding 6): one retry after reopening a lost database
// connection; a failure that stays is shown on screen and passed on.
import { describe, expect, it } from 'vitest'
import { dismissSaveProblem, saveStatus, saving } from '../../src/ui/saveStatus.svelte'
import { database } from '../../src/ui/database'

describe('saving', () => {
  it('reopens a closed database and saves', async () => {
    await database.open()
    database.close()
    await saving('library', () => database.settings.put({ key: 'test-reopen', value: 1 }))
    expect((await database.settings.get('test-reopen'))?.value).toBe(1)
    expect(saveStatus.problem).toBeUndefined()
    await database.settings.delete('test-reopen')
  })

  it('shows what was not saved, and passes the error on', async () => {
    await expect(saving('notes', () => Promise.reject(new Error('QuotaExceededError: disk full')))).rejects.toThrow('disk full')
    expect(saveStatus.problem).toEqual({ what: 'notes', error: 'Error: QuotaExceededError: disk full' })
    dismissSaveProblem()
    expect(saveStatus.problem).toBeUndefined()
  })
})
