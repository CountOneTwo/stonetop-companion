// When saving fails (code review 2026-12-09, finding 6). Only characters used to say so; a failed save of
// notes, the steading, boards, the fight or the library went unnoticed. Every save now goes through
// `saving()`: one retry after reopening the database (it can be closed under the app, e.g. by a newer
// version in another tab, or by iOS after a long time in the background); if it still fails, the
// banner at the bottom of every screen (SaveBanner) says what wasn't saved.
import { database } from './database'
import { announceChange, type ChangedKind } from './otherTabs'
import { refreshNoteStamps, refreshStamps } from '../storage/syncStore'

/**
 * After a save, what changed gets its stamp (Phase 11.1: compared with the record as last stamped).
 * In the background: a failure here costs only precision (the next save stamps it), never the save.
 */
function stampAfterSave(kind: ChangedKind, id = ''): void {
  const done = kind === 'character' && id ? refreshStamps(database, 'character', id) : kind === 'campaign' && id ? refreshStamps(database, 'campaign', id) : kind === 'notes' && id ? refreshNoteStamps(database, id) : undefined
  done?.catch(() => {})
}

export type SaveProblem = { what: string; error: string }

export const saveStatus = $state<{ problem: SaveProblem | undefined }>({ problem: undefined })

/** Says on screen that something wasn't saved. */
export function reportSaveProblem(what: string, error: unknown): void {
  saveStatus.problem = { what, error: error instanceof Error ? `${error.name}: ${error.message}` : String(error) }
}

export function dismissSaveProblem(): void {
  saveStatus.problem = undefined
}

/** Whether an error means the connection to the database was lost (worth reopening it once). */
const connectionLost = (error: unknown) => error instanceof Error && /DatabaseClosed|InvalidState|UnknownError|connection/i.test(`${error.name} ${error.message}`)

/**
 * Runs a save; if the database connection was lost, reopens it and tries once more. A failure that
 * remains is shown (`what`: what wasn't saved, e.g. "notes") and passed on. Once saved, other open
 * copies of the app are told what changed (`changed`: ui/otherTabs.ts).
 */
export async function saving<T>(what: string, save: () => Promise<T>, changed?: [ChangedKind, string?]): Promise<T> {
  const saved = (result: T) => {
    if (changed) {
      announceChange(...changed)
      stampAfterSave(changed[0], changed[1])
    }
    return result
  }
  try {
    return saved(await save())
  } catch (first) {
    if (connectionLost(first)) {
      try {
        if (!database.isOpen()) await database.open()
        return saved(await save())
      } catch (second) {
        reportSaveProblem(what, second)
        throw second
      }
    }
    reportSaveProblem(what, first)
    throw first
  }
}
