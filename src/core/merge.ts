// The merge engine (Phase 11.1, docs/SYNC_CONCEPT.md 5.2–5.3 and "Decided (2026-12-09)").
// Every value that can change carries a *stamp*: when it last changed and on which device
// ("2026-12-12T20:13:59.800Z@d-7f3e"). Merging two copies of a record keeps, for each value, the one
// with the newer stamp. The same merge runs on every device, in any order and as often as needed, with
// the same result (repeatable, order-independent). No saving here: pure functions, used by file imports
// now and by Drive sync later, unchanged.
//
// Where stamps sit: a path into the record, JSON-pointer style (`/values/playbook~1the-heavy#hp`,
// `/inventory/<item id>/usesMarked`, `/steading/residents/<id>/name`). Plain objects are merged key by
// key; lists whose items all have an `id` (inventory, steading lines, residents, board cards, notes,
// opponents) are merged item by item and field by field, their order a value of its own (`…/~order`);
// any other value (a number, a text, a list of picked ids) is one value as a whole.
//
// A removed value or item leaves a stamp where it was (a *tombstone*), so an older copy that still
// has it doesn't bring it back. Tombstones older than `tombstoneDays` are dropped (pruneTombstones).
// A whole deleted record is the same thing at the root: no record, and a stamp at the path ''
// (`deletedRecord`). Merged with a copy that still has the record, the newer side wins, as for any
// part; those are kept as long as the device keeps its data (decided 2026-12-09, see DATA_MODEL.md 10).
// A value with no stamp anywhere (a file from before Phase 11) counts as changed at the copy's `base`.

/** "ISO time@device". Compared by time, then device. A base stamp of an old file has an empty device. */
export type Stamp = string

/** A record with what the merge needs to know about it. */
export type Stamped<T> = {
  record: T
  /** By path: when that value (or item, or whole part) last changed. */
  stamps: Record<string, Stamp>
  /** The stamp of everything without a stamp of its own (the record as it was before stamping began). */
  base: Stamp
  /** Per device: the newest of its stamps this copy has seen (to tell a clash from a knowing overwrite). */
  seen: Record<string, Stamp>
}

/** Where the merged record differs from the local one: a value the other side changed later. */
export type MergeChange = { path: string; before: unknown; after: unknown; stamp: Stamp }

/**
 * Both sides changed one value since they last met (the other side hadn't seen the losing change).
 * `kept` is in the merged record; `lost` is the other value, which "Use mine" can bring back.
 */
export type Clash = { path: string; kept: unknown; lost: unknown; keptStamp: Stamp; lostStamp: Stamp; winner: 'local' | 'incoming' }

export type MergeResult<T> = {
  merged: Stamped<T>
  /** Values the incoming copy brought in (newer there). */
  taken: MergeChange[]
  /** Values that differed where this device's value was newer and stayed. */
  keptHere: { path: string; mine: unknown; theirs: unknown }[]
  clashes: Clash[]
}

/** Fields that aren't merged: the local copy keeps its own (ids, the campaign it belongs to, the open tab, the role). */
export const notMerged: Record<string, readonly string[]> = {
  character: ['id', 'campaignId', 'lastTab', 'viewOnly', 'createdAt', 'updatedAt'],
  campaign: ['id', 'role', 'createdAt', 'updatedAt'],
  note: ['id', 'campaignId', 'createdAt', 'updatedAt'],
  steading: [],
}

/** Days a tombstone is kept. An older copy brought in after that can bring a removed item back. */
export const tombstoneDays = 8 * 7

export const orderKey = '~order'
/** The path of a list's order (the segment is written as is, never escaped). */
export const orderPath = (path: string): string => `${path}/${orderKey}`
const ABSENT = Symbol('absent')
type Maybe = unknown | typeof ABSENT

// --- Stamps and the clock ---------------------------------------------------------------------------

/** A stamp from a time and a device. */
export const makeStamp = (time: number | string, device: string): Stamp => `${typeof time === 'number' ? new Date(time).toISOString() : time}@${device}`

/** The parts of a stamp. */
export function stampParts(stamp: Stamp): { time: string; device: string } {
  const at = stamp.lastIndexOf('@')
  return at < 0 ? { time: stamp, device: '' } : { time: stamp.slice(0, at), device: stamp.slice(at + 1) }
}

/** Orders stamps: by time, then by device (so two devices in the same millisecond still differ). */
export function compareStamps(a: Stamp | undefined, b: Stamp | undefined): number {
  if (a === b) return 0
  if (a === undefined) return -1
  if (b === undefined) return 1
  const pa = stampParts(a)
  const pb = stampParts(b)
  if (pa.time !== pb.time) return pa.time < pb.time ? -1 : 1
  return pa.device < pb.device ? -1 : pa.device > pb.device ? 1 : 0
}

export const newerStamp = (a: Stamp | undefined, b: Stamp | undefined): Stamp | undefined => (compareStamps(a, b) >= 0 ? a : b)

/** What a clock remembers: the device and the newest time it has given out or seen. */
export type ClockState = { device: string; last: number }

/**
 * A hybrid clock: the device time, but never earlier than the newest stamp seen (and always later
 * than its own last stamp), so a device with a clock that runs late still writes stamps that win
 * over what it has seen, and one that runs early can't stay ahead once others have seen its stamps.
 */
export class HybridClock {
  constructor(
    private state: ClockState,
    private readonly now: () => number = Date.now,
    private readonly persist: (state: ClockState) => void = () => {},
    /** Reads what another copy of the app on this device (another tab) may have moved the clock to. */
    private readonly reload?: () => ClockState | undefined,
  ) {}

  get device(): string {
    return this.state.device
  }

  /** A new stamp for a change made now. */
  tick(): Stamp {
    const fresh = this.reload?.()
    if (fresh && fresh.device === this.state.device && fresh.last > this.state.last) this.state = { ...this.state, last: fresh.last }
    const time = Math.max(this.now(), this.state.last + 1)
    this.state = { ...this.state, last: time }
    this.persist(this.state)
    return makeStamp(time, this.state.device)
  }

  /** Remembers stamps seen (from a file or another device), so later own stamps are newer. */
  observe(stamps: Iterable<Stamp>): void {
    const fresh = this.reload?.()
    if (fresh && fresh.device === this.state.device && fresh.last > this.state.last) this.state = { ...this.state, last: fresh.last }
    let last = this.state.last
    for (const stamp of stamps) {
      const time = Date.parse(stampParts(stamp).time)
      if (Number.isFinite(time) && time > last) last = time
    }
    if (last !== this.state.last) {
      this.state = { ...this.state, last }
      this.persist(this.state)
    }
  }
}

// --- Paths ------------------------------------------------------------------------------------------

export const escapeSegment = (segment: string): string => segment.replace(/~/g, '~0').replace(/\//g, '~1')
export const unescapeSegment = (segment: string): string => segment.replace(/~1/g, '/').replace(/~0/g, '~')
export const childPath = (path: string, key: string): string => `${path}/${escapeSegment(key)}`
export const pathSegments = (path: string): string[] => (path ? path.slice(1).split('/').map(unescapeSegment) : [])
/** The path of a character value ("playbook/the-heavy#hp" → "/values/playbook~1the-heavy#hp"). */
export const valuePath = (reference: string): string => childPath('/values', reference)

const isPlainObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** A list merged item by item: every item an object with a text `id` (an empty list fits too). */
const isKeyedList = (value: unknown): value is { id: string }[] =>
  Array.isArray(value) && value.every((item) => isPlainObject(item) && typeof item.id === 'string')

type Shape = 'object' | 'list' | 'value' | 'absent'
const shapeOf = (value: Maybe): Shape => (value === ABSENT || value === undefined ? 'absent' : isPlainObject(value) ? 'object' : isKeyedList(value) ? 'list' : 'value')

/** Both sides are containers of the same kind (then they merge part by part). */
const sameContainer = (a: Maybe, b: Maybe): 'object' | 'list' | undefined => {
  const sa = shapeOf(a)
  const sb = shapeOf(b)
  if (sa === 'object' && sb === 'object') return 'object'
  if (sa === 'list' && sb === 'list') return 'list'
  return undefined
}

/** The same value, whatever the order of keys. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  if (Array.isArray(a)) return a.length === (b as unknown[]).length && a.every((x, i) => sameValue(x, (b as unknown[])[i]))
  const ka = Object.keys(a as object).filter((k) => (a as Record<string, unknown>)[k] !== undefined)
  const kb = Object.keys(b as object).filter((k) => (b as Record<string, unknown>)[k] !== undefined)
  return ka.length === kb.length && ka.every((k) => sameValue((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
}

/** A text for the value that is the same for the same value (for an even tie between two values). */
function canonical(value: Maybe): string {
  if (value === ABSENT || value === undefined) return ''
  const sort = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(sort) : isPlainObject(v) ? Object.fromEntries(Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => [k, sort(v[k])])) : v
  return JSON.stringify(sort(value))
}

const clone = <T>(value: T): T => (value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T))

// --- Stamp tree (the stamps as a tree of paths, read once per merge) --------------------------------

type StampNode = { stamp?: Stamp; children: Map<string, StampNode>; max?: Stamp }

function stampTree(stamps: Record<string, Stamp>): StampNode {
  const root: StampNode = { children: new Map() }
  for (const [path, stamp] of Object.entries(stamps)) {
    let node = root
    for (const segment of pathSegments(path)) {
      let next = node.children.get(segment)
      if (!next) node.children.set(segment, (next = { children: new Map() }))
      node = next
    }
    node.stamp = stamp
  }
  const fill = (node: StampNode): Stamp | undefined => {
    let max = node.stamp
    for (const child of node.children.values()) max = newerStamp(max, fill(child))
    node.max = max
    return max
  }
  fill(root)
  return root
}

const emptyNode: StampNode = { children: new Map() }
const child = (node: StampNode, key: string): StampNode => node.children.get(key) ?? emptyNode

/** Every stamp at or under a node, with its path. */
function stampsUnder(node: StampNode, path: string, out: Record<string, Stamp>): void {
  if (node.stamp) out[path] = node.stamp
  for (const [key, next] of node.children) stampsUnder(next, childPath(path, key), out)
}

// --- Merge ------------------------------------------------------------------------------------------

/** One side at a point of the record: its value there, its stamps there, and the stamp it inherits. */
type Side = { value: Maybe; node: StampNode; base: Stamp; seen: Record<string, Stamp>; inherited?: Stamp }

/**
 * How new a part is on one side: its newest stamp at or under it; else the stamp of the part around it
 * (set as a whole then), else the base. `own`: it was changed after stamping began (not just the base).
 */
function partStamp(side: Side): { stamp: Stamp | undefined; own: boolean } {
  if (side.node.max) return { stamp: side.node.max, own: true }
  if (shapeOf(side.value) === 'absent') return { stamp: undefined, own: false }
  return side.inherited ? { stamp: side.inherited, own: true } : { stamp: side.base, own: false }
}

/** Whether the other side had seen this stamp (then overwriting it was no clash). */
function hadSeen(seen: Record<string, Stamp>, stamp: Stamp): boolean {
  const { device } = stampParts(stamp)
  if (!device) return true
  return compareStamps(seen[device], stamp) >= 0
}

type Context = {
  stamps: Record<string, Stamp>
  taken: MergeChange[]
  keptHere: MergeResult<unknown>['keptHere']
  clashes: Clash[]
}

/**
 * Decides one part as a whole: the side with the newer stamp wins. A part one side doesn't have, with
 * no tombstone there, always comes in (nothing is dropped for lack of a stamp).
 */
function decide(local: Side, incoming: Side, path: string, ctx: Context, inheritedHere: Stamp): Maybe {
  const lp = partStamp(local)
  const ip = partStamp(incoming)
  const ls = lp.stamp
  const is = ip.stamp
  const lAbsent = shapeOf(local.value) === 'absent'
  const iAbsent = shapeOf(incoming.value) === 'absent'
  if (lAbsent && iAbsent) {
    // Both without it: keep the newer tombstone (or none).
    const winner = compareStamps(ls, is) >= 0 ? local : incoming
    stampsUnder(winner.node, path, ctx.stamps)
    return ABSENT
  }
  let order: number
  if (lAbsent && !local.node.max) order = -1
  else if (iAbsent && !incoming.node.max) order = 1
  else {
    order = compareStamps(ls, is)
    if (order === 0 && lAbsent !== iAbsent) order = lAbsent ? -1 : 1
    if (order === 0) order = canonical(local.value) >= canonical(incoming.value) ? 1 : -1
  }
  const winner = order >= 0 ? local : incoming
  const loser = order >= 0 ? incoming : local
  // The winner's stamps for this part; one living on an inherited stamp or the base gets it written
  // down where the merged record would inherit another.
  stampsUnder(winner.node, path, ctx.stamps)
  const winnerStamp = order >= 0 ? ls : is
  if (!winner.node.max && winnerStamp && winnerStamp !== inheritedHere) ctx.stamps[path] = winnerStamp

  if (!sameValue(winner.value === ABSENT ? undefined : winner.value, loser.value === ABSENT ? undefined : loser.value)) {
    const value = (v: Maybe) => (v === ABSENT ? undefined : clone(v))
    const loserStamp = order >= 0 ? is : ls
    // A clash: the losing side had changed this part itself (a stamp of its own, not the base), and the
    // winning side hadn't seen that change.
    const loserChanged = (order >= 0 ? ip.own : lp.own) && !!loserStamp && !hadSeen(winner.seen, loserStamp)
    if (order >= 0) {
      // Only what the other copy offered counts as "kept from this device": a part it doesn't have and
      // never removed (e.g. a file holding only the steading) wasn't offered.
      if (!(iAbsent && !incoming.node.max)) ctx.keptHere.push({ path, mine: value(local.value), theirs: value(incoming.value) })
    } else {
      ctx.taken.push({ path, before: value(local.value), after: value(incoming.value), stamp: winnerStamp ?? '' })
    }
    if (loserChanged && winnerStamp && loserStamp) {
      ctx.clashes.push({ path, kept: value(winner.value), lost: value(loser.value), keptStamp: winnerStamp, lostStamp: loserStamp, winner: order >= 0 ? 'local' : 'incoming' })
    }
  }
  return winner.value === ABSENT ? ABSENT : clone(winner.value)
}

function mergeNode(local: Side, incoming: Side, path: string, ctx: Context, inheritedHere: Stamp, skip: readonly string[] = []): Maybe {
  const kind = sameContainer(local.value, incoming.value)
  if (!kind) return decide(local, incoming, path, ctx, inheritedHere)
  // Both containers: a stamp on the container itself (when it was set as a whole) is kept, the newer one.
  const own = newerStamp(local.node.stamp, incoming.node.stamp)
  if (own && own !== inheritedHere) ctx.stamps[path] = own
  const mergedInherited = own ?? inheritedHere
  const lInherited = local.node.stamp ?? local.inherited
  const iInherited = incoming.node.stamp ?? incoming.inherited
  const sub = (key: string, lv: Maybe, iv: Maybe): Maybe =>
    mergeNode(
      { ...local, value: lv, node: child(local.node, key), inherited: lInherited },
      { ...incoming, value: iv, node: child(incoming.node, key), inherited: iInherited },
      childPath(path, key),
      ctx,
      mergedInherited,
    )

  if (kind === 'object') {
    const lo = local.value as Record<string, unknown>
    const io = incoming.value as Record<string, unknown>
    const keys = new Set([...Object.keys(lo), ...Object.keys(io), ...local.node.children.keys(), ...incoming.node.children.keys()])
    const out: Record<string, unknown> = {}
    for (const key of [...keys].sort()) {
      if (skip.includes(key)) {
        if (key in lo) out[key] = clone(lo[key])
        continue
      }
      const v = sub(key, key in lo && lo[key] !== undefined ? lo[key] : ABSENT, key in io && io[key] !== undefined ? io[key] : ABSENT)
      if (v !== ABSENT) out[key] = v
    }
    // Keys in the local order first (so the record reads as before), then the new ones.
    const ordered: Record<string, unknown> = {}
    for (const key of Object.keys(lo)) if (key in out) ordered[key] = out[key]
    for (const key of Object.keys(out)) if (!(key in ordered)) ordered[key] = out[key]
    return ordered
  }

  // A list of items with ids: item by item, then the order.
  const ll = local.value as { id: string }[]
  const il = incoming.value as { id: string }[]
  const lById = new Map(ll.map((item) => [item.id, item]))
  const iById = new Map(il.map((item) => [item.id, item]))
  const ids = new Set([...lById.keys(), ...iById.keys(), ...local.node.children.keys(), ...incoming.node.children.keys()])
  ids.delete(orderKey)
  const alive = new Map<string, unknown>()
  for (const id of [...ids].sort()) {
    const v = sub(id, lById.get(id) ?? ABSENT, iById.get(id) ?? ABSENT)
    if (v !== ABSENT) alive.set(id, v)
  }
  // The order: the newer side's, then the items it lacks in the other side's order.
  const lo = child(local.node, orderKey).stamp ?? lInherited ?? local.base
  const io = child(incoming.node, orderKey).stamp ?? iInherited ?? incoming.base
  const lIds = ll.map((i) => i.id)
  const iIds = il.map((i) => i.id)
  let order = compareStamps(lo, io)
  if (order === 0) order = JSON.stringify(lIds) >= JSON.stringify(iIds) ? 1 : -1
  const [first, second] = order >= 0 ? [lIds, iIds] : [iIds, lIds]
  const orderStamp = order >= 0 ? lo : io
  if (orderStamp !== mergedInherited) ctx.stamps[orderPath(path)] = orderStamp
  const result: unknown[] = []
  const placed = new Set<string>()
  for (const id of [...first, ...second, ...[...alive.keys()]]) {
    if (placed.has(id) || !alive.has(id)) continue
    placed.add(id)
    result.push(alive.get(id))
  }
  return result
}

/** The newer of each device's stamps in both. */
export function mergeSeen(a: Record<string, Stamp>, b: Record<string, Stamp>): Record<string, Stamp> {
  const out: Record<string, Stamp> = { ...a }
  for (const [device, stamp] of Object.entries(b)) out[device] = newerStamp(out[device], stamp) as Stamp
  return out
}

/** The newest stamp per device among the stamps. */
export function seenOf(stamps: Record<string, Stamp>): Record<string, Stamp> {
  const out: Record<string, Stamp> = {}
  for (const stamp of Object.values(stamps)) {
    const { device } = stampParts(stamp)
    if (device) out[device] = newerStamp(out[device], stamp) as Stamp
  }
  return out
}

/**
 * Merges an incoming copy of a record into the local one. Pure: the same inputs give the same merged
 * record whichever side is "local" (except the fields in `skip`, which the local copy keeps), and
 * merging the result again with either input changes nothing.
 */
export function merge<T extends object>(local: Stamped<T>, incoming: Stamped<T>, skip: readonly string[] = []): MergeResult<T> {
  const mergedBase = newerStamp(local.base, incoming.base) as Stamp
  const ctx: Context = { stamps: {}, taken: [], keptHere: [], clashes: [] }
  const record = mergeNode(
    { value: local.record, node: stampTree(withoutSkipped(local.stamps, skip)), base: local.base, seen: local.seen },
    { value: incoming.record, node: stampTree(withoutSkipped(incoming.stamps, skip)), base: incoming.base, seen: incoming.seen },
    '',
    ctx,
    mergedBase,
    skip,
  ) as T
  const seen = mergeSeen(mergeSeen(local.seen, incoming.seen), seenOf(ctx.stamps))
  // A deleted record that stays deleted has no record (undefined, see deletedRecord).
  const kept = (record as unknown) === ABSENT ? (undefined as unknown as T) : record
  return { merged: { record: kept, stamps: ctx.stamps, base: mergedBase, seen }, taken: ctx.taken, keptHere: ctx.keptHere, clashes: ctx.clashes }
}

/**
 * A whole record deleted at `stamp`, as the merge takes it: no record and a tombstone at the root. A
 * copy that still has the record and nothing newer than the deletion stays deleted when merged with it.
 */
export const deletedRecord = <T>(stamp: Stamp, base: Stamp, seen: Record<string, Stamp> = {}): Stamped<T> => ({
  record: undefined as unknown as T,
  stamps: { '': stamp },
  base,
  seen: mergeSeen(seen, seenOf({ '': stamp })),
})

/** When a record was deleted (its root tombstone), or undefined when it wasn't. */
export const deletedStampOf = (stamped: { record?: unknown; snapshot?: unknown; stamps: Record<string, Stamp> }): Stamp | undefined =>
  ('record' in stamped ? stamped.record : stamped.snapshot) === undefined ? stamped.stamps[''] : undefined

const withoutSkipped = (stamps: Record<string, Stamp>, skip: readonly string[]): Record<string, Stamp> =>
  skip.length ? Object.fromEntries(Object.entries(stamps).filter(([path]) => !skip.includes(pathSegments(path)[0] ?? ''))) : stamps

// --- Stamping local changes -------------------------------------------------------------------------

/** The paths where `next` differs from `prev`, at the finest level a merge can tell apart. */
export function changedPaths(prev: unknown, next: unknown, skip: readonly string[] = []): string[] {
  const out: string[] = []
  const walk = (a: Maybe, b: Maybe, path: string, skipHere: readonly string[]) => {
    const kind = sameContainer(a, b)
    if (kind === 'object') {
      const ao = a as Record<string, unknown>
      const bo = b as Record<string, unknown>
      for (const key of new Set([...Object.keys(ao), ...Object.keys(bo)])) {
        if (skipHere.includes(key)) continue
        walk(ao[key] === undefined ? ABSENT : ao[key], bo[key] === undefined ? ABSENT : bo[key], childPath(path, key), [])
      }
      return
    }
    if (kind === 'list') {
      const al = a as { id: string }[]
      const bl = b as { id: string }[]
      const aById = new Map(al.map((i) => [i.id, i]))
      const bById = new Map(bl.map((i) => [i.id, i]))
      for (const id of new Set([...aById.keys(), ...bById.keys()])) walk(aById.get(id) ?? ABSENT, bById.get(id) ?? ABSENT, childPath(path, id), [])
      if (al.map((i) => i.id).join('\n') !== bl.map((i) => i.id).join('\n')) out.push(orderPath(path))
      return
    }
    const absentA = shapeOf(a) === 'absent'
    const absentB = shapeOf(b) === 'absent'
    if (absentA && absentB) return
    if (absentA !== absentB || !sameValue(a, b)) out.push(path)
  }
  walk(prev === undefined ? ABSENT : prev, next === undefined ? ABSENT : next, '', skip)
  return out
}

/**
 * Stamps what changed between two versions of a record: each changed part gets the stamp, and stamps
 * under it are dropped (the part was set as a whole). A removed part keeps the stamp as its tombstone.
 */
export function stampChanges(stamps: Record<string, Stamp>, prev: unknown, next: unknown, stamp: Stamp, skip: readonly string[] = []): Record<string, Stamp> {
  const paths = changedPaths(prev, next, skip)
  if (!paths.length) return stamps
  const out = { ...stamps }
  for (const path of paths) {
    for (const key of Object.keys(out)) if (key.startsWith(`${path}/`)) delete out[key]
    out[path] = stamp
  }
  return out
}

/** Drops tombstones (stamps of parts no longer in the record) older than `days`. */
export function pruneTombstones(stamps: Record<string, Stamp>, record: unknown, now: number, days = tombstoneDays): Record<string, Stamp> {
  const limit = new Date(now - days * 24 * 60 * 60 * 1000).toISOString()
  const out: Record<string, Stamp> = {}
  for (const [path, stamp] of Object.entries(stamps)) {
    if (stampParts(stamp).time < limit && valueAt(record, path) === undefined && !path.endsWith(`/${orderKey}`)) continue
    out[path] = stamp
  }
  return out
}

/** The value at a path (undefined when not there). */
export function valueAt(record: unknown, path: string): unknown {
  let value: unknown = record
  for (const segment of pathSegments(path)) {
    if (Array.isArray(value)) value = value.find((item) => isPlainObject(item) && item.id === segment)
    else if (isPlainObject(value)) value = value[segment]
    else return undefined
    if (value === undefined) return undefined
  }
  return value
}

/**
 * The record with the value at a path set (undefined removes it), e.g. for "Use mine". Returns the
 * record unchanged when the part around the path is missing.
 */
export function withValueAt<T>(record: T, path: string, value: unknown): T {
  const segments = pathSegments(path)
  if (!segments.length) return clone(value) as T
  if (segments.at(-1) === orderKey) {
    const list = valueAt(record, `/${segments.slice(0, -1).map(escapeSegment).join('/')}`)
    if (!Array.isArray(list) || !Array.isArray(value)) return record
    const ids = value as string[]
    const sorted = [...list].sort((a, b) => {
      const ia = ids.indexOf(a.id)
      const ib = ids.indexOf(b.id)
      return (ia < 0 ? Infinity : ia) - (ib < 0 ? Infinity : ib)
    })
    return withValueAt(record, `/${segments.slice(0, -1).map(escapeSegment).join('/')}`, sorted)
  }
  const set = (container: unknown, rest: string[]): unknown => {
    const [key, ...more] = rest
    if (Array.isArray(container)) {
      const index = container.findIndex((item) => isPlainObject(item) && item.id === key)
      if (!more.length) {
        if (value === undefined) return index < 0 ? container : container.filter((_, i) => i !== index)
        return index < 0 ? [...container, clone(value)] : container.map((item, i) => (i === index ? clone(value) : item))
      }
      if (index < 0) return container
      return container.map((item, i) => (i === index ? set(item, more) : item))
    }
    const object = isPlainObject(container) ? container : undefined
    if (!object) return container
    if (!more.length) {
      const copy = { ...object }
      if (value === undefined) delete copy[key]
      else copy[key] = clone(value)
      return copy
    }
    if (!(key in object)) return container
    return { ...object, [key]: set(object[key], more) }
  }
  return set(record, segments) as T
}

// --- Parts of a record (the steading inside a campaign) --------------------------------------------

/** The stamps under a path, with the path taken off (e.g. the steading's stamps out of the campaign's). */
export function stampsBelow(stamps: Record<string, Stamp>, path: string): Record<string, Stamp> {
  const out: Record<string, Stamp> = {}
  for (const [key, stamp] of Object.entries(stamps)) {
    if (key === path) out[''] = stamp
    else if (key.startsWith(`${path}/`)) out[key.slice(path.length)] = stamp
  }
  return out
}

/** The stamps with a path put in front (the steading's stamps back into the campaign's). */
export const stampsAt = (stamps: Record<string, Stamp>, path: string): Record<string, Stamp> =>
  Object.fromEntries(Object.entries(stamps).map(([key, stamp]) => [path + key, stamp]))

// --- What was sent ----------------------------------------------------------------------------------

/**
 * Own changes the other copy doesn't have: paths where this copy's stamp is newer than the other's.
 * After a write that a near-simultaneous write by someone else may have overwritten, these are the
 * changes to send again (merging and writing once more puts them in; the stamps decide).
 */
export function notIn(mine: Record<string, Stamp>, theirs: Record<string, Stamp>, device?: string): string[] {
  const tree = stampTree(theirs)
  const lookup = (path: string): Stamp | undefined => {
    // The other copy's stamp for the path: its own, or the one of a part around it (set as a whole).
    let node = tree
    let found = node.stamp
    for (const segment of pathSegments(path)) {
      const next = node.children.get(segment)
      if (!next) return found
      node = next
      if (node.stamp) found = node.stamp
    }
    return newerStamp(found, node.max)
  }
  return Object.entries(mine)
    .filter(([, stamp]) => !device || stampParts(stamp).device === device)
    .filter(([path, stamp]) => compareStamps(stamp, lookup(path)) > 0)
    .map(([path]) => path)
}

/** The newest stamp of all (for "sent up to here"). */
export const newestStamp = (stamps: Record<string, Stamp>): Stamp | undefined => Object.values(stamps).reduce<Stamp | undefined>((max, s) => newerStamp(max, s), undefined)

/** Whether anything was stamped after `since` (a change not sent yet). */
export const changedSince = (stamps: Record<string, Stamp>, since: Stamp | undefined): boolean => !since || Object.values(stamps).some((s) => compareStamps(s, since) > 0)
