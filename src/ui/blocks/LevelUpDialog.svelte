<!--
  Levelling up (step 4.3, the Level Up homefront move): first the move's own steps from the book and
  the reminder that it happens in a quiet stretch at home; "Level up now" subtracts the XP and raises
  the level. Then the new move to choose: the playbook's moves the character now qualifies for, and
  the moves of its inserts, as cards to tick (the list stays as it was when it opened, so a ticked
  move stays in view). "Undo level up" puts XP and level back and unticks what was ticked here.
  On an even level, the extras (decided 2026-12-06, the user): an Invocation to learn (the
  Lightbearer), and how much Stock the Blessed's pouch now holds (its boxes grow by themselves).
-->
<script lang="ts">
  import type { Entry } from '../../core/model'
  import { textIn } from '../../core/model'
  import { tailoredEntry } from '../../core/tailor'
  import { evenLevelExtras, levelState, levelUpChanges, newMoveChoices, takenMoves } from '../../core/levelUp'
  import type { ValueChange } from '../../core/creation'
  import { bookLanguage } from '../../texts/language.svelte'
  import { entriesTagged } from '../../content/library'
  import { t } from '../../texts/texts'
  import BlockList from './BlockList.svelte'
  import EntryCard from './EntryCard.svelte'
  import { useSheet } from './sheetContext'
  import { lowerChanges, statRaiseMax } from '../../core/statRaise'
  import { timesTicked } from '../../core/sheet'
  import type { CheckboxBlock } from '../../core/model'

  let { playbook, open = $bindable(false) }: { playbook: Entry; open?: boolean } = $props()
  const sheet = useSheet()
  let dialog: HTMLDialogElement | undefined = $state()
  let stage: 'confirm' | 'moves' = $state('confirm')
  let before: ValueChange[] = $state([])
  let choices: { playbook: Entry[]; inserts: { insert: Entry; moves: Entry[] }[] } = $state({ playbook: [], inserts: [] })
  let extras: { invocations?: Entry[]; stock?: number; seekerStock?: number } = $state({})
  let takenAtStart: string[] = $state([])
  /** How often each move offered was taken when the list opened (for Undo). */
  let countsAtStart: Record<string, number> = {}

  // The move as this character reads it: the steps for other playbooks left out (step 8.5f, core/tailor.ts).
  const levelUpMove = $derived.by(() => {
    const move = sheet.entry('move/level-up')
    return move && sheet.playbookId ? tailoredEntry(move, { playbookId: sheet.playbookId, insertIds: sheet.insertIds ?? [], values: sheet.values }, sheet.entry) : move
  })
  const now = $derived(levelState(playbook, sheet.values))
  const offeredMoves = $derived([...choices.playbook, ...choices.inserts.flatMap((g) => g.moves), ...(extras.invocations ?? [])])
  const allChoiceIds = $derived(offeredMoves.map((m) => m.id))
  const newlyTaken = $derived(takenMoves(allChoiceIds, sheet.values, playbook, sheet.entry).filter((id) => !takenAtStart.includes(id)))

  $effect(() => {
    if (!dialog) return
    if (open && !dialog.open) {
      stage = 'confirm'
      dialog.showModal()
    }
    if (!open && dialog.open) dialog.close()
  })

  function levelUp() {
    const changes = levelUpChanges(playbook, sheet.values)
    if (!changes.length) return
    before = changes.map(([reference]) => [reference, sheet.values[reference]])
    for (const [reference, value] of changes) sheet.set(reference, value)
    const inserts = (sheet.insertIds ?? []).map((id) => sheet.entry(id)).filter((e): e is Entry => !!e)
    choices = newMoveChoices(playbook, inserts, sheet.values, sheet.entry, new Set(entriesTagged('follower-move').map((m) => m.name.en)))
    const newLevel = changes.find(([reference]) => reference.endsWith('#level'))?.[1]
    extras = evenLevelExtras(playbook, inserts, sheet.values, sheet.entry, typeof newLevel === 'number' ? newLevel : now.level)
    const offered = [...choices.playbook, ...choices.inserts.flatMap((g) => g.moves), ...(extras.invocations ?? [])]
    takenAtStart = takenMoves(offered.map((m) => m.id), sheet.values, playbook, sheet.entry)
    countsAtStart = Object.fromEntries(offered.map((m) => [m.id, timesOf(m)]))
    stage = 'moves'
  }
  const boxOf = (move: Entry) => (move.blocks[0]?.type === 'checkbox' ? (move.blocks[0] as CheckboxBlock) : undefined)
  function timesOf(move: Entry): number {
    const box = boxOf(move)
    return box ? timesTicked(sheet.values[`${move.id}#${box.id}`], box.startsChecked) : 0
  }
  function undo() {
    // Every move ticked here goes back to how often it was taken; a raised stat comes down again.
    for (const move of offeredMoves) {
      const box = boxOf(move)
      const before = countsAtStart[move.id] ?? 0
      if (!box || timesOf(move) <= before) continue
      if (statRaiseMax(move) !== undefined) {
        while (timesOf(move) > before) for (const [reference, value] of lowerChanges(move, box, playbook, sheet.values)) sheet.set(reference, value)
      } else sheet.set(`${move.id}#${box.id}`, before === 0 ? undefined : before)
    }
    for (const [reference, value] of before) sheet.set(reference, value)
    open = false
  }
  const nameOf = (id: string) => {
    const entry = sheet.entry(id)
    return entry ? textIn(entry.name, bookLanguage()) : id
  }
</script>

<dialog bind:this={dialog} class="level-up" aria-label={t('levelUp.title', { level: now.level + 1 })} onclose={() => (open = false)}>
  {#if stage === 'confirm'}
    <h2>{t('levelUp.title', { level: now.level + 1 })}</h2>
    <p class="home">{t('levelUp.home')}</p>
    {#if levelUpMove}<div class="book"><BlockList blocks={levelUpMove.blocks} entryId={levelUpMove.id} /></div>{/if}
    <p>{t('levelUp.what', { needed: now.needed, xp: now.xp, rest: now.xp - now.needed, level: now.level + 1 })}</p>
    <div class="buttons">
      <button type="button" onclick={() => (open = false)}>{t('common.cancel')}</button>
      <button type="button" class="main" disabled={now.xp < now.needed} onclick={levelUp}>{t('levelUp.now')}</button>
    </div>
  {:else}
    <h2>{t('levelUp.chooseTitle', { level: now.level })}</h2>
    <p class="status" class:ok={newlyTaken.length > 0}>
      {newlyTaken.length ? t('levelUp.taken', { names: newlyTaken.map(nameOf).join(', ') }) : t('levelUp.chooseOne')}
    </p>
    <div class="list">
      <h3>{textIn(playbook.name, bookLanguage())}</h3>
      {#each choices.playbook as move (move.id)}<EntryCard entry={move} />{/each}
      {#each choices.inserts as group (group.insert.id)}
        <h3>{textIn(group.insert.name, bookLanguage())}</h3>
        {#each group.moves as move (move.id)}<EntryCard entry={move} />{/each}
      {/each}
    </div>
    {#if extras.invocations || extras.stock || extras.seekerStock}
      <section class="extras">
        <h3>{t('levelUp.evenTitle', { level: now.level })}</h3>
        {#if extras.stock}<p>{t('levelUp.stock', { count: extras.stock })}</p>{/if}
        {#if extras.seekerStock}<p>{t('levelUp.seekerStock', { count: extras.seekerStock })}</p>{/if}
        {#if extras.invocations}
          <p>{t('levelUp.invocation')}</p>
          <div class="list">
            {#each extras.invocations as move (move.id)}<EntryCard entry={move} />{:else}<p class="small">{t('levelUp.noInvocation')}</p>{/each}
          </div>
        {/if}
      </section>
    {/if}
    <p class="small">{t('levelUp.review')}</p>
    <div class="buttons">
      <button type="button" onclick={undo}>{t('levelUp.undo')}</button>
      <button type="button" class="main" onclick={() => (open = false)}>{t('common.done')}</button>
    </div>
  {/if}
</dialog>

<style>
  .extras {
    margin-top: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border-left: 3px solid var(--color-good);
    background: var(--color-paper);
  }
  .extras h3 {
    margin: 0 0 var(--space-1);
  }
  .level-up {
    border: none;
    border-radius: var(--radius);
    padding: var(--space-4);
    width: min(40rem, calc(100vw - 1rem));
    max-height: calc(100vh - 2rem);
    background: var(--color-paper);
    color: var(--color-ink);
  }
  .level-up::backdrop {
    background: var(--color-backdrop);
  }
  h2 {
    margin: 0 0 var(--space-2);
    font-size: var(--font-size-large);
  }
  /* Headings in ink; brown is for things to tap (step 10.6). */
  h3 {
    color: var(--color-ink);
    margin: var(--space-3) 0 var(--space-1);
    font-size: var(--font-size-normal);
  }
  .home {
    font-weight: 600;
  }
  .book {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    padding: var(--space-1) var(--space-3);
    font-size: var(--font-size-small);
  }
  .status {
    padding: var(--space-1) var(--space-2);
    border-left: 3px solid var(--color-accent);
    background: var(--color-card);
  }
  .status.ok {
    border-color: var(--color-good);
  }
  .list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .small {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .buttons {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-3);
    position: sticky;
    bottom: calc(-1 * var(--space-4));
    background: var(--color-paper);
    padding: var(--space-2) 0;
  }
  .buttons button {
    font: inherit;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-line);
    background: var(--color-card);
    cursor: pointer;
  }
  .buttons .main {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: 700;
  }
  .buttons .main:disabled {
    opacity: 0.5;
  }
</style>
