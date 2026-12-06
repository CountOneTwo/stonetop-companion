<!--
  Gear tab (INTERFACE.md A2, GEAR.md): on top, what the character carries and the load it adds up to
  (decided 2026-12-06: worked out from what is marked, not picked by hand, so nothing is forgotten);
  then the playbook's special possessions, and the Inventory insert every character uses, in book
  form (items with their ◇, small items, Prosperity) without its hand-picked load row.
-->
<script lang="ts">
  import type { Character, Entry } from '../../../core/model'
  import { carriedThings, loadLevel, totalLoad } from '../../../core/load'
  import { blocksFor } from '../../../core/sheet'
  import { getEntry, inventoryInsertId } from '../../../content/library'
  import { t } from '../../../texts/texts'
  import BookText from '../../blocks/BookText.svelte'
  import CarriedList from '../../blocks/CarriedList.svelte'
  import EntryBook from '../../blocks/EntryBook.svelte'
  import LabelledBlocks from '../../blocks/LabelledBlocks.svelte'
  import { useSheet } from '../../blocks/sheetContext'

  let { character }: { character: Character } = $props()
  const sheet = useSheet()
  const playbook = $derived(getEntry(character.playbookId))
  const inserts = $derived(character.insertIds.map(getEntry).filter((e) => e !== undefined))
  const inventory = getEntry(inventoryInsertId)
  const loadChoice = inventory?.blocks.find((b) => b.type === 'choice' && b.id === 'load')
  // The Inventory without its "Load" row: the load is shown worked out on top instead.
  const inventoryShown: Entry | undefined = inventory && { ...inventory, blocks: inventory.blocks.filter((b) => b !== loadChoice) }

  const carried = $derived(carriedThings([playbook, ...inserts, inventory].filter((e) => e !== undefined), sheet.values, getEntry))
  const total = $derived(totalLoad(carried))
  const level = $derived(loadLevel(total))
  const levelLabel = $derived(loadChoice?.type === 'choice' ? loadChoice.options[level]?.label : undefined)
</script>

<section class="load-card" class:over={level === 3}>
  <h3>
    {t('gear.load')}: <span class="total">{total} ◇</span>
  </h3>
  <p class="level">
    {#if level < 3 && levelLabel}<BookText text={levelLabel} />{:else}{t('gear.overLoad')}{/if}
  </p>
  <h4>{t('gear.carried')}</h4>
  {#if carried.length}<CarriedList things={carried} />{:else}<p class="muted">{t('gear.nothingCarried')}</p>{/if}
  <p class="note">{t('gear.loadNote')}</p>
</section>

{#if playbook}
  <LabelledBlocks blocks={blocksFor(playbook, 'gear')} entryId={playbook.id} />
{/if}
{#each inserts as insert (insert.id)}
  <LabelledBlocks blocks={blocksFor(insert, 'gear')} entryId={insert.id} />
{/each}
{#if inventoryShown}<EntryBook entry={inventoryShown} />{/if}

<style>
  .load-card {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
    margin-bottom: var(--space-3);
  }
  .load-card.over {
    border-color: var(--color-bad, #b3261e);
  }
  h3 {
    margin: 0;
    color: var(--color-accent);
  }
  .total {
    color: var(--color-ink);
  }
  .level {
    margin: var(--space-1) 0 var(--space-2);
    font-weight: 600;
  }
  .over .level {
    color: var(--color-bad, #b3261e);
  }
  h4 {
    margin: var(--space-2) 0 0;
    font-size: var(--font-size-small);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-muted);
  }
  .muted,
  .note {
    color: var(--color-muted);
  }
  .note {
    font-size: var(--font-size-small);
    margin-bottom: 0;
  }
</style>
