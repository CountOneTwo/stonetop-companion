<!--
  A box to tick, e.g. a move taken. A move that can be taken several times shows one box per time.
  A move that lets you take another playbook's move (Seasoned Warrior): unticking a box clears the
  move picked for it (the picks are drawn under the move by MoveList). On a character, a ticked box
  whose rule isn't met gets a warning with the reason (step 4.1, RULE_CHECKS.md).
  Improved/Superior Stat on a character (decided 2026-12-06): ticking asks which stat to raise and
  adds the +1; unticking takes the last +1 off again (core/statRaise.ts). The same for boxes that change
  a stat (Potential for Greatness +1, the Bittersweet Elixir −1; 2026-12-09). A box that lowers max HP
  by a roll (the Twisted Spear's 1d4+1) asks what the roll came to; unticking forgets it (core/moveEffects.ts).
-->
<script lang="ts">
  import type { CheckboxBlock } from '../../core/model'
  import { dropBorrowed } from '../../core/borrowedMoves'
  import { blankTextReference, timesTicked, valueReference } from '../../core/sheet'
  import { textIn } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import BlankLine from './BlankLine.svelte'
  import BookText from './BookText.svelte'
  import { useSheet } from './sheetContext'
  import Tick from './Tick.svelte'
  import RuleWarnings from './RuleWarnings.svelte'
  import { boxWarnings } from '../../core/ruleChecks'
  import { lowerChanges, raisableStats, raiseChanges, statChangeOf } from '../../core/statRaise'
  import type { StatKey } from '../../core/model'
  import { characterStat } from '../../core/moveRolls'
  import { rolledEffectFor, rolledReference } from '../../core/moveEffects'
  import { t } from '../../texts/texts'

  let { block, entryId, prefix = '', big = false }: { block: CheckboxBlock; entryId: string; prefix?: string; big?: boolean } = $props()
  const sheet = useSheet()
  const reference = $derived(valueReference(entryId, block.id, prefix))
  const ticked = $derived(timesTicked(sheet.values[reference], block.startsChecked))
  const boxes = $derived(block.timesTakeable ?? 1)
  const warnings = $derived.by(() => {
    if (sheet.readonly || prefix || !sheet.playbookId || !ticked) return []
    const entry = sheet.entry(entryId)
    const playbook = sheet.entry(sheet.playbookId)
    return entry && playbook ? boxWarnings(entry, block, playbook, sheet.values, sheet.entry) : []
  })

  /** A box that changes a stat, on a character: the playbook, the move and the change (+1 up to, −1 down to). */
  const raise = $derived.by(() => {
    if (sheet.readonly || prefix || !sheet.playbookId) return undefined
    const entry = sheet.entry(entryId)
    const playbook = sheet.entry(sheet.playbookId)
    const change = statChangeOf(entry, block)
    return entry && playbook && change ? { entry, playbook, change, max: change.limit } : undefined
  })
  /** Asking which stat to raise (the box isn't ticked until one is picked). */
  let asking = $state(false)
  const raisable = $derived(raise ? raisableStats(raise.playbook, sheet.values, raise.change) : [])
  const signed = (value: number) => (value >= 0 ? `+${value}` : `${value}`)
  const scoreOf = (stat: StatKey) => characterStat(raise?.playbook, sheet.values, stat).score ?? 0
  function raiseStat(stat: StatKey) {
    if (!raise) return
    for (const [ref, value] of raiseChanges(raise.entry, block, raise.playbook, sheet.values, stat)) sheet.set(ref, value)
    asking = false
  }

  /** A box that lowers max HP by a roll, on a character: its dice and range. */
  const rolled = $derived(sheet.readonly || prefix || !sheet.playbookId ? undefined : rolledEffectFor(entryId, block.id))
  let askingRoll = $state(false)
  function setRoll(value: number) {
    sheet.set(rolledReference(reference), value)
    sheet.set(reference, true)
    askingRoll = false
  }

  /** Ticking box n sets the count to n; ticking the last ticked box again unticks it. */
  function tick(box: number) {
    const count = ticked === box ? box - 1 : box
    if (rolled) {
      if (count > ticked) askingRoll = !askingRoll
      else {
        sheet.set(reference, false)
        sheet.set(rolledReference(reference), undefined)
      }
      return
    }
    if (raise) {
      if (count > ticked) asking = !asking
      else for (let n = ticked; n > count; n--) for (const [ref, value] of lowerChanges(raise.entry, block, raise.playbook, sheet.values)) sheet.set(ref, value)
      return
    }
    sheet.set(reference, boxes === 1 ? count === 1 : count)
    const via = sheet.entry(entryId)
    if (via && block.borrows) for (const [ref, value] of dropBorrowed(via, block, count, sheet.values, sheet.entry)) sheet.set(ref, value)
  }
</script>

<div class="checkbox" class:big>
  {#each { length: boxes } as _, index (index)}
    <Tick checked={ticked > index} disabled={sheet.readonly} label={textIn(block.label, bookLanguage())} onclick={() => tick(index + 1)} />
  {/each}
  <span class="label"><BookText text={block.label} /></span>
  {#if block.blank}
    <BlankLine reference={blankTextReference(reference)} label={textIn(block.label, bookLanguage())} />
  {/if}
</div>
{#if asking}
  <div class="raise" role="group" aria-label={t('statRaise.which')}>
    {#if raisable.length}
      <span>{raise?.change.step === -1 ? t('statRaise.whichLower') : t('statRaise.which')}</span>
      {#each raisable as stat (stat)}
        <button type="button" onclick={() => raiseStat(stat)}>{stat} {signed(scoreOf(stat))} → {signed(scoreOf(stat) + (raise?.change.step ?? 1))}</button>
      {/each}
    {:else}
      <span>{raise?.change.step === -1 ? t('statRaise.noneLower', { min: signed(raise.max) }) : t('statRaise.none', { max: signed(raise?.max ?? 0) })}</span>
    {/if}
    <button type="button" class="cancel" onclick={() => (asking = false)}>{t('common.cancel')}</button>
  </div>
{/if}
{#if askingRoll && rolled}
  <div class="raise" role="group" aria-label={t('effects.rollAsk', { dice: rolled.dice })}>
    <span>{t('effects.rollAsk', { dice: rolled.dice })}</span>
    {#each { length: rolled.max - rolled.min + 1 } as _, index (index)}
      <button type="button" onclick={() => setRoll(rolled.min + index)}>{rolled.min + index}</button>
    {/each}
    <button type="button" class="cancel" onclick={() => (askingRoll = false)}>{t('common.cancel')}</button>
  </div>
{/if}
<RuleWarnings {warnings} />

<style>
  .checkbox {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 var(--space-1);
    margin: var(--space-1) 0;
  }
  .raise {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
    margin: 0 0 var(--space-2);
    padding: var(--space-1) var(--space-2);
    border-left: 3px solid var(--color-accent);
    background: var(--color-card);
    font-size: var(--font-size-small);
  }
  .raise button {
    font: inherit;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-paper);
    color: var(--color-ink);
    padding: 1px var(--space-2);
    cursor: pointer;
  }
  .raise .cancel {
    border: none;
    background: none;
    color: var(--color-accent);
    text-decoration: underline;
  }
  .big .label {
    font-weight: 700;
    color: var(--color-accent);
    font-size: var(--font-size-large);
  }
</style>
