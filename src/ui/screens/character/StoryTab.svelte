<!--
  Story tab (INTERFACE.md A2): what doesn't change often: background, instinct, look, origin, name,
  the playbook's other fill-ins and lists; each insert's non-move parts as its own section (A2b).
  The session notes moved to their own Notes tab (step 8.5d, decided 2026-12-07, the user).
-->
<script lang="ts">
  import type { Character } from '../../../core/model'
  import { blocksFor } from '../../../core/sheet'
  import { getEntry } from '../../../content/library'
  import BookText from '../../blocks/BookText.svelte'
  import LabelledBlocks from '../../blocks/LabelledBlocks.svelte'
  import { t } from '../../../texts/texts'

  let { character }: { character: Character } = $props()
  const playbook = $derived(getEntry(character.playbookId))
  const inserts = $derived(character.insertIds.map(getEntry).filter((e) => e !== undefined))
</script>

{#if playbook}
  <LabelledBlocks blocks={blocksFor(playbook, 'story')} entryId={playbook.id} />
{/if}
{#each inserts as insert (insert.id)}
  {@const blocks = blocksFor(insert, 'story')}
  {#if blocks.length}
    <section>
      <h3><BookText text={insert.name} /></h3>
      <LabelledBlocks {blocks} entryId={insert.id} />
    </section>
  {/if}
{/each}

<style>
  /* Headings in ink with a brown rule; brown is for things to tap (step 10.6). */
  h3 {
    color: var(--color-ink);
    border-bottom: 1px solid var(--color-accent);
    margin: var(--space-6) 0 var(--space-2);
  }
</style>
