// Small view choices remembered on this device only (not part of a character file):
// which columns are shown on a PC (INTERFACE.md A2), which move categories are shown per character.

const prefix = 'stonetop-companion/'

/** Reads a remembered choice, or the default if there is none (or it can't be read). */
export function loadPref<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(prefix + key)
    return saved === null ? fallback : (JSON.parse(saved) as T)
  } catch {
    return fallback
  }
}

/**
 * Forgets the choices remembered for a character or campaign that was deleted (code review 2026-12-09,
 * finding 11): its roll history (`rolls/<id>`, the GM's `rolls/gm:<id>`), the board shown
 * (`board/<id>`) and the Moves tab's order and folds (`moves-…/<id>`); for a deleted board, its pan and
 * zoom (`board-view/<board id>`, step 10.4).
 */
export function forgetPrefsOf(id: string): void {
  try {
    const gone: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key?.startsWith(prefix)) continue
      const rest = key.slice(prefix.length).split('/').slice(1).join('/')
      if (rest === id || rest === `gm:${id}`) gone.push(key)
    }
    for (const key of gone) localStorage.removeItem(key)
  } catch {
    // Storage that can't be read has nothing to forget.
  }
}

/** Remembers a choice on this device. */
export function savePref(key: string, value: unknown): void {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value))
  } catch {
    // Private browsing or full storage: the choice just isn't remembered.
  }
}
