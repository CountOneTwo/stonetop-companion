<!--
  Gear tab (INTERFACE.md A2, GEAR.md): the playbook's special possessions, then the Inventory insert
  every character uses, in book form (load, items with their ◇, small items, Prosperity).
  The gear picker, equipped weapons and the load total come in phase 5.
-->
<script lang="ts">
  import type { Character } from '../../../core/model'
  import { blocksFor } from '../../../core/sheet'
  import { getEntry, inventoryInsertId } from '../../../content/library'
  import EntryBook from '../../blocks/EntryBook.svelte'
  import LabelledBlocks from '../../blocks/LabelledBlocks.svelte'

  let { character }: { character: Character } = $props()
  const playbook = $derived(getEntry(character.playbookId))
  const inventory = getEntry(inventoryInsertId)
</script>

{#if playbook}
  <LabelledBlocks blocks={blocksFor(playbook, 'gear')} entryId={playbook.id} />
{/if}
{#each character.insertIds.map(getEntry).filter((e) => e !== undefined) as insert (insert.id)}
  <LabelledBlocks blocks={blocksFor(insert, 'gear')} entryId={insert.id} />
{/each}
{#if inventory}<EntryBook entry={inventory} />{/if}
