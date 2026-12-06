<!--
  Gear tab (INTERFACE.md A2, GEAR.md): on top, the load it all adds up to (decided 2026-12-06: worked
  out from what is marked, not picked by hand; the same load card as on the Sheet tab);
  then the playbook's special possessions, and the Inventory insert every character uses, in book
  form (items with their ◇, small items, Prosperity) without its hand-picked load row; last, the
  arcana the character holds and "+ Arcanum" (step 5.3, ArcanaSection).
-->
<script lang="ts">
  import type { Character, Entry } from '../../../core/model'
  import type { CharacterSession } from '../../characterSession.svelte'
  import ArcanaSection from './ArcanaSection.svelte'
  import { blocksFor } from '../../../core/sheet'
  import { getEntry, inventoryInsertId } from '../../../content/library'
  import EntryBook from '../../blocks/EntryBook.svelte'
  import LabelledBlocks from '../../blocks/LabelledBlocks.svelte'
  import LoadCard from './LoadCard.svelte'

  let { session }: { session: CharacterSession } = $props()
  const character: Character = $derived(session.character)
  const playbook = $derived(getEntry(character.playbookId))
  const inserts = $derived(character.insertIds.map(getEntry).filter((e) => e !== undefined))
  const inventory = getEntry(inventoryInsertId)
  const loadChoice = inventory?.blocks.find((b) => b.type === 'choice' && b.id === 'load')
  // The Inventory without its "Load" row: the load is shown worked out on top instead.
  const inventoryShown: Entry | undefined = inventory && { ...inventory, blocks: inventory.blocks.filter((b) => b !== loadChoice) }
</script>

<LoadCard {character} />

{#if playbook}
  <LabelledBlocks blocks={blocksFor(playbook, 'gear')} entryId={playbook.id} />
{/if}
{#each inserts as insert (insert.id)}
  <LabelledBlocks blocks={blocksFor(insert, 'gear')} entryId={insert.id} />
{/each}
{#if inventoryShown}<EntryBook entry={inventoryShown} />{/if}
<ArcanaSection {session} />
