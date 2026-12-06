<!--
  A list of other entries, e.g. a playbook's moves or the Inventory's items, each drawn as a card.
  On a character's sheet, untaken moves are greyed out but stay visible (decided 2026-12-06).
-->
<script lang="ts">
  import type { EntryListBlock } from '../../core/model'
  import EntryCard from './EntryCard.svelte'
  import { useSheet } from './sheetContext'

  let { block }: { block: EntryListBlock } = $props()
  const sheet = useSheet()
</script>

<div class="entry-list">
  {#each block.entryIds as id (id)}
    {@const entry = sheet.entry(id)}
    {#if entry}<EntryCard {entry} dimUntaken={!sheet.readonly} />{/if}
  {/each}
</div>

<style>
  .entry-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: var(--space-2) 0;
  }
</style>
