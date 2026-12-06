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

/** Remembers a choice on this device. */
export function savePref(key: string, value: unknown): void {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value))
  } catch {
    // Private browsing or full storage: the choice just isn't remembered.
  }
}
