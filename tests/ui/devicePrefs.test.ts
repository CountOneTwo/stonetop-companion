// A deleted character or campaign leaves no remembered choices behind (review 2026-12-09, finding 11).
import { describe, expect, it } from 'vitest'
import { forgetPrefsOf, loadPref, savePref } from '../../src/ui/devicePrefs'

const store = new Map<string, string>()
globalThis.localStorage ??= {
  get length() {
    return store.size
  },
  key: (i: number) => [...store.keys()][i] ?? null,
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
} as Storage

describe('forgetting a deleted record', () => {
  it("removes its rolls, board and Moves tab choices, and nobody else's", () => {
    savePref('rolls/c1', [1])
    savePref('rolls/gm:camp', [2])
    savePref('board/camp', 'b1')
    savePref('moves-order/c1', ['a'])
    savePref('rolls/c2', [3])
    savePref('columns', ['sheet'])
    forgetPrefsOf('c1')
    forgetPrefsOf('camp')
    expect(loadPref('rolls/c1', null)).toBeNull()
    expect(loadPref('rolls/gm:camp', null)).toBeNull()
    expect(loadPref('board/camp', null)).toBeNull()
    expect(loadPref('moves-order/c1', null)).toBeNull()
    expect(loadPref('rolls/c2', null)).toEqual([3])
    expect(loadPref('columns', null)).toEqual(['sheet'])
  })
})
