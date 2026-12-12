// Tests for the content converter (tools/converter), using the real source files.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Block, ChoiceBlock, Entry, RepeatBlock, TrackBlock } from '../../src/core/model'
import { convertBasicMoves } from '../../tools/converter/basicMoves'
import * as convertModule from '../../tools/converter/convert'
import { convertAll, readSourceFile } from '../../tools/converter/convert'
import { basicMoveBoundaries, playbookCorrections } from '../../tools/converter/corrections'
import { cleanInline, slug, titleCase } from '../../tools/converter/inline'
import { unescapeText } from '../../tools/converter/markers'
import { convertMoveBody, findOwnRoll, splitBands, triggerPhrase, type BodyItem } from '../../tools/converter/moveBody'
import { convertPlaybook, readPick } from '../../tools/converter/playbook'
import { selfCheck } from '../../tools/converter/selfCheck'
import { playbookFiles } from '../../tools/converter/sourceFiles'

const basic = convertBasicMoves(readSourceFile('book1/player-moves.txt'), 'book1/player-moves.txt', basicMoveBoundaries)
const heavy = convertPlaybook(readSourceFile('book1/the-heavy.txt'), 'book1/the-heavy.txt', playbookCorrections['the-heavy'])

function entry(entries: Entry[], id: string): Entry {
  const found = entries.find((e) => e.id === id)
  if (!found) throw new Error(`no entry ${id}`)
  return found
}
function block<T extends Block['type']>(e: Entry, type: T, id?: string): Extract<Block, { type: T }> {
  const found = e.blocks.find((b) => b.type === type && (id === undefined || b.id === id))
  if (!found) throw new Error(`no ${type} block in ${e.id}`)
  return found as Extract<Block, { type: T }>
}
function allBlockIds(blocks: Block[]): string[] {
  return blocks.flatMap((b) => [b.id, ...(b.type === 'choice' ? b.options.flatMap((o) => allBlockIds(o.details ?? [])) : [])])
}

describe('inline text helpers', () => {
  it('resolves the source escapes', () => {
    expect(unescapeText('a\\\\b\\tc\\nd\\<e')).toBe('a\\b\tc\nd&lt;e')
  })
  it('joins bold-italic runs split at printed line breaks', () => {
    expect(cleanInline('When you <b><i>spill blood</i></b> <b><i>and more</i></b>, roll')).toBe('When you <b><i>spill blood and more</i></b>, roll')
  })
  it('makes stable ids and readable names', () => {
    expect(slug('PERSUADE (vs. NPCs)')).toBe('persuade-vs-npcs')
    expect(slug("Chirurgeon's tools")).toBe('chirurgeons-tools')
    expect(titleCase('CARVED OUT OF WOOD')).toBe('Carved Out of Wood')
    expect(titleCase('PERSUADE (VS. NPCS)')).toBe('Persuade (vs. NPCs)')
  })
})

describe('move text', () => {
  const items = (...lines: [BodyItem['kind'], string][]): BodyItem[] => lines.map(([kind, html], i) => ({ kind, html, line: i + 1 }))

  it('splits text at the result bands', () => {
    const { before, bands } = splitBands('roll +CON: <b>on a 10+</b>, rush; <b>on a 7-9</b>, winded; <b>on a 6-</b>, debility.')
    expect(before).toBe('roll +CON: ')
    expect(bands.map((b) => [b.key, b.html])).toEqual([
      ['strongHit', 'Rush'],
      ['weakHit', 'Winded'],
      ['miss', 'Debility.'],
    ])
  })

  it('takes the whole trigger phrase', () => {
    expect(triggerPhrase('When you <b><i>take up a stance</i></b> or <b><i>jump in</i></b>, roll')).toBe(
      'When you <b><i>take up a stance</i></b> or <b><i>jump in</i></b>',
    )
    expect(triggerPhrase('When you try to foil an action, roll...')).toBe('When you try to foil an action')
  })

  it('reads a roll split over two lines, and the hold it gives', () => {
    const blocks = convertMoveBody(
      items(
        ['paragraph', 'When you <b><i>defend</i></b>, roll'],
        ['paragraph', '+CON: <b>on a 10+</b>, hold 3 Readiness (or 4 with a shield); <b>on a 7-9</b>, hold 1 Readiness.'],
        ['paragraph', 'You can spend Readiness 1-for-1 to:'],
        ['bullet', 'Halve the damage'],
        ['paragraph', 'When you <b><i>attack</i></b>, lose any Readiness that you hold.'],
      ),
    )
    const roll = blocks.find((b) => b.type === 'roll')
    const hold = blocks.find((b) => b.type === 'hold')
    expect(roll).toMatchObject({ stats: ['CON'] })
    expect(hold).toMatchObject({ name: { en: 'Readiness' }, gain: { strongHit: 3, weakHit: 1 }, spendOptions: [{ en: 'Halve the damage' }] })
  })

  it('attaches a list to the band that ends with ":"', () => {
    const blocks = convertMoveBody(
      items(
        ['paragraph', 'When you <b><i>fight</i></b>, roll +STR: <b>on a 10+</b>, it works and pick 1:'],
        ['bullet', 'Avoid the attack'],
        ['bullet', 'Strike hard'],
        ['paragraph', '<b>On a 7-9</b>, it mostly works.'],
      ),
    )
    const results = blocks.find((b) => b.type === 'results')
    expect(results).toMatchObject({
      strongHit: { en: 'It works and pick 1:\n• Avoid the attack\n• Strike hard' },
      weakHit: { en: 'It mostly works.' },
    })
  })

  it('does not take "roll +STR instead of +CHA" for a roll', () => {
    const blocks = convertMoveBody(items(['paragraph', 'When you <b><i>threaten</i></b>, you can roll +STR instead of +CHA.']))
    expect(blocks.some((b) => b.type === 'roll')).toBe(false)
  })
})

describe('basic moves', () => {
  it('finds all ten, with no flags', () => {
    expect(basic.entries.map((e) => e.id)).toEqual([
      'move/defy-danger', 'move/aid', 'move/clash', 'move/defend', 'move/interfere',
      'move/know-things', 'move/let-fly', 'move/persuade-vs-npcs', 'move/persuade-vs-pcs', 'move/seek-insight',
    ])
    expect(basic.flags).toEqual([])
  })

  it('leaves out the advice for the GM', () => {
    const texts = basic.entries.flatMap((e) => e.blocks.flatMap((b) => (b.type === 'text' ? [b.text.en] : [])))
    for (const { endsBefore } of basicMoveBoundaries) expect(texts.some((t) => t.includes(endsBefore))).toBe(false)
    // Interfere's last option had GM text glued on; it is cut off.
    const interfere = entry(basic.entries, 'move/interfere')
    expect(interfere.blocks.filter((b) => b.type === 'text').at(-1)).toMatchObject({
      text: { en: 'Relent, change course, or otherwise allow their move to be foiled' },
    })
  })

  it('reads rolls and results', () => {
    expect(block(entry(basic.entries, 'move/defy-danger'), 'roll').stats).toEqual(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'])
    expect(block(entry(basic.entries, 'move/seek-insight'), 'results').list).toHaveLength(6)
    expect(block(entry(basic.entries, 'move/know-things'), 'results').eitherWay?.en).toContain('how do you know this')
    expect(block(entry(basic.entries, 'move/defend'), 'hold').gain).toEqual({ strongHit: 3, weakHit: 1 })
    expect(entry(basic.entries, 'move/aid').blocks.some((b) => b.type === 'roll')).toBe(false)
  })
})

describe('The Heavy', () => {
  const playbook = entry(heavy.entries, 'playbook/the-heavy')

  it('makes the playbook plus 27 moves', () => {
    expect(heavy.entries).toHaveLength(28)
    expect(block(playbook, 'entry-list').entryIds).toHaveLength(27)
  })

  it('has unique block ids in every entry', () => {
    for (const e of heavy.entries) {
      const ids = allBlockIds(e.blocks)
      expect(new Set(ids).size, e.id).toBe(ids.length)
    }
  })

  it('reads the choices', () => {
    const choices = playbook.blocks.filter((b): b is ChoiceBlock => b.type === 'choice')
    expect(choices.map((c) => [c.id, c.pick, c.minimumPick, c.options.length])).toEqual([
      ['background', 1, undefined, 3],
      ['instinct', 1, undefined, 5],
      ['appearance-1', 1, undefined, 3],
      ['appearance-2', 1, undefined, 3],
      ['appearance-3', 1, undefined, 4],
      ['appearance-4', 1, undefined, 3],
      ['origin', 1, undefined, 6],
      ['special-possessions', 2, undefined, 7],
      ['history-1', 2, 1, 7],
      ['history-2', 2, 1, 6],
      ['history-3', 2, 1, 7],
    ])
    const weapons = block(playbook, 'choice', 'special-possessions').options.find((o) => o.id === 'weapons-of-war')
    const nested = weapons?.details?.find((b) => b.type === 'choice')
    expect(nested).toMatchObject({ pick: 3, minimumPick: 0 })
    expect((nested as ChoiceBlock).options.map((o) => o.label.en)).toEqual(['Sword', 'Battleaxe', 'Warhammer', 'Mace or flail', 'Crossbow'])
  })

  it('reads the background moves', () => {
    const sheriff = block(playbook, 'choice', 'background').options[0]
    expect(sheriff.label.en).toBe('Sheriff')
    expect(sheriff.details?.find((b) => b.type === 'roll')).toMatchObject({ stats: ['CHA'] })
  })

  it('reads the stats', () => {
    expect(block(playbook, 'stats')).toMatchObject({ valuesToAssign: [2, 1, 1, 0, 0, -1], damageDie: 'd10', baseHp: 20 })
    expect(block(playbook, 'stats').debilities?.map((d) => d.stats)).toEqual([['STR', 'DEX'], ['INT', 'WIS'], ['CON', 'CHA']])
  })

  it('reads the move rules', () => {
    const checkbox = (id: string) => block(entry(heavy.entries, `move/the-heavy/${id}`), 'checkbox')
    expect(heavy.entries.filter((e) => e.kind === 'move' && block(e, 'checkbox').startsChecked).map((e) => e.id)).toEqual([
      'move/the-heavy/dangerous',
      'move/the-heavy/hard-to-kill',
    ])
    expect(checkbox('cut-from-granite').rule).toEqual({ minimumLevel: 6, requires: ['move/the-heavy/carved-out-of-wood'] })
    expect(checkbox('musclebound').rule).toEqual({ requiresStat: { stat: 'STR', minimum: 2 } })
    expect(checkbox('seasoned-warrior').rule).toEqual({ minimumLevel: 2, requiresPlaybook: 'playbook/the-heavy' })
    expect(checkbox('improved-stat').timesTakeable).toBe(3)
    expect(block(entry(heavy.entries, 'move/the-heavy/unstoppable'), 'track').maximum).toBe(5)
    expect(block(entry(heavy.entries, 'move/the-heavy/battle-joy'), 'results').miss?.en).toBe("Mark a debility but don't mark XP.")
    expect(block(entry(heavy.entries, 'move/the-heavy/hard-to-kill'), 'roll')).toMatchObject({ stats: ['CON'], allowNoStat: true })
  })
})

describe('pick instructions', () => {
  it('reads the different ways the book says how many to pick', () => {
    expect(readPick('… (pick 1 or 2)')).toMatchObject({ low: 1, high: 2, inBrackets: true })
    expect(readPick('(choose 2-3)')).toMatchObject({ low: 2, high: 3 })
    expect(readPick('What do you fear most? (choose 1, maybe 2)')).toMatchObject({ low: 1, high: 2 })
    expect(readPick('Choose 1 on each line, or make something up:')).toMatchObject({ low: 1, eachLine: true, inBrackets: false })
    expect(readPick('Answer at least 3 of the following questions:')).toMatchObject({ low: 3, atLeast: true })
    expect(readPick('And you ended up… (choose 1 or 2 per tale)')).toMatchObject({ low: 1, high: 2, perTale: true })
    expect(readPick('Pick 1 and a name to match')).toBeUndefined()
  })
})

describe('own rolls and stat swaps', () => {
  it('only takes a move\'s own roll', () => {
    expect(findOwnRoll('When you fight, roll +STR: on a 10+, …')?.stats).toBe('+STR')
    expect(findOwnRoll('you can roll +CON or +nothing (your choice). On a 7-9, …')?.stats).toBe('+CON or +nothing')
    expect(findOwnRoll('When you wield a weapon with grace, roll +DEX to Clash (instead of +STR).')).toBeUndefined()
    expect(findOwnRoll('When you are about to roll +CON and joke, you can roll +CHA instead.')).toBeUndefined()
    expect(findOwnRoll('When you Persuade a beast, you can choose to roll +WIS.')).toBeUndefined()
  })
})

describe('all playbooks', () => {
  const { outputs, flags } = convertAll(readSourceFile)
  const entries = (name: string): Entry[] => JSON.parse(outputs.get(`src/content/book1/${name}.json`) ?? '{"entries":[]}').entries

  it('converts all nine, with no failed self-check', () => {
    expect(playbookFiles).toHaveLength(9)
    for (const name of playbookFiles) expect(entries(name)[0].kind, name).toBe('playbook')
    expect(flags.filter((f) => f.file === 'self-check')).toEqual([])
  })

  it('ends every special possessions list with its own write-in line "(discuss with GM)"', () => {
    for (const name of playbookFiles) {
      const possessions = block(entries(name)[0], 'choice', 'special-possessions')
      const last = possessions.options.at(-1)
      expect(last, name).toMatchObject({ label: { en: '___' }, blank: true })
      const text = JSON.stringify(possessions.options.slice(0, -1))
      expect(text.includes('discuss with GM'), name).toBe(false)
    }
  })

  it('gives the bows and the crossbow a row of ammo to tick, and names the Marshal’s weapons', () => {
    const possessions = (name: string) => block(entries(name)[0], 'choice', 'special-possessions')
    const weaponsOf = (name: string) => possessions(name).options.find((o) => o.id === 'weapons-of-war')?.details?.find((b) => b.type === 'choice') as ChoiceBlock
    const ammo = (blocks: Block[] | undefined) => blocks?.find((b): b is TrackBlock => b.type === 'track')
    expect(ammo(weaponsOf('the-heavy').options.find((o) => o.id === 'crossbow')?.details)).toMatchObject({ label: { en: 'Ammo' }, maximum: 2 })
    expect(weaponsOf('the-marshal').options.map((o) => o.label.en)).toEqual(['Sword', 'Long spear', 'Battleaxe', 'Composite bow'])
    expect(ammo(weaponsOf('the-marshal').options.at(-1)?.details)).toMatchObject({ maximum: 2 })
    expect(ammo(possessions('the-ranger').options.find((o) => o.id === 'composite-bow')?.details)).toMatchObject({ maximum: 2 })
  })

  it('reads the less common rules', () => {
    const blessed = entries('the-blessed')
    expect(block(entry(blessed, 'move/the-blessed/call-the-spirits'), 'checkbox').startsChecked).toBe(true)
    expect(entry(blessed, 'playbook/the-blessed').blocks.filter((b) => b.type === 'choice' && b.id.startsWith('sacred-pouch-1-'))).toHaveLength(3)

    const hero = entries('the-would-be-hero')
    const potential = entry(hero, 'move/the-would-be-hero/potential-for-greatness')
    expect(potential.blocks.filter((b) => b.type === 'checkbox' && b.id.startsWith('box-'))).toHaveLength(6)
    expect(entry(hero, 'move/the-would-be-hero/undaunted').tags).toContain('asterisk')
    expect(block(entry(hero, 'move/the-would-be-hero/undaunted'), 'checkbox').rule).toEqual({
      minimumLevel: 6,
      replaces: 'move/the-would-be-hero/better-part-of-valor',
    })
    // A background's own list after a line ending with ":".
    const initiate = block(entry(blessed, 'playbook/the-blessed'), 'choice', 'background').options.find((o) => o.id === 'initiate')
    expect(initiate?.details?.find((b) => b.type === 'choice')).toMatchObject({ pick: 3, minimumPick: 2 })
    const missionary = block(entry(entries('the-judge'), 'playbook/the-judge'), 'choice', 'background').options.find((o) => o.id === 'missionary')
    const judges = missionary?.details?.find((b): b is ChoiceBlock => b.type === 'choice')
    expect(judges?.pick).toBe(4)
    expect(judges?.options.filter((o) => o.startsChecked).map((o) => o.id)).toEqual(['devin-from-marshedge', 'haeris-from-gordins-delve'])
    // …which must not swallow the moves after "pick 1:" and three plain boxes.
    expect(block(entry(entries('the-marshal'), 'playbook/the-marshal'), 'entry-list').entryIds).toHaveLength(24)
    expect(block(entry(entries('the-fox'), 'move/the-fox/skill-at-arms'), 'text').text.en).toContain('roll +DEX to Clash')
    expect(entry(entries('the-fox'), 'move/the-fox/skill-at-arms').blocks.some((b) => b.type === 'roll')).toBe(false)
    // ◇ in front of an item is its load; "◇◇ | ◇" marks are separate rows.
    expect(JSON.stringify(entries('the-heavy'))).toMatch(/"id":"sword","label":\{"en":"Sword"(,"de":"[^"]*")?\},"load":1/)
    const upWithPeople = entry(hero, 'move/the-would-be-hero/up-with-people').blocks.filter((b): b is TrackBlock => b.type === 'track')
    expect(upWithPeople.map((b) => [b.id, b.maximum])).toEqual([['marks-1', 2], ['marks-2', 1]])
  })

  it('reads the starting moves, with "either … or" choices and background moves', () => {
    const starting = (name: string) => block(entry(entries(name), `playbook/${name}`), 'starting-moves')
    expect(starting('the-heavy')).toMatchObject({
      moves: ['move/the-heavy/dangerous', 'move/the-heavy/hard-to-kill'],
      oneOf: [['move/the-heavy/armored', 'move/the-heavy/uncanny-reflexes']],
      ofChoice: 0,
    })
    // "if you take the Formidable move" is not a background move.
    expect(starting('the-heavy').fromBackground).toBeUndefined()
    expect(starting('the-fox')).toMatchObject({
      moves: [],
      oneOf: [['move/the-fox/ambush', 'move/the-fox/skill-at-arms'], ['move/the-fox/danger-sense', 'move/the-fox/perceptive']],
      ofChoice: 1,
      fromBackground: { 'a-life-of-crime': { oneOf: [['move/the-fox/burgle', 'move/the-fox/light-fingers']] } },
    })
    expect(starting('the-marshal')).toMatchObject({ backgroundCount: 'all', ofChoice: 1 })
    expect(starting('the-blessed').backgroundCount).toBe(1)
    expect(Object.keys(starting('the-seeker').fromBackground ?? {})).toEqual(['patriot', 'antiquarian', 'witch-hunter'])
  })

  it('keeps a background together when its text has a pick in the middle of a sentence', () => {
    const seeker = entry(entries('the-seeker'), 'playbook/the-seeker')
    expect(seeker.blocks.some((b) => b.id.startsWith('background-'))).toBe(false)
    const witchHunter = block(seeker, 'choice', 'background').options.find((o) => o.id === 'witch-hunter')
    const arcana = witchHunter?.details?.find((b): b is ChoiceBlock => b.type === 'choice')
    expect(arcana?.options.map((o) => [o.label.en, o.load])).toEqual([
      ['The Demonhide Cloak', 1],
      ['The Redwood Effigy', undefined],
      ['The Twisted Spear', 2],
    ])
    // …while an indented sub-list still ends before the next top-level line.
    const judge = entry(entries('the-judge'), 'playbook/the-judge')
    expect(block(judge, 'choice', 'special-possessions').options.map((o) => o.id)).toContain('scribes-tools')
  })

  it('reads requirements on another playbook\'s move and on all marks of a move', () => {
    expect(block(entry(entries('the-ranger'), 'move/the-ranger/alpha'), 'checkbox').rule?.requiresOneOf).toEqual([
      'move/the-ranger/wild-speech',
      'move/the-blessed/spirit-tongue',
    ])
    expect(block(entry(entries('the-would-be-hero'), 'move/the-would-be-hero/superior-stat'), 'checkbox').rule?.requiresAllMarks).toBe(
      'move/the-would-be-hero/potential-for-greatness',
    )
  })

  it('reads how often a move can be taken, and checks it against the text', () => {
    const marshal = entries('the-marshal')
    expect(block(entry(marshal, 'move/the-marshal/veteran-crew'), 'checkbox').timesTakeable).toBe(2)
    expect(block(entry(entries('the-would-be-hero'), 'move/the-would-be-hero/versatile'), 'checkbox').timesTakeable).toBe(4)
    expect(block(entry(entries('the-seeker'), 'move/the-seeker/conduit-of-power'), 'track').maximum).toBe(3)
    const broken = structuredClone(entry(marshal, 'move/the-marshal/arts-of-war'))
    delete block(broken, 'checkbox').timesTakeable
    expect(selfCheck([broken]).map((f) => f.message)).toContainEqual(expect.stringContaining('more than once'))
  })

  it('makes the Fox\'s tall tales a repeat block', () => {
    const fox = entry(entries('the-fox'), 'playbook/the-fox')
    const tales = fox.blocks.find((b): b is RepeatBlock => b.type === 'repeat')
    expect(tales?.label.en).toBe('Tall tales')
    const parts = tales!.blocks.filter((b): b is ChoiceBlock => b.type === 'choice')
    expect(parts.map((c) => [c.options.length, c.minimumPick ?? c.pick, c.pick])).toEqual([[7, 1, 1], [9, 1, 2], [5, 1, 5]])
    expect(parts[0].options[0]).toMatchObject({ id: 'got-lost-in', label: { en: '… got lost in' } })
    expect((parts[0].options[0].details?.[0] as ChoiceBlock).options).toHaveLength(6)
    expect(parts[1].options.filter((o) => o.blank).map((o) => o.label.en)).toEqual([
      '… running for your life from ___',
      '… getting ___ to fight them for you',
    ])
    expect(parts[2].label.en).toBe("But all you've got left to show for it is…")
    expect(tales!.blocks.at(-1)?.type).toBe('fill-in')
  })
})

describe('special, expedition, homefront and follower moves', () => {
  const { outputs, flags } = convertAll(readSourceFile)
  const entries = (name: string): Entry[] => JSON.parse(outputs.get(`src/content/book1/${name}.json`) ?? '{"entries":[]}').entries
  const all = ['special-moves', 'expedition-moves', 'homefront-moves', 'follower-moves'].flatMap(entries)

  it('finds all 26, with no spots to check', () => {
    expect(entries('special-moves').map((e) => e.name.en)).toEqual(['Advantage/disadvantage', 'Burn Brightly', 'End of Session', "Death's Door"])
    expect(entries('expedition-moves')).toHaveLength(10)
    expect(entries('homefront-moves')).toHaveLength(10)
    expect(entries('follower-moves')).toHaveLength(2)
    expect(flags.filter((f) => !f.entryId?.startsWith('insert/'))).toEqual([])
  })

  it('reads steading rolls and "+STAT"', () => {
    const roll = (id: string) => block(entry(all, id), 'roll')
    expect(roll('move/muster')).toMatchObject({ stats: [], steadingStat: 'Population' })
    expect(roll('move/trade-and-barter').steadingStat).toBe('Prosperity')
    expect(roll('move/deploy').steadingStat).toBe('Defenses')
    expect(roll('move/struggle-as-one').stats).toHaveLength(6)
    // One roll per season: kept as text.
    expect(entry(all, 'move/seasons-change').blocks.every((b) => b.type === 'text')).toBe(true)
  })

  it('reads results that go on past a marker', () => {
    const results = block(entry(all, 'move/trade-and-barter'), 'results')
    expect(results.eitherWay).toBeUndefined()
    expect(results.weakHit?.en).not.toContain('</b>')
    expect(results.miss?.en).toBe("Don't mark XP. If you want to acquire/sell it, you'll need to travel to ___ or wait until next season, and then try again.")
  })

  it('ends each move before the advice for the GM, and joins broken lines', () => {
    const levelUp = entry(all, 'move/level-up')
    const text = levelUp.blocks.flatMap((b) => (b.type === 'text' ? [b.text.en] : []))
    expect(text.at(-1)).toMatch(/^6\) Review your Instinct and Appearance/)
    expect(text.join(' ')).toContain('3) Choose a new move from your class playbook')
    expect(block(entry(all, 'move/return-triumphant'), 'text').text.en).toContain('increase Fortunes by 1.')
  })
})

describe('inserts', () => {
  const { outputs } = convertAll(readSourceFile)
  const entries = (name: string): Entry[] => JSON.parse(outputs.get(`src/content/book1/${name}.json`) ?? '{"entries":[]}').entries

  it('explains Cost on the follower sheets with a hint right before it', () => {
    for (const name of ['animal-companion', 'crew']) {
      const blocks = entries(name)[0].blocks
      const at = blocks.findIndex((b) => b.id === 'cost')
      expect(blocks[at - 1], name).toMatchObject({ type: 'text', style: 'hint' })
    }
    // The Followers form says it in the Cost line itself (2026-12-12): "what keeps them following you".
    const followers = entries('followers')[0].blocks.find((b): b is RepeatBlock => b.type === 'repeat')
    expect(followers?.blocks.find((b) => b.id === 'cost')).toMatchObject({ type: 'choice', label: { en: 'Cost: what keeps them following you' } })
  })

  it('makes each insert an entry with its own moves', () => {
    for (const name of ['invocations', 'ghost', 'revenant', 'thrall']) {
      const [insert, ...moves] = entries(name)
      expect(insert).toMatchObject({ id: `insert/${name}`, kind: 'insert' })
      expect(moves.every((m) => m.tags.includes('insert-move') && m.id.startsWith(`move/${name}/`)), name).toBe(true)
    }
    expect(entries('invocations')).toHaveLength(11)
    expect(block(entries('invocations')[0], 'text').text.en).toBe('Lightbearer, you start knowing 2 Invocations.')
  })

  it('ticks the moves you get, and reads consequences with their requirements', () => {
    const ghost = entries('ghost')
    expect(block(entry(ghost, 'move/ghost/unliving'), 'checkbox').startsChecked).toBe(true)
    expect(block(entry(ghost, 'move/ghost/breakdown'), 'checkbox').startsChecked).toBeUndefined()
    expect(block(entry(ghost, 'move/ghost/unstable'), 'checkbox').rule?.requires).toEqual(['move/ghost/breakdown'])
    expect(block(entry(ghost, 'move/ghost/poltergeist'), 'track').maximum).toBe(4)
    const lists = ghost[0].blocks.filter((b) => b.type === 'entry-list')
    expect(lists.map((b) => [b.label.en, b.type === 'entry-list' && b.entryIds.length])).toEqual([['Moves', 3], ['Consequences', 8]])
    expect(block(ghost[0], 'choice', 'terrible-purpose').options.map((o) => o.id)).toEqual(['longing', 'vengeance', 'duty'])
  })

  it('keeps a move\'s "(pick 1):" list inside the move, and reads write-in lines', () => {
    const thrall = entries('thrall')
    expect(thrall[0].blocks.some((b) => b.type === 'text' && b.style === 'bullet')).toBe(false)
    expect(entry(thrall, 'move/thrall/speak-truth-whisper-secrets').blocks.filter((b) => b.type === 'text' && b.style === 'bullet')).toHaveLength(4)
    expect(block(thrall[0], 'fill-in').label.en).toBe('Name your master here, along with any titles that you know:')
    expect(block(thrall[0], 'choice', 'impulse').options).toHaveLength(8)
  })

  it('reads the Animal Companion types with their stats and traits', () => {
    const [companion, ...moves] = entries('animal-companion')
    const type = block(companion, 'choice', 'type')
    expect(type.options.map((o) => o.label.en.split(' ')[0])).toEqual(['Bird', 'Critter', 'Brute', 'Predator', 'Steed'])
    const bird = type.options[0]
    expect(bird.details?.find((b) => b.type === 'stats')).toMatchObject({ baseHp: 5, armor: 1, damageDie: 'd4' })
    const traits = bird.details?.find((b): b is ChoiceBlock => b.type === 'choice')
    expect(traits?.pick).toBe(5) // "Pick 4 more" plus tiny, printed ticked
    expect(traits?.options.length).toBeGreaterThan(4)
    expect(bird.blank).toBe(true)
    const legend = block(companion, 'choice', 'each-time-you-take-beast-of-legend-pick-1')
    expect(legend).toMatchObject({ pick: 2, minimumPick: 0 })
    // Beast of Legend's boost goes into each type's write-in trait, so it stacks (and works for the Brute).
    expect(legend.options[1].alsoTicks?.options).toHaveLength(5)
    expect(legend.options[1].alsoTicks?.options).toContain('brute-bear-boar-wolverine-aurochs-drake-traits/write-in')
    expect(legend.options[1].alsoTicks?.writes?.en).toBe('+4 HP, +1 armor')
    expect(traits?.options.at(-1)).toMatchObject({ id: 'write-in', label: { en: '___' }, blank: true })
    expect(moves.map((m) => m.name.en)).toContain('Loyal to the End')
  })

  it('reads the Crew: group pre-ticked, exceptional needs Heroes to the Last, inventory with load', () => {
    const [crew] = entries('crew')
    const tags = block(crew, 'choice', 'tags')
    expect(tags.pick).toBe(3)
    expect(tags.options.find((o) => o.id === 'group')?.startsChecked).toBe(true)
    expect(block(crew, 'checkbox', 'exceptional').rule?.requires).toEqual(['move/the-marshal/heroes-to-the-last'])
    const inventory = block(crew, 'choice', 'inventory')
    expect(inventory.options.map((o) => o.load)).toEqual([1, 1, 1, 2, 2, 1, 1, 1, 1, 1, 2, 2, 2])
    // As printed on p. 144: the bow's 2 ammo circles, 36 uses of supplies (6 for each of the crew).
    expect(inventory.options[2].label.en).toContain('○ low ammo, ○ all out')
    expect(inventory.options[2].details?.[0]).toMatchObject({ type: 'track', maximum: 2 })
    expect(inventory.options[6].details?.[0]).toMatchObject({ type: 'track', maximum: 36 })
    // Their gear is theirs, not the Marshal's.
    expect(inventory.followersOwn).toBe(true)
  })

  it('makes the Crew’s individuals a form: name, tag and traits to pick, each with a line to write on', () => {
    const [crew] = entries('crew')
    const individuals = block(crew, 'repeat', 'individuals')
    const [name, tag, traits] = individuals.blocks as ChoiceBlock[]
    expect(name.options.map((o) => o.label.en)).toEqual(['Aled', 'Culhwich', 'Eira', 'Gerat', 'Glaw', 'Harri', 'Lowri', 'Mervyn', 'Nesta', '___'])
    expect(tag.options).toHaveLength(25)
    expect(tag.options[0].label.en).toBe('<i>animal-lover</i>')
    expect(traits).toMatchObject({ pick: 3, minimumPick: 1 })
    expect(traits.options.find((o) => o.label.en === 'crush on ___')?.blank).toBe(true)
    expect(traits.options).toHaveLength(24)
  })

  it('gives the companion’s traits 2 more picks for each Magnificent Specimen', () => {
    const [companion] = entries('animal-companion')
    const types = block(companion, 'choice', 'type')
    for (const type of types.options) {
      expect(type.details?.find((b) => b.type === 'choice')).toMatchObject({ extraPicks: { moveId: 'move/the-ranger/magnificent-specimen', each: 2 } })
    }
  })

  it('reads each Initiate of Danu with stats, damage, HP and a choice per line', () => {
    const [initiates] = entries('initiates-of-danu')
    const afon = initiates.blocks.filter((b) => b.id.startsWith('afon/'))
    expect(afon.find((b) => b.type === 'stats')).toMatchObject({ baseHp: 8, armor: 2, damageDie: 'd6' })
    expect(afon.find((b) => b.id === 'afon/damage')).toMatchObject({ text: { en: '<b>Damage</b> bronze hatchet d6 (<i>hand</i>)' } })
    expect(afon.find((b): b is TrackBlock => b.id === 'afon/hp')?.maximum).toBe(8)
    expect(afon.filter((b) => b.type === 'choice').map((b) => b.type === 'choice' && b.options.length)).toEqual([4, 3, 3, 3]) // pronouns: he, she, they, ___; then "comes and goes / in the Wood / a hut near town" (p. 145)
  })

  it("splits the Initiates' where-they-live lines as printed, one box each (Book I p. 145, OQ 94 a)", () => {
    const [initiates] = entries('initiates-of-danu')
    const labels = (id: string) => block(initiates, 'choice', id).options.map((o) => o.label)
    expect(labels('afon/line-2')).toEqual([
      { en: 'comes and goes', de: 'kommt und geht' },
      { en: 'in the Wood', de: 'im Wald' },
      { en: 'a hut near town', de: 'eine Hütte nahe dem Dorf' },
    ])
    expect(labels('gwendyl/line-2').map((l) => l.en)).toEqual(['a big family', 'has taken you in', 'lives alone'])
    expect(labels('gwendyl/line-2')[1].de).toBe('hat dich aufgenommen')
  })

  it('makes every printed line (___) in an option or box a blank to write in', () => {
    const hero = entries('the-would-be-hero')[0]
    const shield = block(hero, 'choice', 'special-possessions').options.find((o) => o.id === 'a-shield-bearing-s-crest')
    expect(shield?.blank).toBe(true)
    const move = entry(entries('the-would-be-hero'), 'move/the-would-be-hero/potential-for-greatness')
    const greatness = move.blocks.filter((b) => b.type === 'checkbox' && /^box-\d$/.test(b.id))
    expect(greatness.length).toBe(6)
    expect(greatness.every((b) => b.type === 'checkbox' && b.blank)).toBe(true)
    const ranger = block(entries('the-ranger')[0], 'choice', 'special-possessions').options.find((o) => o.blank && o.label.en === '___')
    expect(ranger?.id).toBe('write-in')
    expect(block(entries('the-lightbearer')[0], 'choice', 'praise-the-day-5').options.some((o) => o.blank)).toBe(true)
  })

  it('ends the follower sheets\' Tags, Instinct and Cost lists and the Thrall\'s impulses with a write-in', () => {
    const writeIn = { id: 'write-in', label: { en: '___', de: '___' }, blank: true }
    const [crew] = entries('crew')
    for (const id of ['instinct', 'cost']) expect(block(crew, 'choice', id).options.at(-1), id).toEqual(writeIn)
    // The Crew prints 3 lines under Tags (Book I p. 144).
    expect(block(crew, 'choice', 'tags').options.filter((o) => o.blank).map((o) => o.id)).toEqual(['write-in', 'write-in-2', 'write-in-3'])
    const [companion] = entries('animal-companion')
    for (const id of ['instinct', 'cost']) expect(block(companion, 'choice', id).options.at(-1), id).toEqual(writeIn)
    expect(block(entries('thrall')[0], 'choice', 'impulse').options.at(-1)).toEqual(writeIn)
  })

  it('gives pronouns a fourth option to write in, and each Initiate a box to mark (Book I p. 145)', () => {
    const [initiates] = entries('initiates-of-danu')
    for (const id of ['enfys', 'afon', 'gwendyl', 'olwin', 'seren']) {
      expect(block(initiates, 'choice', `${id}/pronouns`).options.map((o) => o.id), id).toEqual(['he', 'she', 'they', 'write-in'])
      expect(block(initiates, 'checkbox', `${id}/picked`).pickGroup, id).toEqual({ id: 'fellow-initiates', pick: 3, minimumPick: 2 })
    }
  })

  it('has no pronouns on the playbooks (the book has none), and a write-in on each appearance line', () => {
    for (const name of playbookFiles) {
      const blocks = entries(name)[0].blocks
      expect(blocks.some((b) => b.id === 'pronouns'), name).toBe(false)
      const lines = blocks.filter((b) => b.type === 'choice' && b.id.startsWith('appearance'))
      expect(lines.length, name).toBeGreaterThan(0)
      for (const line of lines) expect(line.type === 'choice' && line.options.at(-1)?.blank, `${name} ${line.id}`).toBe(true)
    }
  })

  it('turns the introduction questions into fields to write the answer in (Book I p. 116)', () => {
    for (const name of playbookFiles) {
      const questions = entries(name)[0].blocks.filter((b) => b.id.startsWith('question-'))
      expect(questions.length, name).toBe(8)
      for (const q of questions) expect(q.type === 'fill-in' && q.multiline, `${name} ${q.id}`).toBe(true)
    }
  })

  it('ticks the trait each Animal Companion type comes with, on top of "Pick N more" (Book I p. 143)', () => {
    const type = block(entries('animal-companion')[0], 'choice', 'type')
    const ticked = type.options.map((o) => {
      const traits = o.details?.find((b): b is ChoiceBlock => b.type === 'choice')
      return [traits?.options.filter((t) => t.startsChecked).map((t) => t.id), traits?.pick]
    })
    expect(ticked).toEqual([[['tiny'], 5], [['tiny'], 6], [['tough'], 4], [['fierce'], 4], [['large'], 5]])
  })

  it('ends every playbook\'s Instinct list with a line to write in', () => {
    for (const name of playbookFiles) expect(block(entries(name)[0], 'choice', 'instinct').options.at(-1)?.blank, name).toBe(true)
  })

  it('makes the Followers sheet a repeatable form by the book’s recipe (2026-12-12)', () => {
    const [followers] = entries('followers')
    const repeat = followers.blocks[0] as RepeatBlock
    expect(followers.blocks).toHaveLength(1)
    expect(repeat.type).toBe('repeat')
    expect(repeat.blocks.map((b) => b.id)).toEqual(['name', 'tags-hint', 'useful-tags', 'problematic-tags', 'mixed-tags', 'tags', 'exceptional', 'group', 'hp-base', 'hp-extra', 'max-hp', 'hp', 'armor-base', 'armor-extra', 'armor', 'damage-die', 'damage', 'range', 'instinct', 'moves', 'cost', 'loyalty', 'follower-gear', 'gear', 'notes'])
    // The questions without "(pick 1)" or markup; the answers as printed ("Weak/frail/soft"), tags closed.
    const hpBase = repeat.blocks.find((b) => b.id === 'hp-base') as ChoiceBlock
    expect(hpBase.label.en).toBe('How resilient are they?')
    expect(hpBase.options[0].label.en).toBe('Weak/frail/soft: 3 HP')
    const hpExtra = repeat.blocks.find((b) => b.id === 'hp-extra') as ChoiceBlock
    expect(hpExtra.options[1].label.de).toBe('Er ist <i>groß</i>: +4 HP')
    const range = repeat.blocks.find((b) => b.id === 'range') as ChoiceBlock
    expect(range.options.map((o) => o.id)).toEqual(['hand', 'close', 'reach', 'near', 'far', 'thrown'])
    expect(repeat.blocks.find((b) => b.id === 'follower-gear')).toMatchObject({ type: 'choice', followersOwn: true })
  })
})

describe('gear', () => {
  const { outputs } = convertAll(readSourceFile)
  const entries = (name: string): Entry[] => JSON.parse(outputs.get(`src/content/book1/${name}.json`) ?? '{"entries":[]}').entries

  it('makes every inventory item its own entry, with load, tags as printed and use boxes', () => {
    const [insert, ...items] = entries('inventory')
    expect(insert).toMatchObject({ id: 'insert/inventory', kind: 'insert' })
    expect(items.every((i) => i.kind === 'item' && i.id.startsWith('item/'))).toBe(true)
    expect(block(entry(items, 'item/maul'), 'item')).toMatchObject({ load: 2, details: { en: 'iron (<i>close</i>, <i>forceful</i>, <i>awkward</i>)' } })
    expect(block(entry(items, 'item/oil-lamp'), 'track')).toMatchObject({ label: { en: 'Hours' }, maximum: 3 })
    // Two items on one line, and a name in two words.
    expect(items.map((i) => i.id)).toEqual(expect.arrayContaining(['item/rope', 'item/shovel', 'item/blanket', 'item/change-of-clothes']))
    expect(entry(items, 'item/knife-or-dagger').name.en).toBe('Knife or dagger')
  })

  it('keeps small items apart (no load) and reads the insert\'s rules', () => {
    const [insert, ...items] = entries('inventory')
    const small = items.filter((i) => i.tags.includes('small-item'))
    expect(small.map((i) => i.name.en)).toEqual(expect.arrayContaining(['Awl', 'Bowstring', 'Sawdust', 'Tallow']))
    expect(small.every((i) => block(i, 'item').load === 0 && block(i, 'item').small)).toBe(true)
    expect(block(insert, 'entry-list', 'small-items').entryIds).toHaveLength(small.length)
    expect(block(insert, 'choice', 'load').options.map((o) => o.id)).toEqual(['light-load', 'normal-load', 'heavy-load'])
    expect(block(insert, 'track', 'undefined').maximum).toBe(9)
    expect(block(insert, 'track', 'undefined-small').maximum).toBe(6)
    // Lines to write your own items on: 3 with ◇, 5 with ◇◇; 8 for small items.
    expect(block(insert, 'choice', 'possessions').options.map((o) => o.load)).toEqual([1, 1, 1, 2, 2, 2, 2, 2])
    expect(block(insert, 'choice', 'other-small-items').options.every((o) => o.blank)).toBe(true)
    expect(block(insert, 'choice', 'prosperity').options.map((o) => o.id)).toEqual(['minus-1', 'plus-0', 'plus-1', 'plus-2', 'plus-3'])
  })

  it('reads the circles after an item as boxes to mark off (as printed on p. 142)', () => {
    const items = entries('inventory')
    expect(block(entry(items, 'item/extra-arrows'), 'item').details?.en).toBe('(<i>x</i> piercing, ○ plenty left, ○ low ammo, ○ all out)')
    expect(block(entry(items, 'item/extra-arrows'), 'track')).toMatchObject({ label: { en: 'Ammo' }, maximum: 3 })
    expect(block(entry(items, 'item/sling'), 'track').maximum).toBe(2)
    expect(block(entry(items, 'item/supplies'), 'track')).toMatchObject({ label: { en: 'Uses' }, maximum: 6 })
  })

  const arcana = (name: string): Entry[] => JSON.parse(outputs.get(`src/content/book2/${name}.json`) ?? '{"entries":[]}').entries

  it('converts every arcanum, with its second side hidden', () => {
    const major = arcana('major-arcana').filter((e) => e.kind === 'arcanum')
    const minor = arcana('minor-arcana').filter((e) => e.kind === 'arcanum')
    expect([major.length, minor.length]).toEqual([18, 64])
    for (const a of [...major, ...minor]) {
      const firstHidden = a.blocks.findIndex((b) => b.hidden)
      expect(firstHidden, a.id).toBeGreaterThan(0)
      // Once hidden, the rest of the arcanum is hidden too.
      expect(a.blocks.slice(firstHidden).every((b) => b.hidden), a.id).toBe(true)
    }
  })

  it('reads a minor arcanum: unknown side with unlock steps, known side with tags, tracks and rolls', () => {
    const sword = entry(arcana('minor-arcana'), 'arcanum/flaming-sword')
    expect(sword.blocks[0]).toMatchObject({ type: 'text', style: 'heading', text: { en: 'A rusty steel blade' } })
    expect(sword.blocks.filter((b) => b.id.startsWith('unlock-'))).toHaveLength(3)
    expect(block(sword, 'item', 'item')).toMatchObject({ load: 1, details: { en: '<i>close</i>, <i>crude</i>' } })
    expect(block(sword, 'track', 'blaze')).toMatchObject({ maximum: 5, hidden: true })
    const branch = entry(arcana('minor-arcana'), 'arcanum/the-silver-branch')
    expect(block(branch, 'roll').stats).toEqual(['CHA'])
    // A servant's tags stay text, its numbers are a stat block.
    const protector = entry(arcana('minor-arcana'), 'arcanum/bronze-protector')
    expect(protector.blocks.filter((b) => b.type === 'item')).toHaveLength(1)
    expect(block(protector, 'stats')).toMatchObject({ baseHp: 13, armor: 3, damageDie: '1d8' })
  })

  it('reads a major arcanum: front moves and marks, hidden mysteries and Consequences', () => {
    const all = arcana('major-arcana')
    const scepter = entry(all, 'arcanum/red-scepter')
    expect(block(scepter, 'track', 'marks').maximum).toBe(4)
    expect(block(scepter, 'entry-list', 'moves').entryIds).toEqual(['move/red-scepter/inflame'])
    expect(block(scepter, 'entry-list', 'mystery-moves')).toMatchObject({ hidden: true, entryIds: ['move/red-scepter/burning-hatred', 'move/red-scepter/fanning-the-flames'] })
    expect(scepter.blocks.filter((b) => b.id.startsWith('consequence-'))).toHaveLength(9)
    expect(block(entry(all, 'move/red-scepter/inflame'), 'checkbox').startsChecked).toBe(true)
    expect(entry(all, 'move/red-scepter/burning-hatred').blocks.every((b) => b.hidden)).toBe(true)
    // The Codex's spells are moves too.
    expect(block(entry(all, 'arcanum/hectumel-codex'), 'entry-list', 'mystery-moves').entryIds).toHaveLength(4)
  })

  it('puts the playbooks\' special possessions into the inventory', () => {
    for (const name of playbookFiles) {
      expect(block(entries(name)[0], 'choice', 'special-possessions').addsToInventory, name).toBe(true)
    }
  })
})

describe('generated files', () => {
  it('are up to date with the converter (run "npm run content:convert" if this fails)', () => {
    for (const [path, content] of convertAll(readSourceFile).outputs) {
      // Line endings may differ when git converts them on checkout.
      expect(readFileSync(join(process.cwd(), path), 'utf8').replace(/\r\n/g, '\n'), path).toBe(content)
    }
  })
})

describe('GM content and monsters (step 1.2d)', () => {
  const { outputs } = convertAll(readSourceFile)
  const gm: Entry[] = JSON.parse(outputs.get('src/content/book1/gm.json') ?? '{"entries":[]}').entries
  const monsters: Entry[] = JSON.parse(outputs.get('src/content/book2/monsters.json') ?? '{"entries":[]}').entries
  const monster = (name: string) => {
    const found = monsters.find((e) => e.name.en === name)
    if (!found) throw new Error(`no monster ${name}`)
    return found
  }
  const texts = (e: Entry) => e.blocks.filter((b) => b.type === 'text').map((b) => (b.type === 'text' ? b.text.en : ''))

  it('has the other GM move lists: exploration, homefront and the threat types (Book I pp. 284–287, 317, 502)', () => {
    expect(gm.filter((e) => e.tags.includes('exploration-gm-move')).map((e) => e.name.en)).toEqual([
      'Provide a choice of paths', 'Hint at more than meets the eye', 'Offer riches at a price', 'Present a discovery',
      'Point to a looming danger', 'Introduce a danger, person, or faction', 'Bar the way',
    ])
    expect(gm.filter((e) => e.tags.includes('homefront-gm-move'))).toHaveLength(10)
    const threats = gm.filter((e) => e.tags.includes('threat-move'))
    expect(threats.map((e) => e.name.en)).toEqual(['Affliction', 'Beast', 'Institution', 'MacGuffin', 'Magical entity', 'Rabble', 'Villain', 'Wildcard'])
    // Each threat move is its own part: the first text, then one bullet per move.
    expect(entry(gm, 'gm-move/threat/beast').blocks.filter((b) => b.type === 'text' && b.style === 'bullet')).toHaveLength(9)
  })

  it('has the agenda, the 13 basic GM moves and the 13 principles, each with only the start of its explanation', () => {
    expect(entry(gm, 'principle/agenda').blocks.filter((b) => b.id.startsWith('goal-'))).toHaveLength(3)
    expect(gm.filter((e) => e.tags.includes('gm-move'))).toHaveLength(13)
    expect(gm.filter((e) => e.tags.includes('gm-principle'))).toHaveLength(13)
    // "This is one of your most versatile moves." is too short alone: the next paragraph comes with it.
    expect(texts(entry(gm, 'gm-move/announce-trouble-future-or-offscreen'))).toHaveLength(2)
    // A paragraph leading into a list keeps the list (Book I p. 182).
    expect(texts(entry(gm, 'gm-move/use-up-their-resources'))).toHaveLength(5)
    // No examples (they are in quotes, after a separator).
    for (const e of gm) for (const t of texts(e)) expect(t, e.id).not.toMatch(/^<i>"/)
  })

  it('makes each monster its own entry, tagged with region and type', () => {
    expect(monsters.length).toBe(181)
    expect(new Set(monsters.map((e) => e.id)).size).toBe(monsters.length)
    for (const e of monsters) {
      expect(e.tags.filter((t) => t.startsWith('region/')), e.id).toHaveLength(1)
      // One type each; two only for "either corrupted or emanation" (the Servants of Daagon)
      expect(e.tags.filter((t) => t.startsWith('type/')), e.id).toHaveLength(e.id === 'monster/servants-of-daagon' ? 2 : 1)
    }
    expect(monster('Auntie Sallow').tags).toEqual(expect.arrayContaining(['region/fae', 'type/fae', 'solitary', 'large']))
    // The source's icon names checked against the printed icons (Book I p. 392).
    expect(monster('Ferocedes Ogran, ghostly Forge Lord').tags).toContain('type/maker')
    expect(monster('Gingkara').tags).toContain('type/spirit-construct')
    expect(monster('The Pale Hunter').tags).toContain('type/unknown-origin')
    expect(monster('Hand of Daagon').tags).toContain('type/emanation')
    // "either corrupted or emanation": in both categories (decided 2026-12-06)
    expect(monster('Servants of Daagon').tags).toEqual(expect.arrayContaining(['type/corrupted', 'type/emanation']))
    expect(monster('"Typical" Fomoraij').tags).toContain('type/corrupted')
    expect(monster('The Quiet Twins').tags).toContain('type/undead')
  })

  it('splits glued stat lines and reads damage as rule data', () => {
    const blush = monster('Blush-of-Dawn')
    expect(block(blush, 'stats')).toMatchObject({ baseHp: 12, armor: 4, damage: [{ dice: 'd8', advantage: 'disadvantage', tags: ['hand'], label: { en: 'fiery touch' } }] })
    expect(block(blush, 'text', 'hp-armor').text.en).toBe('<b>HP</b> 12; <b>Armor</b> 4 (resilience), 0 vs. iron')
    const bear = monster('The Bear of Winter')
    expect(block(bear, 'stats').damage).toEqual([{ dice: 'd12', bonus: 5, label: { en: 'bite or maul', de: 'Biss oder Prankenhieb' }, tags: ['close', 'hand', 'reach', 'forceful', 'grabby', 'messy'], piercing: 1 }])
    expect(block(bear, 'text', 'instinct').text.en).toBe('<b>Instinct</b> to protect his status and holdings')
    expect(block(monster('Cougar'), 'stats').baseHp).toBe(12) // "HP 12," with a comma
    // A broken instinct line (The Whitefang Mountains): "…cleanse the world of the | Howling Curse".
    expect(block(monster('Shantyara'), 'text', 'instinct').text.en).toBe('<b>Instinct</b> to cleanse the world of the Howling Curse')
  })

  it('keeps several instincts with their own moves, and each move as its own part', () => {
    const wee = monster('Wee folk')
    const ids = wee.blocks.map((b) => b.id)
    expect(ids.filter((id) => id.startsWith('instinct'))).toEqual(['instinct-1', 'instinct-2', 'instinct-3'])
    expect(ids.indexOf('move/dart-about-on-agile-wings')).toBeLessThan(ids.indexOf('instinct-1'))
    expect(ids.filter((id) => id.startsWith('move/'))).toHaveLength(9)
    // Stalwart, Ambitious and Circumspect, the first glued to the special qualities line.
    expect(monster('Judge of Aratis').blocks.filter((b) => b.id.startsWith('instinct'))).toHaveLength(3)
  })

  it('reads the player moves printed with a monster, and checked corrections', () => {
    expect(block(monster('Glasbren'), 'roll').stats).toEqual(['CHA'])
    expect(block(monster('Grwgnach'), 'roll').stats).toEqual(['WIS']) // "Then, roll +WIS"
    expect(monster('Hillfolk rider').source).toMatchObject({ book: 'II', page: 234 })
    // The Base archon's 1d12 tables come after a separator but belong to it (p. 302).
    expect(texts(monster('Base archon'))).toContain('1 To seek out and destroy')
  })
})

describe('German (step 1.2e)', () => {
  const { outputs } = convertAll(readSourceFile)
  const file = (path: string): Entry[] => JSON.parse(outputs.get(path) ?? '{"entries":[]}').entries

  it('attaches German to the same ids as English, from the lines the text was made from', () => {
    const heavy = file('src/content/book1/the-heavy.json')
    expect(heavy[0].name).toEqual({ en: 'The Heavy', de: 'Der Haudegen' })
    const background = block(heavy[0], 'choice', 'background')
    expect(background.label.de).toBe('Hintergrund')
    expect(background.options[0].label).toEqual({ en: 'Sheriff', de: 'Sheriff' })
    // A result band cut from a line keeps its piece of the German line, starting with a capital.
    const results = background.options[0].details?.find((b) => b.type === 'results')
    expect(results?.type === 'results' && results.weakHit?.de).toMatch(/^Müssen sie 1 wählen:\n• Tun, was du sagst/)
  })

  it('translates triggers and a monster label put back in front', () => {
    const basic = file('src/content/book1/basic-moves.json')
    expect(block(entry(basic, 'move/defy-danger'), 'trigger').text.de).toMatch(/^Wenn <b><i>Gefahr droht/)
    const monsters = file('src/content/book2/monsters.json')
    expect(block(monsters.find((e) => e.name.en === 'Auntie Sallow')!, 'text', 'instinct').text.de).toMatch(/^<b>Instinkt<\/b> /)
  })

  it('gives German to every text: from the source, or translated by hand where it has none', () => {
    const { translationCoverage } = convertModule
    expect(translationCoverage.missed).toEqual([])
    expect(translationCoverage.translated).toBe(translationCoverage.total)
  })

  it('names the debilities in German (the source keeps them in English)', () => {
    const labels = JSON.stringify(file('src/content/book1/the-heavy.json'))
    expect(labels).toContain('{"en":"weakened","de":"geschwächt"}')
    expect(labels).toContain('{"en":"dazed","de":"benommen"}')
    expect(labels).toContain('{"en":"miserable","de":"elend"}')
  })

  it('corrects the source pairs that are shifted by one (the Would-be Hero, "destined")', () => {
    const hero = file('src/content/book1/the-would-be-hero.json')
    const labels = JSON.stringify(hero)
    expect(labels).toContain('{"en":"water","de":"Wasser"}')
    expect(labels).toContain('{"en":"the Fae","de":"die Fae"}')
  })

  it('gives a field where you name something that stays (Terrible Purpose, arcanum boxes), not in moves', () => {
    for (const name of ['ghost', 'revenant']) {
      const text = JSON.stringify(file(`src/content/book1/${name}.json`))
      expect(text).toContain('"type":"fill-in","label":{"en":"Name the person or persons who must pay."')
      expect(text).toContain('"type":"fill-in","label":{"en":"Name the task you refuse to leave undone."')
    }
    const storm = JSON.stringify(file('src/content/book2/major-arcana.json')) + JSON.stringify(file('src/content/book2/minor-arcana.json'))
    expect(storm).toMatch(/"id":"consequence-3","type":"checkbox","label":\{"en":"Name an NPC[^}]*\}[^{}]*"blank":true/)
    expect(JSON.stringify(file('src/content/book1/the-blessed.json'))).not.toContain('"type":"fill-in","label":{"en":"Name an additional')
  })

  it('gives every Inventory item a German name (the same word only where German says it so)', () => {
    const items = file('src/content/book1/inventory.json')
    const same = items.filter((e) => e.name.de === e.name.en).map((e) => e.name.en)
    expect(same).toEqual(['Whisky', 'Sack'])
  })

  it('splits the German of two offerings the source glued together (the Blessed)', () => {
    const labels = JSON.stringify(file('src/content/book1/the-blessed.json'))
    expect(labels).toContain('{"en":"pure rain water","de":"reines Regenwasser"}')
    expect(labels).toContain('{"en":"metal nails/tools","de":"Nägel/Werkzeug aus Metall"}')
  })
})

describe('content fixes checked against the books (morning run 2026-12-07)', () => {
  const { outputs } = convertAll(readSourceFile)
  const file = (path: string): Entry[] => JSON.parse(outputs.get(path) ?? '{"entries":[]}').entries
  const arcana = file('src/content/book2/major-arcana.json')
  const find = (id: string) => arcana.find((e) => e.id === id)

  it("prints the Ranger's composite bow on one line, as the Marshal's (Book I p. 131)", () => {
    const text = JSON.stringify(file('src/content/book1/the-ranger.json'))
    expect(text).toContain('(<i>far</i>, +1 damage, <i>x</i> piercing; ○ low ammo, ○ all out)')
    expect(text).toContain('(<i>fern</i>, +1 Schaden, <i>x</i> durchdringend; ○ wenig Munition, ○ leer)')
    expect(text).not.toContain('composite-bow/text-2')
  })

  it("gives the Blood-quenched Sword's blood-rage its three boxes (Book II p. 553)", () => {
    const blocks = find('arcanum/blood-quenched-sword')!.blocks
    expect(blocks.find((b) => b.id === 'consequence-1')).toMatchObject({ type: 'checkbox', timesTakeable: 3 })
    expect(blocks.find((b) => b.id === 'consequence-2')).not.toHaveProperty('timesTakeable')
  })

  it("keeps Battery's text with the move and its box as a track (Book II p. 575)", () => {
    const battery = find('move/azure-hand/battery')!
    expect(battery.blocks.map((b) => b.type)).toEqual(['checkbox', 'track', 'text'])
    expect(JSON.stringify(battery.blocks)).toContain('store the energy in the staff itself')
    expect(JSON.stringify(find('arcanum/azure-hand')!.blocks)).not.toContain('store the energy in the staff itself')
  })

  it('makes Mastered Words a heading over the Words, not a move (Book II p. 569)', () => {
    expect(find('move/ineffable-words/mastered-words')).toBeUndefined()
    const blocks = find('arcanum/ineffable-words')!.blocks
    const at = blocks.findIndex((b) => b.id === 'heading/mastered-words')
    expect(at).toBeGreaterThan(0)
    expect(blocks[at + 1]).toMatchObject({ type: 'entry-list', entryIds: ['move/ineffable-words/seal', 'move/ineffable-words/purify', 'move/ineffable-words/gather', 'move/ineffable-words/empower'] })
  })
})

describe('content audit against the books (2026-12-08)', () => {
  const { outputs } = convertAll(readSourceFile)
  const text = (path: string) => outputs.get(path) ?? ''

  it("gives a possession's uses and a lantern's hours a row of circles to tick, taken out of the text (Book I pp. 107–135; 9.1, OQ 92 c)", () => {
    for (const name of playbookFiles) {
      expect(text(`src/content/book1/${name}.json`)).not.toMatch(/\([◇○]+ (uses|hours|Anwendungen|Stunden)\b/)
    }
    expect(text('src/content/book1/the-heavy.json')).toContain('skins of fine whisky (grants advantage to Persuade), copper tubes, malt, ◇◇ firkins')
    const fox = (JSON.parse(text('src/content/book1/the-fox.json')).entries as Entry[])[0]
    const stash = block(fox, 'choice', 'special-possessions').options.find((o) => o.id === 'hidden-stash-uses')!
    expect(stash.label).toEqual({ en: 'Hidden stash', de: 'Geheimes Versteck' })
    expect(stash.details?.at(-1)).toEqual({ id: 'special-possessions/hidden-stash-uses/uses', type: 'track', label: { en: 'Uses', de: 'Anwendungen' }, style: 'boxes', shape: 'circle', maximum: 3 })
    const kit = block(fox, 'choice', 'special-possessions').options.find((o) => o.id === 'burglars-kit')!
    expect(kit.details?.find((b) => b.type === 'track')).toMatchObject({ label: { en: 'Lantern: hours', de: 'Laterne: Stunden' }, maximum: 5, shape: 'circle' })
    expect(text('src/content/book1/the-fox.json')).toContain('◇ a lantern (<i>close</i>, <i>area</i>)')
  })

  it("gives the Seeker's major arcanum line its two boxes (Book I p. 136)", () => {
    const seeker = text('src/content/book1/the-seeker.json')
    expect(seeker).toContain('mark 1 □ or ○ on the front of its insert.')
    expect(seeker).toContain('kreuze 1 □ oder ○ auf der Vorderseite seines Beiblatts an.')
    expect(seeker).not.toContain('insert.◇')
  })

  it('reads Wards & Bindings\' "on 10+", and Burgle\'s "Then, on a 10+ …" and its miss (Book I pp. 107, 110)', () => {
    const results = (path: string, id: string) =>
      (JSON.parse(text(path)).entries as Entry[]).find((e) => e.id === id)!.blocks.find((b) => b.type === 'results') as Extract<Block, { type: 'results' }>
    const wards = results('src/content/book1/the-blessed.json', 'move/the-blessed/wards-and-bindings')
    expect(wards.strongHit?.en).toBe('They will hold as long as the signs remain unmarred (and the affected creature can do nothing to affect them directly)')
    const burgle = results('src/content/book1/the-fox.json', 'move/the-fox/burgle')
    expect(burgle.strongHit?.en).toContain('Also pick 2:\n• You got away clean, rousing no suspicion')
    expect(burgle.strongHit?.de).toContain('Wähle zusätzlich 2:\n• Du bist sauber davongekommen')
    expect(burgle.weakHit?.en).toContain('Also pick 1:\n• You got away clean, rousing no suspicion')
    // The list goes under the 10+ too in every move like it (OQ 92 b): Ambush, Forage, …
    const ambush = results('src/content/book1/the-fox.json', 'move/the-fox/ambush')
    expect(ambush.strongHit?.en).toBe(
      'Deal your damage and pick 2:\n• Deal +1d4 damage\n• Stop them from making noise/raising an alarm\n• Slip away before they can react\n• Create an opportunity; you or an ally gains advantage on the next move to act on it',
    )
    expect(ambush.weakHit?.en).toContain('pick 1:\n• Deal +1d4 damage')
    expect(burgle.miss?.en).toBe("You either make it back but with trouble in tow, or you're missing in action (your call).")
  })

  it('keeps the box in Have What You Need, joins "a/ b" line breaks, and names the moves in German (Book I pp. 326, 464)', () => {
    const expedition = text('src/content/book1/expedition-moves.json')
    expect(expedition).toContain('mark an additional small item/slot (□).')
    expect(expedition).toContain('ein zusätzliches Feld (□) anzukreuzen.')
    expect(text('src/content/book1/follower-moves.json')).toContain('Resist acting on their instinct/tags/traits')
    expect(text('src/content/book2/monsters.json')).toContain(' w/ advantage')
    for (const [path, de] of [
      ['src/content/book1/basic-moves.json', 'Erkenntnis suchen'],
      ['src/content/book1/expedition-moves.json', 'Nahrung suchen'],
      ['src/content/book1/homefront-moves.json', 'Einen Plan schmieden'],
    ]) {
      expect(text(path)).toContain(`"de": "${de}"`)
    }
  })

  it('writes German names in German capitalisation: first word and nouns only (OQ 93 b, 98 a; docs/GERMAN_NAMES.md)', () => {
    const name = (path: string, id: string) => (JSON.parse(text(path)).entries as Entry[]).find((e) => e.id === id)!.name.de
    expect(name('src/content/book1/basic-moves.json', 'move/defy-danger')).toBe('Gefahr trotzen')
    expect(name('src/content/book1/basic-moves.json', 'move/know-things')).toBe('Dinge wissen')
    expect(name('src/content/book1/the-heavy.json', 'move/the-heavy/hard-to-kill')).toBe('Schwer zu töten')
    expect(name('src/content/book1/the-ranger.json', 'move/the-ranger/call-the-shot')).toBe('Der gezielte Schuss')
    // Proper names keep their capitals (the places set by hand on 2026-12-07).
    expect(text('src/content/book2/places.json')).toContain('"de": "Die Goldene Eiche"')
    expect(text('src/content/book1/basic-moves.json')).not.toContain('Gefahr Trotzen')
  })

  it('counts nouns from the German text, with word families and an adjective before a noun', async () => {
    const { countMidSentence, germanNameCase } = await import('../../tools/converter/germanCase')
    const counts = countMidSentence(['Du siehst die tiefen Wesen und die Wesen der Tiefe.', 'Ein gezielter Wurf trifft das Ziel, wenn du trotzt.', 'Dein gezielter Schlag sitzt.'], [])
    expect(germanNameCase('Die Tiefen Wesen Rufen', counts)).toBe('Die tiefen Wesen Rufen')
    expect(germanNameCase('Der Gezielte Wurf', counts)).toBe('Der gezielte Wurf')
    expect(germanNameCase('Gefahr Trotzen', counts)).toBe('Gefahr Trotzen') // "trotzen" never seen: kept, shown in the list
    expect(germanNameCase('Das Ziel Trotzt', counts)).toBe('Das Ziel trotzt')
  })

  it("keeps a move's text after its own boxes with the move: Strange Appetites, Well Versed (Book I pp. 151, 135)", () => {
    const move = (path: string, id: string) => (JSON.parse(text(path)).entries as Entry[]).find((e) => e.id === id)!
    const appetites = JSON.stringify(move('src/content/book1/revenant.json', 'move/revenant/strange-appetites').blocks)
    expect(appetites).toContain('heal damage equal to half your max HP or clear a debility.')
    const versed = JSON.stringify(move('src/content/book1/the-seeker.json', 'move/the-seeker/well-versed').blocks)
    expect(versed).toContain('you can ask the GM a follow-up question of your choice (even on a 6-).')
    expect(JSON.stringify(move('src/content/book1/the-seeker.json', 'playbook/the-seeker').blocks)).not.toContain('follow-up question of your choice')
  })

  it('reads the arcana results as printed (Book II pp. 510–574)', () => {
    const arcana = [...JSON.parse(text('src/content/book2/major-arcana.json')).entries, ...JSON.parse(text('src/content/book2/minor-arcana.json')).entries] as Entry[]
    const results = (id: string, n = 0) => arcana.find((e) => e.id === id)!.blocks.filter((b) => b.type === 'results')[n] as Extract<Block, { type: 'results' }>
    // "(as on a 7-9)" inside the miss is no band of its own.
    expect(results('arcanum/ring-of-daagon').miss?.en).toBe("Spend their Loyalty or mark a consequence and they'll eventually go (as on a 7-9); otherwise, this batch breaks free of your control and are no longer followers.")
    expect(results('arcanum/ring-of-daagon').weakHit?.en).toBe('They go, but take their time and likely do some harm on their way')
    // A miss printed after the list (and after a sentence between).
    expect(results('arcanum/staff-of-the-lidless-orb').miss?.en).toMatch(/^The orb shows you a terrible vision/)
    expect(results('arcanum/sublime-words').miss?.en).toMatch(/^It stokes greed/)
    expect(results('arcanum/norubas-ice-sphere').miss?.en).toMatch(/^Your connection to your body weakens/)
    // No band ends in the "but"/"and" that leads into the next one.
    expect(JSON.stringify(arcana.flatMap((e) => e.blocks.filter((b) => b.type === 'results')))).not.toMatch(/(<b>)?(but|and)(<\/b>)?(\\n|")/)
    const minor = text('src/content/book2/minor-arcana.json')
    expect(minor).toContain('"Stagger a few steps away from you"')
    expect(minor).toContain('acquire a ◇ pouch of powdered cinnabar (1d4+8 uses, Value 2)')
  })

  it("prints the places' uses and hours as circles (Book II pp. 278, 467)", () => {
    const places = text('src/content/book2/places.json')
    expect(places).not.toMatch(/◇+ (uses|hours|Anwendungen|Stunden)\b/)
    expect(places).toContain('Spare parts for a wagon/cart (axles, wheels, etc.; ○○○ uses, <i>immobile</i>)'.replace('<i>immobile</i>', 'immobile'))
    expect(places).toContain('an orange light (<i>reach</i>, <i>area</i>, ○○○ hours)')
    expect(places).toContain('◇, <i>reach</i>, <i>area</i>, ○○○○○ hours, Value 2')
  })

  it('writes "Special quality" where a monster has only one (Book II pp. 61, 205, 209, 235)', () => {
    const monsters = text('src/content/book2/monsters.json')
    expect(monsters).toContain('<b>Special quality</b> climbs and jumps like a squirrel')
    expect(monsters).toContain('<b>Special quality</b> extremely long neck')
    expect(monsters).toContain('<b>Special qualities</b> spirit sight; telepathic')
  })

  it("fixes Deep Insight's doubled comma (Book I p. 135)", () => {
    expect(text('src/content/book1/the-seeker.json')).toContain('one additional question, not limited to the list')
    expect(text('src/content/book1/the-seeker.json')).not.toContain(',,')
  })

  it('words the steading improvements as printed (Book I pp. 156–159)', () => {
    const steading = readFileSync(join(__dirname, '../../src/content/steading.json'), 'utf8')
    expect(steading).toContain('the steading marks diminished (disadvantage to Deploy, Muster, or Pull Together)')
    expect(steading).toContain('on a 6-, pick 1 from the list below, or pick 2 and gain 1d4 Surplus.')
    expect(steading).toContain('For each tactic below, you must then Pull Together, requiring a season of drills and 1 Surplus:')
  })

  it('gives All in the Wrist its two ammo circles and clean text (Book I p. 110)', () => {
    const wrist = (JSON.parse(text('src/content/book1/the-fox.json')).entries as Entry[]).find((e) => e.id === 'move/the-fox/all-in-the-wrist')!
    expect(wrist.blocks.find((b) => b.type === 'track')).toMatchObject({ maximum: 2, label: { en: 'a few left, out', de: 'ein paar übrig, leer' } })
    const first = wrist.blocks.find((b) => b.type === 'text') as Extract<Block, { type: 'text' }>
    expect(first.text.en.startsWith('Any knife or dagger')).toBe(true)
    expect(first.text.de?.startsWith('Jedes Messer')).toBe(true)
  })
})

describe('content audit, second pass (2026-12-08)', () => {
  const { outputs } = convertAll(readSourceFile)
  const entries = (path: string) => {
    const json = JSON.parse(outputs.get(path) ?? '{"entries":[]}')
    return (Array.isArray(json) ? json : json.entries) as Entry[]
  }
  const allResults = (entry: Entry) => {
    const found: Extract<Block, { type: 'results' }>[] = []
    const visit = (value: unknown) => {
      if (!value || typeof value !== 'object') return
      if (Array.isArray(value)) return value.forEach(visit)
      if ((value as Block).type === 'results') found.push(value as Extract<Block, { type: 'results' }>)
      Object.values(value).forEach(visit)
    }
    visit(entry.blocks)
    return found
  }
  const find = (path: string, id: string) => entries(path).find((e) => e.id === id)!

  it("keeps Amulets & Talismans' closing rule out of the miss (Book I p. 106)", () => {
    const [results] = allResults(find('src/content/book1/the-blessed.json', 'move/the-blessed/amulets-and-talismans'))
    expect(results.miss).toEqual({ en: 'They suffer the harm normally.', de: 'Erleidet sie den Schaden ganz normal.' })
  })

  it('reads "In any case, …" after the bands as going with every hit (All Is Illuminated, Book I p. 122)', () => {
    const [results] = allResults(find('src/content/book1/the-lightbearer.json', 'move/the-lightbearer/all-is-illuminated'))
    expect(results.weakHit?.en).toBe('Ask them 1 question from the list.')
    expect(results.eitherWay).toEqual({ en: 'They must answer truthfully.', de: 'Es muss wahrheitsgemäß geantwortet werden.' })
  })

  it("splits Invoke the Sun God's last consequence from the pointer to the Invocations insert (Book I p. 122)", () => {
    const move = find('src/content/book1/the-lightbearer.json', 'move/the-lightbearer/invoke-the-sun-god')
    const texts = move.blocks.filter((b) => b.type === 'text') as Extract<Block, { type: 'text' }>[]
    expect(texts.at(-2)?.text.en).toBe('You must bask in sunlight for an hour or so before using that Invocation again')
    expect(texts.at(-1)).toMatchObject({ style: 'paragraph', text: { en: 'See the <b>Invocations</b> insert for details.' } })
    expect(allResults(move)[0].list?.at(-1)?.en).toBe('You must bask in sunlight for an hour or so before using that Invocation again')
  })

  it('drops the "Also," that leads into the next band (The Broom\'s Lullaby, Book II p. 537)', () => {
    const broom = entries('src/content/book2/minor-arcana.json').find((e) => e.name.en === "The Broom's Lullaby")!
    const [results] = allResults(broom)
    expect(results.weakHit?.en.endsWith('if harmed or threatened.')).toBe(true)
    expect(results.weakHit?.de?.endsWith('gedroht wird.')).toBe(true)
    expect(results.strongHit?.en).toContain('if harmed or threatened.\nYou can hold their attention')
  })
})

describe('more dice buttons (9.2)', () => {
  const { outputs } = convertAll(readSourceFile)
  const entries = (file: string): Entry[] => JSON.parse(outputs.get(`src/content/${file}.json`) ?? '{"entries":[]}').entries

  it('rolls the Thrall with its Favor track, and asks how much Favor is spent', () => {
    const thrall = entries('book1/thrall')
    const favor = { entryId: 'move/thrall/favor', blockId: 'marks' }
    expect(block(entry(thrall, 'move/thrall/dark-succor'), 'roll').trackStat).toMatchObject({ ...favor, label: { en: 'Favor' } })
    expect(block(entry(thrall, 'move/thrall/dark-succor'), 'roll').trackStat?.spend).toBeUndefined()
    for (const id of ['red-wrath', 'torments-blessing']) {
      expect(block(entry(thrall, `move/thrall/${id}`), 'roll').trackStat, id).toMatchObject({ ...favor, spend: { min: 1, max: 3 } })
    }
    block(entry(thrall, 'move/thrall/favor'), 'track', 'marks')
  })

  it('gives a roll printed inside a move its own dice button and results', () => {
    const poltergeist = entry(entries('book1/ghost'), 'move/ghost/poltergeist')
    const ids = poltergeist.blocks.map((b) => b.id)
    expect(ids).toContain('text-3/roll')
    expect(ids.indexOf('text-3/results')).toBe(ids.indexOf('text-3/roll') + 1)
  })

  it('gives the places their local moves with result bands', () => {
    const places = entries('book2/places')
    const rolls = places.flatMap((p) => p.blocks.filter((b) => b.type === 'roll').map((b) => ({ p, b })))
    expect(rolls.length).toBeGreaterThanOrEqual(10)
    for (const { p, b } of rolls) {
      const next = p.blocks[p.blocks.indexOf(b) + 1]
      expect(next?.type, `${p.id} ${b.id}`).toBe('results')
    }
    const marshedge = places.find((p) => p.id.includes('marshedge'))!
    const lists = marshedge.blocks.filter((b): b is Extract<Block, { type: 'results' }> => b.type === 'results')
    expect(lists.some((r) => /Pick 2:\n• /.test(r.strongHit?.en ?? ''))).toBe(true)
  })
})
