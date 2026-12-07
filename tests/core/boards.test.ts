import { describe, expect, it } from 'vitest'
import { addCard, attach, detach, moveAttachment, boardGroups, bounds, changeLine, connect, edgePoint, fitView, freeSpot, listOrder, newBoard, removeCard, toFront, withoutGone, zoomAt } from '../../src/core/boards'

describe('GM boards (step 6.3)', () => {
  it('groups boards, those without a group first', () => {
    const a = newBoard('Ford', 'Session 4')
    const b = newBoard('Travel')
    const c = newBoard('Town', 'Session 4')
    expect(boardGroups([a, b, c]).map((g) => [g.group, g.boards.map((x) => x.name)])).toEqual([['', ['Travel']], ['Session 4', ['Ford', 'Town']]])
  })

  it('puts new cards to the right of the others, or where asked', () => {
    let board = addCard(newBoard('B'), { kind: 'text', title: 'Room' })
    expect(board.cards[0]).toMatchObject({ x: 24, y: 24, width: 280, collapsed: false })
    board = addCard(board, { kind: 'entry', ref: 'monster/bhoka' })
    expect(board.cards[1]).toMatchObject({ x: 328, y: 24, collapsed: true })
    expect(freeSpot(board, { x: 10.4, y: 99.6 })).toEqual({ x: 10, y: 100 })
  })

  it('connects cards once, never to themselves; removing a card removes its lines', () => {
    let board = addCard(addCard(newBoard('B'), { kind: 'text' }), { kind: 'text' })
    const [a, b] = board.cards.map((c) => c.id)
    board = connect(board, a, b)
    expect(connect(board, b, a).lines).toHaveLength(1)
    expect(connect(board, a, a).lines).toHaveLength(1)
    board = changeLine(board, board.lines[0].id, { label: 'lurks below', arrow: true })
    expect(board.lines[0]).toMatchObject({ from: a, to: b, label: 'lurks below', arrow: true })
    expect(removeCard(board, b)).toMatchObject({ cards: [{ id: a }], lines: [] })
    expect(withoutGone(board, (c) => c.id === a).lines).toEqual([])
  })

  it('brings a card to the front', () => {
    const board = addCard(addCard(newBoard('B'), { kind: 'text', title: '1' }), { kind: 'text', title: '2' })
    expect(toFront(board, board.cards[0].id).cards.map((c) => c.title)).toEqual(['2', '1'])
  })

  it('finds where a line leaves a card', () => {
    const a = { x: 0, y: 0, width: 100, height: 50 }
    expect(edgePoint(a, { x: 300, y: 0, width: 100, height: 50 })).toEqual({ x: 100, y: 25 })
    expect(edgePoint(a, { x: 0, y: 200, width: 100, height: 50 })).toEqual({ x: 50, y: 50 })
  })

  it('fits all cards into the window and zooms around the cursor', () => {
    const box = bounds([{ x: 0, y: 0, width: 100, height: 100 }, { x: 300, y: 100, width: 100, height: 100 }])
    expect(box).toEqual({ x: 0, y: 0, width: 400, height: 200 })
    const view = fitView(box, 448, 448)
    expect(view.zoom).toBe(1)
    expect(view.x).toBe(24)
    const zoomed = zoomAt({ x: 0, y: 0, zoom: 1 }, 2, { x: 100, y: 100 })
    expect(zoomed).toEqual({ x: -100, y: -100, zoom: 2 })
  })

  it('lists cards row by row for the phone', () => {
    let board = newBoard('B')
    for (const [title, x, y] of [['low', 0, 400], ['right', 400, 30], ['left', 0, 0]] as const) board = addCard(board, { kind: 'text', title }, { x, y })
    expect(listOrder(board.cards).map((c) => c.title)).toEqual(['left', 'right', 'low'])
  })

  it('attaches entries to a card, moves them to another card or off onto the board (step 8.5)', () => {
    let board = addCard(addCard(newBoard('B'), { kind: 'text', title: 'Ford' }), { kind: 'text', title: 'Camp' })
    const [ford, camp] = board.cards.map((c) => c.id)
    board = attach(board, ford, 'monster/crinwin')
    board = attach(board, ford, 'monster/crinwin')
    expect(board.cards[0].attachments?.map((a) => a.entryId)).toEqual(['monster/crinwin'])
    const chip = board.cards[0].attachments![0].id
    const moved = moveAttachment(board, ford, chip, { cardId: camp })
    expect(moved.cards[0].attachments).toEqual([])
    expect(moved.cards[1].attachments?.map((a) => a.entryId)).toEqual(['monster/crinwin'])
    expect(moveAttachment(board, ford, chip, { cardId: ford })).toBe(board)
    const off = moveAttachment(board, ford, chip, { x: 500, y: 300 })
    expect(off.cards.at(-1)).toMatchObject({ kind: 'entry', ref: 'monster/crinwin', x: 500, y: 300 })
    expect(off.cards[0].attachments).toEqual([])
    expect(detach(board, ford, chip).cards[0].attachments).toEqual([])
  })
})
