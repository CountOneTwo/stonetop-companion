// The Drive prototype's test file and the read, merge, write loop (SYNC_CONCEPT.md 5.10 phase 3),
// with a fake Drive (one stored text) in place of Google.
import { describe, expect, it } from 'vitest'
import { emptyTest, lostAfterWrite, makeTestFile, readTestFile, syncRound } from '../../src/core/driveTest'
import { makeStamp, type Stamp } from '../../src/core/merge'

const at = (minute: number, device: string): Stamp => makeStamp(Date.UTC(2026, 11, 9, 20, minute), device)

describe('the Drive test file', () => {
  it('two devices taking turns both end up in the file, each round merging the other', () => {
    let drive = makeTestFile(syncRound(emptyTest('2026-12-09T20:00:00.000Z'), undefined, 'd-pc', 'Windows · Edge', at(1, 'd-pc')).next, 'w')
    let pc = readTestFile(drive)
    let phone = emptyTest('2026-12-09T20:00:00.000Z')

    const phoneRound = syncRound(phone, readTestFile(drive), 'd-phone', 'Android · Chrome', at(2, 'd-phone'))
    expect(phoneRound.taken).toBeGreaterThan(0)
    phone = phoneRound.next
    drive = makeTestFile(phone, 'w')

    const pcRound = syncRound(pc, readTestFile(drive), 'd-pc', 'Windows · Edge', at(3, 'd-pc'))
    pc = pcRound.next
    drive = makeTestFile(pc, 'w')

    const devices = readTestFile(drive).record.devices
    expect(devices['d-pc']).toMatchObject({ count: 2, label: 'Windows · Edge' })
    expect(devices['d-phone']).toMatchObject({ count: 1, label: 'Android · Chrome' })
    expect(lostAfterWrite(pc, readTestFile(drive), 'd-pc')).toEqual([])
  })

  it('sees a write that a near-simultaneous write by the other device lost', () => {
    const start = syncRound(emptyTest('2026-12-09T20:00:00.000Z'), undefined, 'd-pc', 'PC', at(1, 'd-pc')).next
    // Both read the same version; the phone writes last, without the PC's second visit.
    const pcWrote = syncRound(start, start, 'd-pc', 'PC', at(2, 'd-pc')).next
    const phoneWrote = syncRound(emptyTest('2026-12-09T20:00:00.000Z'), start, 'd-phone', 'Phone', at(2, 'd-phone')).next
    expect(lostAfterWrite(pcWrote, phoneWrote, 'd-pc')).toContain('/devices/d-pc/count')
    // The next round puts it back: stamps make the merge repeatable.
    const again = syncRound(pcWrote, phoneWrote, 'd-pc', 'PC', at(3, 'd-pc')).next
    expect(again.record.devices['d-phone']?.count).toBe(1)
    expect(again.record.devices['d-pc']?.count).toBe(3)
  })

  it('refuses anything that is not a test file (nothing is written over it)', () => {
    expect(() => readTestFile('{"format":"stonetop-companion/sync"}')).toThrow()
    expect(() => readTestFile('not json')).toThrow()
    expect(() => readTestFile(JSON.stringify({ format: 'stonetop-companion/drive-test', version: 99 }))).toThrow()
  })
})
