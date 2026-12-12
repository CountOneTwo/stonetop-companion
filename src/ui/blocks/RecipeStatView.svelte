<!--
  A follower's Max HP or Armor on the Followers insert (2026-12-12, the user: "why do I need to pick max
  health or armor myself"): the number worked out from the picks above, with what it is made of
  ("Max HP 10 = Able-bodied 6 + They are large 4"). Set by hand only where a follower comes with its own
  numbers (an arcanum's); then "Work out from the answers" clears it again.
-->
<script lang="ts">
  import type { RecipeStats, WhyPart } from '../../core/followers'
  import { textIn, type Block } from '../../core/model'
  import { valueReference } from '../../core/sheet'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import FillInView from './FillInView.svelte'
  import TrackView from './TrackView.svelte'
  import { useSheet } from './sheetContext'

  let { block, entryId, prefix, stats }: { block: Block; entryId: string; prefix: string; stats: RecipeStats } = $props()
  const sheet = useSheet()
  const hp = $derived(block.id === 'max-hp')
  const value = $derived(hp ? stats.maxHp : stats.armor)
  const why = $derived(hp ? stats.hpWhy : stats.armorWhy)
  const byHand = $derived(hp ? stats.hpByHand : stats.armorByHand)
  let editing = $state(false)
  const signed = (part: WhyPart, first: boolean) => (first ? String(part.amount) : part.amount < 0 ? `− ${-part.amount}` : `+ ${part.amount}`)
  const line = $derived(why.map((part, n) => `${signed(part, n === 0)} ${part.name ? textIn(part.name, bookLanguage()) : ''}`.trim()).join(' '))
  function workOut() {
    sheet.set(valueReference(entryId, block.id, prefix), undefined)
    editing = false
  }
</script>

<div class="stat">
  <p>
    <strong>{t(hp ? 'follower.recipeHp' : 'follower.recipeArmor')}</strong>
    {#if value !== undefined}
      <span class="value">{value}</span>
      <span class="why">{byHand ? `(${t('follower.recipeByHand')})` : `= ${line}`}</span>
    {:else}
      <span class="why">{t('follower.recipeOpen')}</span>
    {/if}
    {#if !sheet.readonly}
      {#if byHand}
        <button type="button" class="link" onclick={workOut}>{t('follower.workOut')}</button>
      {:else if !editing}
        <button type="button" class="link" onclick={() => (editing = true)}>{t('follower.setByHand')}</button>
      {/if}
    {/if}
  </p>
  {#if (editing || byHand) && !sheet.readonly}
    {#if block.type === 'track'}
      <TrackView {block} {entryId} {prefix} />
    {:else if block.type === 'fill-in'}
      <FillInView {block} {entryId} {prefix} />
    {/if}
  {/if}
</div>

<style>
  .stat p {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--space-2);
    margin: 0 0 var(--space-2);
  }
  .value {
    font-weight: bold;
    font-size: 1.15em;
  }
  .why {
    color: var(--color-muted);
  }
  .link {
    font-size: var(--font-size-small);
  }
</style>
