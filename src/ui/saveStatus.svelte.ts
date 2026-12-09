// When saving fails (code review 2026-12-09, finding 6). Only characters used to say so; a failed save of
// notes, the steading, boards, the fight or the library went unnoticed. Every save now goes through
// `saving()`: one retry after reopening the database (it can be closed under the app, e.g. by a newer
// version in another tab, or by iOS after a long time in the background); if it still fails, the
// banner at the bottom of every screen (SaveBanner) says what wasn't saved.
import { database } from './database'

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
 * remains is shown (`what`: what wasn't saved, e.g. "notes") and passed on.
 */
export async function saving<T>(what: string, save: () => Promise<T>): Promise<T> {
  try {
    return await save()
  } catch (first) {
    if (connectionLost(first)) {
      try {
        if (!database.isOpen()) await database.open()
        return await save()
      } catch (second) {
        reportSaveProblem(what, second)
        throw second
      }
    }
    reportSaveProblem(what, first)
    throw first
  }
}
