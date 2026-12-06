<!--
  Sheet tab (INTERFACE.md A2): what you look at during play. Stats in pairs with their debilities,
  HP, armor, level, XP toward the next level, damage die; the load card with what the character
  carries, weapons marked and uses to tick off (decided 2026-12-06, LoadCard), with the range tags
  explained above it (RangeGuide); each insert's
  tracked things as a collapsible card below (A2b). Follower sheets (Animal Companion, Initiates of
  Danu, Crew) show each follower the same way: name, HP, Loyalty, armor, damage, tags (decided
  2026-12-06, FollowerCard); the Initiates only the ones marked. Rolling (3.1) and
  hold (3.3) come later.
-->
<script lang="ts">
  import { textIn, type Character, type TrackBlock } from '../../../core/model'
  import { followerCards, isFollowerSheet } from '../../../core/followers'
  import { blocksFor, sheetParts } from '../../../core/sheet'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import BlockView from '../../blocks/BlockView.svelte'
  import BookText from '../../blocks/BookText.svelte'
  import LabelledBlocks from '../../blocks/LabelledBlocks.svelte'
  import { useSheet } from '../../blocks/sheetContext'
  import FollowerCard from './FollowerCard.svelte'
  import LoadCard from './LoadCard.svelte'
  import RangeGuide from './RangeGuide.svelte'
  import XpTrack from '../../blocks/XpTrack.svelte'

  let { character }: { character: Character } = $props()
  const sheet = useSheet()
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

  <RangeGuide {character} />
  <LoadCard {character} />
{/if}

{#each inserts as insert (insert.id)}
  {@const insertBlocks = blocksFor(insert, 'sheet')}
  {#if isFollowerSheet(insert)}
    <!-- Followers all summed up the same way (decided 2026-12-06, FollowerCard). -->
    <details class="insert" open>
      <summary><BookText text={insert.name} /></summary>
      {#each followerCards(insert, sheet.values, getEntry) as card (card.key)}
        <FollowerCard {card} />
      {:else}
        <p class="muted">{insert.blocks.some((b) => b.id === 'type') ? t('follower.noType') : t('sheet.noFollowersPicked')}</p>
      {/each}
    </details>
  {:else if insertBlocks.length}
    {@const parts = sheetParts(insert, insertBlocks, sheet.values)}
    <details class="insert" open>
      <summary><BookText text={insert.name} /></summary>
      {#each parts as part, index (index)}
        {#if part.name}<h5><BookText text={part.name} /></h5>{/if}
        <LabelledBlocks blocks={part.blocks} entryId={insert.id} />
      {:else}
        <p class="muted">{t('sheet.noFollowersPicked')}</p>
      {/each}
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
  .muted {
    color: var(--color-muted);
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
  h5 {
    margin: var(--space-3) 0 0;
    font-size: 1rem;
    border-bottom: 1px solid var(--color-line);
  }
</style>
