// The threat types and their GM moves (Book I, "Threats", pp. 284–287). The source project has no
// text for this chapter, so it is typed here from the book (the text is CC BY-SA 4.0, like the rest).
// Only the basic version, like the basic GM moves (CONTENT.md 5): each type's first sentences and its
// list of moves; the example threats are left out. One entry per type; each move is its own part with
// an id, so it can be pinned to the GM board on its own.
import type { Block, Entry } from '../../src/core/model'
import { english, slug } from './inline'

type ThreatType = { name: string; page: number; about: string; moves: string[] }

export const threatTypes: ThreatType[] = [
  {
    name: 'Affliction',
    page: 284,
    about: 'Afflictions aren’t people or monsters or tangible things. They’re behaviors, circumstances, or conditions that make people suffer, bring them into conflict, or just make them worry and fret.',
    moves: [
      'Worsen or quicken',
      'Spread to others/suck others in',
      'Mutate, take on a new form/aspect',
      'Eat away at something/someone',
      'Strip someone of honor/dignity',
      'Drive someone to desperation',
      'Justify selfishness, neglect',
      'Drive a wedge between people',
      'Cause delusion, stubbornness, foolishness',
      'Sow panic or despair',
      'Trigger shortages, hoarding',
      'Prompt violence, hatred, blame',
    ],
  },
  {
    name: 'Beast',
    page: 284,
    about: 'Beasts are monsters, animals, or NPCs driven by basic need and instinct.',
    moves: [
      'Show up where it’s not wanted',
      'Stalk or pursue prey',
      'Protect its home or family',
      'Make a show of strength, aggression',
      'Build or expand a nest/den/lair',
      'Modify its environment',
      'Flee or panic or rage',
      'Consume something (or someone)',
      'Grow or diminish, in size or numbers',
    ],
  },
  {
    name: 'Institution',
    page: 285,
    about: 'Institutions are people, groups, or positions that have power within a community (or multiple communities).',
    moves: [
      'Sway public opinion',
      'Put someone in their place',
      'Change a rule, law, or custom',
      'Acquire leverage, resources, influence',
      'Denounce something or someone',
      'Support a course of action',
      'Recruit new members or minions',
      'Squabble amongst themselves',
      'Change leadership',
      'Negotiate a deal or treaty',
      'Send someone else to do their dirty work',
    ],
  },
  {
    name: 'MacGuffin',
    page: 285,
    about: 'MacGuffins are things—objects, places, even secrets—that stir up conflict.',
    moves: [
      'Reveal a secret',
      'Draw attention to itself',
      'Point to something else',
      'Generate envy/fear/discord',
      'Weigh heavily, become a burden',
      'Be the target of theft',
      'Go missing',
      'Perform its function, heedlessly',
      'Fail at the worst possible moment',
      'Leave its mark on someone or thing',
      'Become something greater, or lesser',
    ],
  },
  {
    name: 'Magical entity',
    page: 286,
    about: 'Magical entities include spirits, many Fae, the Things Below, even gods or their agents. They are beings that live and breathe magic and power, for whom mundane concerns like food and shelter are alien or superfluous.',
    moves: [
      'Spy on someone, unseen/from afar',
      'Sense powerful longings/emotions',
      'Appear in glimpses, dreams, visions',
      'Offer service, secrets, power',
      'Demand an oath or sacrifice',
      'Lay a curse',
      'Twist a bargain to its favor',
      'Send forth minions to do its bidding',
      'Shape its environs, per its nature',
      'Pursue alien goals',
      'Foster rivalries with similar powers',
      'Grow or diminish in strength',
    ],
  },
  {
    name: 'Rabble',
    page: 286,
    about: 'A rabble is a group, with or without a leader, united by emotion, blood, or circumstance rather than by any sort of common purpose or goal.', // the book: "rather than by of any sort of"
    moves: [
      'Grow or gather in numbers',
      'Claim territory or resources',
      'Fall under a (new) leader’s sway',
      'Undergo internal turmoil',
      'Make a show of strength/numbers',
      'Declare an enemy or an alliance',
      'Turn on one of their own',
      'Overwhelm a position or a weaker group',
      'Despoil, loot, pillage, burn',
      'Refuse to be controlled/contained',
      'Disperse, scatter, flee',
    ],
  },
  {
    name: 'Villain',
    page: 287,
    about: 'Villains are just the worst. They are individuals with the ruthlessness, drive, and power to make life awful for any number of other people.',
    moves: [
      'Grasp power, recklessly',
      'Gain followers or allies',
      'Find someone’s weakness',
      'Make an offer, with strings attached',
      'Demand concessions, obedience, or respect',
      'Make threats, veiled or not',
      'Outmaneuver their enemies',
      'Attack cautiously, holding reserves',
      'Attack ruthlessly, with little warning',
      'Reveal preparations made in advance',
      'Sacrifice another to advance a goal',
      'Betray an ally or a trust',
      'Take a prisoner',
      'Do the unthinkable',
    ],
  },
  {
    name: 'Wildcard',
    page: 287,
    about: 'Wildcards are individuals who cause trouble because they’re a mystery. Or because the PCs care about them but can’t trust them. Or because they’re opposed to the PCs, but aren’t necessarily bad people.',
    moves: [
      'Aggressively pursue their instinct',
      'Show their worth, or lack thereof',
      'Display the contents of their heart',
      'Provide advice/aid, wanted or not',
      'Reveal a secret, or keep one closely',
      'Draw attention to themselves/others',
      'Appear unannounced',
      'Act strangely (for them)',
      'Bear witness',
      'Tell stories (true or not)',
      'Make/keep/break/demand a promise',
      'Force an issue or a confrontation',
      'Stand resolute and refuse to budge',
    ],
  },
]

/** One entry per threat type: "GM moves for afflictions", its first sentences, then the moves. */
export function convertThreatMoves(): Entry[] {
  return threatTypes.map((type) => ({
    id: `gm-move/threat/${slug(type.name)}`,
    kind: 'move',
    source: { type: 'book', book: 'I', page: type.page },
    name: english(type.name),
    tags: ['threat-move'],
    links: [],
    blocks: [
      { id: 'text', type: 'text', style: 'paragraph', text: english(type.about) },
      ...type.moves.map((move): Block => ({ id: slug(move), type: 'text', style: 'bullet', text: english(move) })),
    ],
  }))
}
