// Checks the merge engine (src/core/merge.ts, Phase 11.1): stamps, the hybrid clock, tombstones,
// clashes, and that merging is repeatable and order-independent.
import { describe, expect, it } from 'vitest'
import {
  HybridClock,
  changedPaths,
  compareStamps,
  deletedRecord,
  deletedStampOf,
  seenOf,
  makeStamp,
  merge,
  notIn,
  pruneTombstones,
  stampChanges,
  stampsAt,
  stampsBelow,
  valueAt,
  valuePath,
  withValueAt,
  type Stamp,
  type Stamped,
} from '../../src/core/merge'
import { initialState, stampRecord, stampsFromChanges } from '../../src/core/syncState'
import { setBlockValue, addInventoryItem, removeInventoryItem, updateInventoryItem, renameCharacter } from '../../src/core/characters'
import { exampleCampaignWithCharacter } from '../exampleData'

const at = (minute: number, device: string): Stamp => makeStamp(Date.UTC(2026, 11, 12, 20, minute), device)
const base = at(0, '')
const stamped = <T>(record: T, stamps: Record<string, Stamp> = {}, seen: Record<string, Stamp> = {}): Stamped<T> => ({ record, stamps, base, seen })

/** A small device: a record it edits, stamping each change with its own clock. */
class Device<T extends object> {
  state: Stamped<T>
  private minute: number
  constructor(readonly name: string, record: T, startMinute = 1) {
    this.state = stamped(structuredClone(record))
    this.minute = startMinute
  }
  edit(change: (record: T) => T, minute?: number): void {
    if (minute !== undefined) this.minute = minute
    const next = change(structuredClone(this.state.record))
    const stamp = at(this.minute++, this.name)
    const stamps = stampChanges(this.state.stamps, this.state.record, next, stamp)
    this.state = { ...this.state, record: next, stamps, seen: { ...this.state.seen, [this.name]: stamp } }
  }
  receive(other: Stamped<T>) {
    const result = merge(this.state, other)
    this.state = result.merged
    return result
  }
}

type Sheet = { name: string; values: Record<string, unknown>; inventory: { id: string; entryId: string; usesMarked: number; equipped?: boolean }[] }
const sheet = (): Sheet => ({ name: 'Brannoc', values: { hp: 14, xp: 0, look: 'scarred' }, inventory: [{ id: 'a', entryId: 'item/axe', usesMarked: 0 }] })

/** The same record, whatever the order of keys (key order isn't part of the merged state). */
const norm = (value: unknown): unknown =>
  Array.isArray(value) ? value.map(norm) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, norm(v)])) : value

describe('stamps and the hybrid clock', () => {
  it('orders by time, then by device', () => {
    expect(compareStamps(at(1, 'b'), at(2, 'a'))).toBeLessThan(0)
    expect(compareStamps(at(2, 'a'), at(2, 'b'))).toBeLessThan(0)
    expect(compareStamps(at(2, 'b'), at(2, 'b'))).toBe(0)
    expect(compareStamps(undefined, at(0, ''))).toBeLessThan(0)
  })

  it('never goes back, even in the same millisecond or with the device time going back', () => {
    let now = 1000
    const clock = new HybridClock({ device: 'd', last: 0 }, () => now)
    const first = clock.tick()
    const second = clock.tick()
    now = 500
    const third = clock.tick()
    expect(compareStamps(first, second)).toBeLessThan(0)
    expect(compareStamps(second, third)).toBeLessThan(0)
  })

  it('a device whose clock is behind still writes stamps newer than what it has seen (clock skew)', () => {
    const late = new HybridClock({ device: 'late', last: 0 }, () => Date.UTC(2026, 11, 12, 19, 0))
    const seen = at(30, 'ahead') // a device whose clock runs half an hour ahead
    late.observe([seen])
    expect(compareStamps(late.tick(), seen)).toBeGreaterThan(0)
  })

  it('keeps what it has seen across a restart and follows another tab', () => {
    let saved = { device: 'd', last: 0 }
    const clock = new HybridClock(saved, () => 10, (s) => (saved = s))
    clock.tick()
    expect(saved.last).toBe(10)
    const otherTab = { device: 'd', last: 5000 }
    const followed = new HybridClock({ device: 'd', last: 10 }, () => 10, () => {}, () => otherTab)
    expect(followed.tick()).toBe(makeStamp(5001, 'd'))
  })
})

describe('merging', () => {
  it('keeps the newer value of each field and takes values the other side changed', () => {
    const gm = new Device('gm', sheet())
    const player = new Device('player', sheet())
    gm.edit((r) => ({ ...r, values: { ...r.values, hp: 9 } }), 5)
    player.edit((r) => ({ ...r, values: { ...r.values, xp: 2 } }), 6)
    const result = player.receive(gm.state)
    expect(result.merged.record.values).toEqual({ hp: 9, xp: 2, look: 'scarred' })
    expect(result.taken.map((c) => c.path)).toEqual(['/values/hp'])
    expect(result.clashes).toEqual([])
  })

  it('on a clash keeps the newer value and says what was lost (for "Use mine")', () => {
    const gm = new Device('gm', sheet())
    const player = new Device('player', sheet())
    player.edit((r) => ({ ...r, values: { ...r.values, hp: 11 } }), 4)
    gm.edit((r) => ({ ...r, values: { ...r.values, hp: 9 } }), 5)
    const result = player.receive(gm.state)
    expect(result.merged.record.values.hp).toBe(9)
    expect(result.clashes).toEqual([expect.objectContaining({ path: '/values/hp', kept: 9, lost: 11, winner: 'incoming' })])
    // The other way round: this device's value is newer and stays, the file's is reported.
    const gm2 = new Device('gm', sheet())
    const player2 = new Device('player', sheet())
    gm2.edit((r) => ({ ...r, values: { ...r.values, hp: 9 } }), 4)
    player2.edit((r) => ({ ...r, values: { ...r.values, hp: 11 } }), 5)
    const back = player2.receive(gm2.state)
    expect(back.merged.record.values.hp).toBe(11)
    expect(back.keptHere).toEqual([{ path: '/values/hp', mine: 11, theirs: 9 }])
    expect(back.clashes[0]).toMatchObject({ winner: 'local', kept: 11, lost: 9 })
  })

  it('is no clash when the other side had seen the change before overwriting it', () => {
    const gm = new Device('gm', sheet())
    const player = new Device('player', sheet())
    player.edit((r) => ({ ...r, values: { ...r.values, hp: 11 } }), 4)
    gm.receive(player.state)
    gm.edit((r) => ({ ...r, values: { ...r.values, hp: 9 } }), 6)
    const result = player.receive(gm.state)
    expect(result.merged.record.values.hp).toBe(9)
    expect(result.clashes).toEqual([])
  })

  it('merging the same file twice changes nothing (idempotence)', () => {
    const gm = new Device('gm', sheet())
    const player = new Device('player', sheet())
    gm.edit((r) => ({ ...r, values: { ...r.values, hp: 9 } }), 5)
    player.edit((r) => ({ ...r, inventory: [...r.inventory, { id: 'b', entryId: 'item/rope', usesMarked: 0 }] }), 6)
    const once = player.receive(gm.state).merged
    const twice = merge(once, gm.state)
    expect(norm(twice.merged.record)).toEqual(norm(once.record))
    expect(twice.merged.stamps).toEqual(once.stamps)
    expect(twice.taken).toEqual([])
    expect(merge(once, once).taken).toEqual([])
  })

  it('gives the same record whichever side merges (order independence)', () => {
    const gm = new Device('gm', sheet())
    const player = new Device('player', sheet())
    gm.edit((r) => ({ ...r, values: { ...r.values, hp: 9, look: 'grim' } }), 5)
    player.edit((r) => ({ ...r, values: { ...r.values, hp: 12, xp: 1 }, name: 'Bran' }), 5)
    const a = merge(gm.state, player.state).merged
    const b = merge(player.state, gm.state).merged
    expect(norm(a.record)).toEqual(norm(b.record))
    expect(a.stamps).toEqual(b.stamps)
  })

  it('merges list items one by one: both additions stay, field changes merge', () => {
    const gm = new Device('gm', sheet())
    const player = new Device('player', sheet())
    gm.edit((r) => ({ ...r, inventory: [...r.inventory, { id: 'g', entryId: 'item/arcanum', usesMarked: 0 }] }), 3)
    player.edit((r) => ({ ...r, inventory: [...r.inventory, { id: 'p', entryId: 'item/rope', usesMarked: 0 }] }), 4)
    gm.edit((r) => ({ ...r, inventory: r.inventory.map((i) => (i.id === 'a' ? { ...i, usesMarked: 1 } : i)) }), 5)
    player.edit((r) => ({ ...r, inventory: r.inventory.map((i) => (i.id === 'a' ? { ...i, equipped: true } : i)) }), 6)
    const merged = player.receive(gm.state).merged.record
    expect(merged.inventory.map((i) => i.id).sort()).toEqual(['a', 'g', 'p'])
    expect(merged.inventory.find((i) => i.id === 'a')).toEqual({ id: 'a', entryId: 'item/axe', usesMarked: 1, equipped: true })
  })

  it('a removed item leaves a tombstone, so an older copy does not bring it back', () => {
    const player = new Device('player', sheet())
    const oldCopy = structuredClone(player.state)
    player.edit((r) => ({ ...r, inventory: [] }), 5)
    expect(player.state.stamps['/inventory/a']).toBe(at(5, 'player'))
    expect(player.receive(oldCopy).merged.record.inventory).toEqual([])
    // ...but a change to the item made after the removal brings it back with that change (nothing lost).
    const gm = new Device('gm', sheet())
    gm.edit((r) => ({ ...r, inventory: r.inventory.map((i) => ({ ...i, usesMarked: 2 })) }), 9)
    const result = player.receive(gm.state)
    expect(result.merged.record.inventory).toEqual([{ id: 'a', entryId: 'item/axe', usesMarked: 2 }])
  })

  it('a cleared value stays cleared against an older copy, and a value only one side has comes in', () => {
    const player = new Device('player', sheet())
    const old = structuredClone(player.state)
    player.edit((r) => {
      const values = { ...r.values }
      delete values.look
      return { ...r, values }
    }, 5)
    expect(player.receive(old).merged.record.values).not.toHaveProperty('look')
    const gm = new Device('gm', sheet())
    gm.edit((r) => ({ ...r, values: { ...r.values, 'move/defend#hold': 3 } }), 2)
    expect(player.receive(gm.state).merged.record.values).toMatchObject({ 'move/defend#hold': 3 })
  })

  it('drops tombstones after the keeping time, not before', () => {
    const stamps = { '/inventory/a': at(1, 'p'), '/values/hp': at(1, 'p') }
    const record = { values: { hp: 3 }, inventory: [] }
    const now = Date.UTC(2026, 11, 12, 20, 1)
    expect(pruneTombstones(stamps, record, now + 7 * 864e5)).toEqual(stamps)
    expect(pruneTombstones(stamps, record, now + 60 * 864e5)).toEqual({ '/values/hp': at(1, 'p') })
  })

  it('a value set as a whole wins over older changes inside it, and newer ones inside it win again', () => {
    type C = { steading?: { size: string; stats: { fortunes: number } } }
    const gm = new Device<C>('gm', {})
    const player = new Device<C>('player', {})
    gm.edit(() => ({ steading: { size: 'village', stats: { fortunes: 1 } } }), 2)
    player.receive(gm.state)
    player.edit((r) => ({ steading: { ...r.steading!, stats: { fortunes: 2 } } }), 3)
    gm.edit((r) => ({ steading: { ...r.steading!, size: 'town' } }), 4)
    const merged = gm.receive(player.state).merged.record
    expect(merged.steading).toEqual({ size: 'town', stats: { fortunes: 2 } })
  })

  it('three devices end up the same, in any order of exchanges (random edits)', () => {
    let seed = 7
    const random = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)
    for (let round = 0; round < 150; round++) {
      const devices = ['a', 'b', 'c'].map((n) => new Device<Sheet>(n, sheet()))
      let minute = 1
      for (let step = 0; step < 30; step++) {
        const device = devices[Math.floor(random() * 3)]
        const choice = random()
        if (choice < 0.25) device.edit((r) => ({ ...r, values: { ...r.values, hp: Math.floor(random() * 20) } }), minute)
        else if (choice < 0.4) device.edit((r) => ({ ...r, values: { ...r.values, [`k${Math.floor(random() * 4)}`]: random() < 0.5 ? 'x' : ['y'] } }), minute)
        else if (choice < 0.5) device.edit((r) => { const values = { ...r.values }; delete values[`k${Math.floor(random() * 4)}`]; return { ...r, values } }, minute)
        else if (choice < 0.6) device.edit((r) => ({ ...r, inventory: [...r.inventory, { id: `i${step}`, entryId: 'item/x', usesMarked: 0 }] }), minute)
        else if (choice < 0.7) device.edit((r) => ({ ...r, inventory: r.inventory.filter((_, i) => i !== Math.floor(random() * r.inventory.length)) }), minute)
        else if (choice < 0.8) device.edit((r) => ({ ...r, inventory: r.inventory.map((i) => ({ ...i, usesMarked: i.usesMarked + 1 })) }), minute)
        else if (choice < 0.85) device.edit((r) => ({ ...r, inventory: [...r.inventory].reverse() }), minute)
        else if (choice < 0.88) device.edit((r) => ({ ...r, values: { ...r.values, box: { a: Math.floor(random() * 3), b: 'x' } } }), minute)
        else if (choice < 0.9) device.edit((r) => ({ ...r, values: { ...r.values, box: { ...((r.values.box as object) ?? {}), b: String(step) } } }), minute)
        else if (choice < 0.92) device.edit((r) => { const values = { ...r.values }; delete values.box; return { ...r, values } }, minute)
        else {
          const other = devices[Math.floor(random() * 3)]
          if (other !== device) device.receive(other.state)
        }
        minute += random() < 0.3 ? 0 : 1 // same minute sometimes: ties broken by device
      }
      // Everyone exchanges with everyone, in a random order, twice: all end up equal.
      for (let pass = 0; pass < 2; pass++) {
        const pairs = [[0, 1], [1, 2], [2, 0], [1, 0], [2, 1], [0, 2]].sort(() => random() - 0.5)
        for (const [x, y] of pairs) devices[x].receive(devices[y].state)
      }
      const [first, ...rest] = devices.map((d) => d.state)
      for (const other of rest) {
        expect(norm(other.record)).toEqual(norm(first.record))
        expect(other.stamps).toEqual(first.stamps)
      }
      // And merging once more changes nothing.
      expect(merge(first, rest[0]).taken).toEqual([])
    }
  })

  it('a file from before stamps (old format): values differing take the newer copy, own changes clash', () => {
    const local: Stamped<{ values: Record<string, number> }> = { record: { values: { hp: 9, xp: 1 } }, stamps: { '/values/hp': at(5, 'gm') }, base: at(3, ''), seen: { gm: at(5, 'gm') } }
    const file: Stamped<{ values: Record<string, number> }> = { record: { values: { hp: 14, xp: 3 } }, stamps: {}, base: at(8, ''), seen: {} }
    const result = merge(local, file)
    expect(result.merged.record.values).toEqual({ hp: 14, xp: 3 })
    expect(result.clashes.map((c) => c.path)).toEqual(['/values/hp'])
    // An older old-format file: this device's copy stays as it is.
    const older = merge(local, { ...file, base: at(1, '') })
    expect(older.merged.record.values).toEqual({ hp: 9, xp: 1 })
  })

  it('keeps the fields that are not merged from the local copy', () => {
    const local = stamped({ id: 'c', campaignId: 'mine', lastTab: 'gear', values: {} })
    const incoming = stamped({ id: 'c', campaignId: 'theirs', lastTab: 'sheet', values: { hp: 3 } }, { '/values/hp': at(3, 'gm'), '/lastTab': at(3, 'gm') })
    const { merged } = merge(local, incoming, ['id', 'campaignId', 'lastTab'])
    expect(merged.record).toEqual({ id: 'c', campaignId: 'mine', lastTab: 'gear', values: { hp: 3 } })
    expect(merged.stamps).not.toHaveProperty('/lastTab')
  })
})

describe('stamping changes', () => {
  it('finds changes at the finest level and stamps them', () => {
    const before = sheet()
    const after = { ...sheet(), values: { ...before.values, hp: 3 }, inventory: [...before.inventory, { id: 'b', entryId: 'x', usesMarked: 0 }] }
    expect(changedPaths(before, after).sort()).toEqual(['/inventory/b', '/inventory/~order', '/values/hp'])
    const stamps = stampChanges({ '/inventory/a/usesMarked': at(1, 'd') }, before, { ...before, inventory: [] }, at(2, 'd'))
    expect(stamps).toEqual({ '/inventory/a': at(2, 'd'), '/inventory/~order': at(2, 'd') })
  })

  it('takes the first stamps from the change log, only where the value is still the one logged', () => {
    const { character } = exampleCampaignWithCharacter()
    let c = setBlockValue(character, 'playbook/the-heavy#hp', 10)
    const changes = [c.change]
    c = renameCharacter(c.character, 'Bran')
    changes.push(c.change)
    const stale = setBlockValue(c.character, 'playbook/the-heavy#stat-str', 3)
    changes.push(stale.change) // logged, but the character below still holds the old value
    const added = addInventoryItem(c.character, 'item/rope')
    changes.push(added.change)
    const updated = updateInventoryItem(added.character, added.character.inventory[0].id, { usesMarked: 2 })
    changes.push(updated.change)
    const removed = removeInventoryItem(updated.character, added.character.inventory.at(-1)!.id)
    changes.push(removed.change)
    const stamps = stampsFromChanges(removed.character as never, changes, 'dev')
    expect(stamps[valuePath('playbook/the-heavy#hp')]).toBe(makeStamp(changes[0].at, 'dev'))
    expect(stamps['/name']).toBe(makeStamp(changes[1].at, 'dev'))
    expect(stamps).not.toHaveProperty(valuePath('playbook/the-heavy#stat-str'))
    const ropeId = added.character.inventory.at(-1)!.id
    expect(stamps[`/inventory/${ropeId}`]).toBe(makeStamp(changes[5].at, 'dev'))
    expect(stamps[`/inventory/${added.character.inventory[0].id}/usesMarked`]).toBe(makeStamp(changes[4].at, 'dev'))
  })

  it('a sync state stamps what changed since the snapshot, and leaves the open tab alone', () => {
    const { character } = exampleCampaignWithCharacter()
    const state = initialState('character', character, [], 'dev')
    const next = setBlockValue({ ...character, lastTab: 'gear' }, 'playbook/the-heavy#hp', 3).character
    const after = stampRecord(state, next, at(9, 'dev'), Date.now())
    expect(Object.keys(after.stamps)).toEqual([valuePath('playbook/the-heavy#hp')])
    expect(after.seen.dev).toBe(at(9, 'dev'))
    expect(stampRecord(after, next, at(10, 'dev'), Date.now())).toBe(after)
  })
})

describe('helpers', () => {
  it('reads and sets values by path, in objects and lists with ids', () => {
    const record = sheet()
    expect(valueAt(record, '/inventory/a/entryId')).toBe('item/axe')
    expect(valueAt(record, valuePath('hp'))).toBe(14)
    expect(withValueAt(record, '/values/hp', 2).values.hp).toBe(2)
    expect(withValueAt(record, '/inventory/a/usesMarked', 3).inventory[0].usesMarked).toBe(3)
    expect(withValueAt(record, '/inventory/a', undefined).inventory).toEqual([])
    expect(withValueAt(record, '/inventory/b', { id: 'b', entryId: 'x', usesMarked: 0 }).inventory).toHaveLength(2)
    const two = withValueAt(record, '/inventory/b', { id: 'b', entryId: 'x', usesMarked: 0 })
    expect(withValueAt(two, '/inventory/~order', ['b', 'a']).inventory.map((i) => i.id)).toEqual(['b', 'a'])
  })

  it('moves stamps in and out of a part (the steading inside a campaign)', () => {
    const stamps = { '/steading/size': at(1, 'd'), '/name': at(2, 'd') }
    expect(stampsBelow(stamps, '/steading')).toEqual({ '/size': at(1, 'd') })
    expect(stampsAt({ '/size': at(1, 'd') }, '/steading')).toEqual({ '/steading/size': at(1, 'd') })
  })

  it('finds own changes a write lost (to send again)', () => {
    const mine = { '/values/hp': at(5, 'p'), '/values/xp': at(2, 'p'), '/name': at(1, 'gm') }
    const theirs = { '/values/hp': at(4, 'gm'), '/values/xp': at(2, 'p') }
    expect(notIn(mine, theirs, 'p')).toEqual(['/values/hp'])
    // A part set as a whole later on the other side counts as having it.
    expect(notIn({ '/steading/size': at(3, 'p') }, { '/steading': at(4, 'gm') })).toEqual([])
  })
})

describe('a deleted record (decided 2026-12-09: deleted stays deleted)', () => {
  const t1 = makeStamp('2026-12-01T10:00:00.000Z', 'd-a')
  const t2 = makeStamp('2026-12-02T10:00:00.000Z', 'd-b')
  const t3 = makeStamp('2026-12-03T10:00:00.000Z', 'd-a')
  const base = makeStamp('2026-11-01T00:00:00.000Z', '')
  const copy = (stamp: Stamp): Stamped<{ id: string; name: string; hp: number }> => ({ record: { id: 'c1', name: 'Brannoc', hp: 9 }, stamps: { '/hp': stamp }, base, seen: seenOf({ x: stamp }) })

  it('stays deleted against an older copy, whichever side merges', () => {
    const deleted = deletedRecord<{ id: string; name: string; hp: number }>(t2, base)
    const a = merge(deleted, copy(t1))
    const b = merge(copy(t1), deleted)
    expect(a.merged.record).toBeUndefined()
    expect(b.merged.record).toBeUndefined()
    expect(a.merged.stamps).toEqual({ '': t2 })
    expect(b.merged.stamps).toEqual({ '': t2 })
    expect(deletedStampOf(a.merged)).toBe(t2)
    // Merging again changes nothing.
    expect(merge(a.merged, copy(t1)).merged.record).toBeUndefined()
  })

  it('comes back with a change made after the deletion (nothing typed is lost)', () => {
    const deleted = deletedRecord<{ id: string; name: string; hp: number }>(t2, base)
    expect(merge(deleted, copy(t3)).merged.record).toEqual({ id: 'c1', name: 'Brannoc', hp: 9 })
    expect(merge(copy(t3), deleted).merged.record).toEqual({ id: 'c1', name: 'Brannoc', hp: 9 })
  })

  it('two deletions keep the newer tombstone', () => {
    const a = deletedRecord<{ id: string }>(t1, base)
    const b = deletedRecord<{ id: string }>(t2, base)
    expect(merge(a, b).merged.stamps).toEqual({ '': t2 })
    expect(merge(b, a).merged.stamps).toEqual({ '': t2 })
  })
})
