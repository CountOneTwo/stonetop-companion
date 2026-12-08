// GM boards (step 6.3, GM_SCREEN.md 2–3, decided 2026-12-05 and 2026-12-06, the user): in a campaign
// you run, the Boards tab holds named boards ("Fight at the ford") under named groups ("Session 4").
// A board is free: cards anywhere, resized, collapsed, connected by lines (with a label, dashed, an
// arrow). A card is a pinned book or library entry, a text card of your own, one of the fight's
// opponents, or a player. Kept with the campaign. Phones show a board as a list of its cards.
import { newId } from './ids'

/** A note card shows one of the GM's session notes (step 6.7). */
export type BoardCardKind = 'entry' | 'text' | 'opponent' | 'player' | 'note'

/**
 * An entry attached to a card (step 8.5, decided 2026-12-07, the user): loot or monsters on a place,
 * shown as a chip along the bottom of the card. It belongs to that card on that board.
 */
export type Attachment = { id: string; entryId: string }

export type BoardCard = {
  id: string
  kind: BoardCardKind
  /** The entry, opponent, character or note it shows (none for a text card). */
  ref?: string
  /** A text card's title and text. */
  title?: string
  text?: string
  x: number
  y: number
  width: number
  /** Set once resized (an open card scrolls inside it); otherwise as tall as it needs. */
  height?: number
  collapsed: boolean
  attachments?: Attachment[]
  /** A pinned place's pick-or-roll results, kept on this card (step 8.6): option ids by table id. */
  picks?: Record<string, string[]>
}

export type BoardLine = {
  id: string
  from: string
  to: string
  label?: string
  dashed?: boolean
  arrow?: boolean
}

export type Board = {
  id: string
  name: string
  /** The group it is listed under ("Session 4"); empty for none. */
  group: string
  cards: BoardCard[]
  lines: BoardLine[]
}

export const cardWidth = 280
const gap = 24

export function newBoard(name: string, group = ''): Board {
  return { id: newId(), name: name.trim(), group: group.trim(), cards: [], lines: [] }
}

/** Boards by group, groups in the order first used, boards without a group first. */
export function boardGroups(boards: Board[]): { group: string; boards: Board[] }[] {
  const groups: { group: string; boards: Board[] }[] = []
  for (const board of boards) {
    let group = groups.find((g) => g.group === board.group)
    if (!group) groups.push((group = { group: board.group, boards: [] }))
    group.boards.push(board)
  }
  return groups.sort((a, b) => (a.group ? 1 : 0) - (b.group ? 1 : 0))
}

/** Where a new card goes: to the right of the others in the top row, or at the point given. */
export function freeSpot(board: Board, at?: { x: number; y: number }): { x: number; y: number } {
  if (at) return { x: Math.round(at.x), y: Math.round(at.y) }
  if (!board.cards.length) return { x: gap, y: gap }
  const right = Math.max(...board.cards.map((c) => c.x + c.width))
  const top = Math.min(...board.cards.map((c) => c.y))
  return { x: right + gap, y: top }
}

export function addCard(board: Board, card: Omit<BoardCard, 'id' | 'x' | 'y' | 'width' | 'collapsed'> & Partial<Pick<BoardCard, 'collapsed' | 'width'>>, at?: { x: number; y: number }): Board {
  const spot = freeSpot(board, at)
  const added: BoardCard = { id: newId(), width: cardWidth, collapsed: card.kind === 'entry', ...card, ...spot }
  return { ...board, cards: [...board.cards, added] }
}

export const changeCard = (board: Board, id: string, change: Partial<Omit<BoardCard, 'id' | 'kind'>>): Board => ({ ...board, cards: board.cards.map((c) => (c.id === id ? { ...c, ...change } : c)) })

/** Takes a card off, with its lines. */
export const removeCard = (board: Board, id: string): Board => ({ ...board, cards: board.cards.filter((c) => c.id !== id), lines: board.lines.filter((l) => l.from !== id && l.to !== id) })

/** Attaches an entry to a card (once per card). */
export function attach(board: Board, cardId: string, entryId: string): Board {
  return {
    ...board,
    cards: board.cards.map((c) => (c.id !== cardId || c.attachments?.some((a) => a.entryId === entryId) ? c : { ...c, attachments: [...(c.attachments ?? []), { id: newId(), entryId }] })),
  }
}

/** Takes an attachment off its card. */
export function detach(board: Board, cardId: string, attachmentId: string): Board {
  return { ...board, cards: board.cards.map((c) => (c.id === cardId ? { ...c, attachments: (c.attachments ?? []).filter((a) => a.id !== attachmentId) } : c)) }
}

/**
 * A chip dragged off its card: onto another card it is attached there; onto the empty board it becomes
 * a card of its own at that point.
 */
export function moveAttachment(board: Board, cardId: string, attachmentId: string, to: { cardId: string } | { x: number; y: number }): Board {
  const attachment = board.cards.find((c) => c.id === cardId)?.attachments?.find((a) => a.id === attachmentId)
  if (!attachment) return board
  if ('cardId' in to) return to.cardId === cardId ? board : attach(detach(board, cardId, attachmentId), to.cardId, attachment.entryId)
  return addCard(detach(board, cardId, attachmentId), { kind: 'entry', ref: attachment.entryId }, to)
}

/** Brings a card to the front (drawn last). */
export function toFront(board: Board, id: string): Board {
  const card = board.cards.find((c) => c.id === id)
  if (!card || board.cards.at(-1)?.id === id) return board
  return { ...board, cards: [...board.cards.filter((c) => c.id !== id), card] }
}

/** Connects two cards (not a card to itself, not twice the same pair). */
export function connect(board: Board, from: string, to: string): Board {
  if (from === to || !board.cards.some((c) => c.id === from) || !board.cards.some((c) => c.id === to)) return board
  if (board.lines.some((l) => (l.from === from && l.to === to) || (l.from === to && l.to === from))) return board
  return { ...board, lines: [...board.lines, { id: newId(), from, to }] }
}

export const changeLine = (board: Board, id: string, change: Partial<Omit<BoardLine, 'id' | 'from' | 'to'>>): Board => ({ ...board, lines: board.lines.map((l) => (l.id === id ? { ...l, ...change } : l)) })
export const removeLine = (board: Board, id: string): Board => ({ ...board, lines: board.lines.filter((l) => l.id !== id) })

/** Cards whose entry, opponent or player is gone are dropped (with their lines). */
export function withoutGone(board: Board, exists: (card: BoardCard) => boolean): Board {
  const gone = board.cards.filter((c) => !exists(c)).map((c) => c.id)
  return gone.reduce(removeCard, board)
}

type Rect = { x: number; y: number; width: number; height: number }

/** Where a line from the middle of one card to the middle of another leaves the first card's edge. */
export function edgePoint(from: Rect, to: Rect): { x: number; y: number } {
  const cx = from.x + from.width / 2
  const cy = from.y + from.height / 2
  const dx = to.x + to.width / 2 - cx
  const dy = to.y + to.height / 2 - cy
  if (!dx && !dy) return { x: cx, y: cy }
  const scale = Math.min(dx ? from.width / 2 / Math.abs(dx) : Infinity, dy ? from.height / 2 / Math.abs(dy) : Infinity)
  return { x: cx + dx * scale, y: cy + dy * scale }
}

/** The box around all cards (for "fit all"). */
export function bounds(rects: Rect[]): Rect | undefined {
  if (!rects.length) return undefined
  const left = Math.min(...rects.map((r) => r.x))
  const top = Math.min(...rects.map((r) => r.y))
  const right = Math.max(...rects.map((r) => r.x + r.width))
  const bottom = Math.max(...rects.map((r) => r.y + r.height))
  return { x: left, y: top, width: right - left, height: bottom - top }
}

/** The view (pan and zoom) that shows a box whole in a window of the given size, with a margin. */
export function fitView(box: Rect | undefined, width: number, height: number, margin = 24): { x: number; y: number; zoom: number } {
  if (!box) return { x: 0, y: 0, zoom: 1 }
  const zoom = Math.max(0.2, Math.min(1.5, (width - 2 * margin) / box.width, (height - 2 * margin) / box.height))
  return { x: (width - box.width * zoom) / 2 - box.x * zoom, y: (height - box.height * zoom) / 2 - box.y * zoom, zoom }
}

/** Zooms around a point of the window (the cursor), keeping that point where it is. */
export function zoomAt(view: { x: number; y: number; zoom: number }, factor: number, at: { x: number; y: number }): { x: number; y: number; zoom: number } {
  const zoom = Math.max(0.2, Math.min(2.5, view.zoom * factor))
  const k = zoom / view.zoom
  return { x: at.x - (at.x - view.x) * k, y: at.y - (at.y - view.y) * k, zoom }
}

/** The phone's list: top to bottom, then left to right (rows of cards about level read together). */
export const listOrder = (cards: BoardCard[]): BoardCard[] => [...cards].sort((a, b) => (Math.abs(a.y - b.y) < 60 ? a.x - b.x : a.y - b.y))
