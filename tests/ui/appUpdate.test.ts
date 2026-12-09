// A newer version of the app (review 2026-12-09, finding 12): when one in another tab changes the
// database, this tab lets go of it and says it must reload; a downloaded version waits for "Reload".
import { describe, expect, it, vi } from 'vitest'
import Dexie from 'dexie'
import { database } from '../../src/ui/database'
import { appUpdate, dismissUpdate, reloadForUpdate, updateReady } from '../../src/ui/appUpdate.svelte'
import { holdPendingSave } from '../../src/ui/pendingSaves'

describe('a newer version', () => {
  it('lets go of the database when another tab upgrades it, and says to reload', async () => {
    await database.open()
    const newer = new Dexie(database.name)
    newer.version(database.verno + 1).stores({ campaigns: 'id, name' })
    await newer.open()
    expect(database.isOpen()).toBe(false)
    expect(appUpdate.database).toBe(true)
    newer.close()
  })

  it('saves what is waiting, then starts the new version', async () => {
    const start = vi.fn(() => Promise.resolve())
    const flush = vi.fn()
    const release = holdPendingSave(flush)
    updateReady(start)
    expect(appUpdate.ready).toBe(true)
    await reloadForUpdate()
    expect(flush).toHaveBeenCalled()
    expect(start).toHaveBeenCalledOnce()
    release()
    dismissUpdate()
    expect(appUpdate.dismissed).toBe(true)
  })
})
