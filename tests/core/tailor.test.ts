// Book text tailored to the character (step 8.5f): Level Up's steps 4 and 5 only for those they speak to.
import { describe, expect, it } from 'vitest'
import type { CheckboxBlock, Entry, TextBlock } from '../../src/core/model'
import { stepConditions, tailoredEntry } from '../../src/core/tailor'
import { valueReference } from '../../src/core/sheet'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entryOf = (id: string) => all.find((e) => e.id === id)
const levelUp = entryOf('move/level-up')!
const steps = (entry: Entry) => entry.blocks.filter((b): b is TextBlock => b.type === 'text' && /^\d\)/.test(b.text.en)).map((b) => b.text.en.slice(0, 20))
const reader = (playbookId: string, extra: Partial<{ insertIds: string[]; values: Record<string, never | boolean> }> = {}) => ({ playbookId, insertIds: [], values: {}, ...extra })

describe('tailored book text', () => {
  it('every condition names blocks, playbooks, moves and inserts that exist', () => {
    for (const [entryId, blocks] of Object.entries(stepConditions)) {
      const entry = entryOf(entryId)!
      for (const [blockId, condition] of Object.entries(blocks)) {
        expect(entry.blocks.some((b) => b.id === blockId)).toBe(true)
        for (const id of [...(condition.playbooks ?? []), ...(condition.moves ?? []), ...(condition.inserts ?? [])]) expect(entryOf(id), id).toBeDefined()
      }
    }
  })

  it('leaves out steps 4 and 5 for the Heavy and renumbers the last step', () => {
    const shown = tailoredEntry(levelUp, reader('playbook/the-heavy'), entryOf)
    expect(steps(shown)).toEqual(['1) Subtract 6 + twic', '2) Increase your lev', '3) Choose a new move', '4) Review your Insti'])
    const last = shown.blocks.at(-1) as TextBlock
    expect(last.text.de?.startsWith('4) Überprüfe')).toBe(true)
  })

  it('keeps step 4 for the Blessed and step 5 for the Lightbearer', () => {
    expect(steps(tailoredEntry(levelUp, reader('playbook/the-blessed'), entryOf)).map((s) => s.slice(3, 13))).toEqual(['Subtract 6', 'Increase y', 'Choose a n', 'If you are', 'Review you'])
    const lightbearer = steps(tailoredEntry(levelUp, reader('playbook/the-lightbearer'), entryOf))
    expect(lightbearer[3]).toBe('4) If you are the Li')
    expect(lightbearer).toHaveLength(5)
  })

  it('keeps a step for a character with the move or insert it names', () => {
    const initiate = entryOf('move/the-seeker/initiate-of-the-secret-arts')!
    const taken = { [valueReference(initiate.id, (initiate.blocks[0] as CheckboxBlock).id)]: true }
    expect(steps(tailoredEntry(levelUp, reader('playbook/the-seeker', { values: taken }), entryOf))[3]).toBe('4) If you are the Bl')
    expect(steps(tailoredEntry(levelUp, reader('playbook/the-heavy', { insertIds: ['insert/invocations'] }), entryOf))[3]).toBe('4) If you are the Li')
  })

  it('leaves other entries alone', () => {
    const other = entryOf('move/the-heavy/hard-to-kill') ?? all.find((e) => e.kind === 'move' && e.id !== levelUp.id)!
    expect(tailoredEntry(other, reader('playbook/the-heavy'), entryOf)).toBe(other)
  })
})
