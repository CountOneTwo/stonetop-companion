<!--
  Story tab (INTERFACE.md A2): what doesn't change often: background, instinct, look, origin, name,
  the playbook's other fill-ins and lists; each insert's non-move parts as its own section (A2b).
  Session notes at the bottom (step 6.7): the player's own, dated, newest first; private to this device
  (not in the character file). Not shown on the GM's copy of a character (the GM's notes are on the
  campaign screen's Notes tab).
-->
<script lang="ts">
  import type { Character } from '../../../core/model'
  import { blocksFor } from '../../../core/sheet'
  import { getEntry } from '../../../content/library'
  import BookText from '../../blocks/BookText.svelte'
  import LabelledBlocks from '../../blocks/LabelledBlocks.svelte'
  import NoteList from '../notes/NoteList.svelte'
  import { notes } from '../../notes.svelte'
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
{#if notes.scope?.owner.type === 'character'}
  <section>
    <h3>{t('notes.heading')}</h3>
    <NoteList hint={t('notes.playerHint')} />
  </section>
{/if}

<style>
  h3 {
    color: var(--color-accent);
    border-bottom: 1px solid var(--color-line);
    margin: var(--space-6) 0 var(--space-2);
  }
</style>
