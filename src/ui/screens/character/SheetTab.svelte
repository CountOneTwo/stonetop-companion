<!--
  Sheet tab (INTERFACE.md A2): what you look at during play. Stats in pairs with their debilities,
  HP, armor, level, XP toward the next level, damage die; each insert's tracked things as a
  collapsible card below (A2b). Rolling (3.1), hold (3.3) and equipped weapons (5.1) come later.
-->
<script lang="ts">
  import { textIn, type Character, type TrackBlock } from '../../../core/model'
  import { blocksFor } from '../../../core/sheet'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import BlockView from '../../blocks/BlockView.svelte'
  import BookText from '../../blocks/BookText.svelte'
  import LabelledBlocks from '../../blocks/LabelledBlocks.svelte'
  import XpTrack from './XpTrack.svelte'

  let { character }: { character: Character } = $props()
  const playbook = $derived(getEntry(character.playbookId))
  // XP has its own row of boxes; the other tracks and the stats are drawn as they are.
  const blocks = $derived(playbook ? blocksFor(playbook, 'sheet').filter((b) => !(b.type === 'track' && b.id === 'xp')) : [])
  const inserts = $derived(character.insertIds.map(getEntry).filter((e) => e !== undefined))
</script>

{#if playbook}
  <header class="who">
    <span class="name">{character.name}</span>
    <span class="playbook">{textIn(playbook.name, bookLanguage())}</span>
  </header>
  {#each blocks as block (block.id)}
    <BlockView {block} entryId={playbook.id} />
    {#if block.type === 'track' && (block as TrackBlock).id === 'level'}<XpTrack {playbook} />{/if}
  {/each}
  {#if !blocks.some((b) => b.id === 'level')}<XpTrack {playbook} />{/if}
{/if}

{#each inserts as insert (insert.id)}
  {@const insertBlocks = blocksFor(insert, 'sheet')}
  {#if insertBlocks.length}
    <details class="insert" open>
      <summary><BookText text={insert.name} /></summary>
      <LabelledBlocks blocks={insertBlocks} entryId={insert.id} />
    </details>
  {/if}
{/each}

<style>
  .who {
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    flex-wrap: wrap;
  }
  .name {
    font-size: 1.4rem;
    font-weight: 700;
  }
  .playbook {
    color: var(--color-accent);
  }
  .insert {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
    margin: var(--space-3) 0;
  }
  summary {
    font-weight: 700;
    color: var(--color-accent);
    cursor: pointer;
  }
</style>
