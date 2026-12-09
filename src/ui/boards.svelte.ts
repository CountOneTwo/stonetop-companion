// The GM boards of the campaign you run that is open (step 6.3): which board is shown (remembered on
// this device per campaign), and the changes to them, saved with the campaign through `fight`.
import { addCard, attach, newBoard, type Board } from '../core/boards'
import { forgetPrefsOf, loadPref, savePref } from './devicePrefs'
import { fight } from './fight.svelte'

class Boards {
  private chosen: string | undefined = $state()
  /** The entry open in the side view beside the board (an attachment tapped, step 8.5). */
  opened: string | undefined = $state()
  /** How the campaign screen shows its Boards tab (a note linked to a board card opens it). */
  opener: (() => void) | undefined

  /** Shows a board, with the Boards tab. */
  show(id: string): void {
    this.select(id)
    this.opener?.()
  }

  get all(): Board[] {
    return fight.boards
  }

  /** The board shown: the one chosen last on this device, else the first. */
  get current(): Board | undefined {
    const campaign = fight.campaign
    if (!campaign) return undefined
    const id = this.chosen ?? loadPref<string | undefined>(`board/${campaign.id}`, undefined)
    return this.all.find((b) => b.id === id) ?? this.all[0]
  }

  select(id: string): void {
    this.chosen = id
    if (fight.campaign) savePref(`board/${fight.campaign.id}`, id)
  }

  /** Puts a changed board back and saves. */
  update(board: Board): Promise<void> {
    return fight.setBoards(this.all.map((b) => (b.id === board.id ? board : b)))
  }

  async create(name: string, group: string): Promise<Board> {
    const board = newBoard(name, group)
    await fight.setBoards([...this.all, board])
    this.select(board.id)
    return board
  }

  rename(id: string, name: string, group: string): Promise<void> {
    return fight.setBoards(this.all.map((b) => (b.id === id ? { ...b, name: name.trim(), group: group.trim() } : b)))
  }

  remove(id: string): Promise<void> {
    if (this.chosen === id) this.chosen = undefined
    forgetPrefsOf(id) // its pan and zoom (`board-view/<id>`, step 10.4)
    return fight.setBoards(this.all.filter((b) => b.id !== id))
  }

  /** Pins an entry to a board (the current one, or a new one when there is none yet). */
  async pin(entryId: string, boardId?: string, newName = 'Board'): Promise<Board | undefined> {
    if (!fight.campaign) return undefined
    const board = (boardId ? this.all.find((b) => b.id === boardId) : this.current) ?? (await this.create(newName, ''))
    const next = addCard(board, { kind: 'entry', ref: entryId }, this.dropAt?.(board))
    await this.update(next)
    return next
  }

  /** Attaches an entry to a card (step 8.5). */
  attach(boardId: string, cardId: string, entryId: string): Promise<void> {
    const board = this.all.find((b) => b.id === boardId)
    return board ? this.update(attach(board, cardId, entryId)) : Promise.resolve()
  }

  /** Pins one of the GM's notes to a board as a note card (step 6.7). */
  async pinNote(noteId: string, newName = 'Board'): Promise<Board | undefined> {
    if (!fight.campaign) return undefined
    const board = this.current ?? (await this.create(newName, ''))
    const next = addCard(board, { kind: 'note', ref: noteId }, this.dropAt?.(board))
    await this.update(next)
    return next
  }

  /** Where the board on screen wants new cards (the middle of its view); set while it is shown. */
  dropAt: ((board: Board) => { x: number; y: number } | undefined) | undefined
}

export const boards = new Boards()
