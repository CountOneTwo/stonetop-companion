<!--
  A list of things the character carries (core/load.ts): name (or what is written on a write-in
  line), its ◇ load, its tags as printed, and its uses, ammo or hours as a row of ○ to tick off
  right here (decided 2026-12-06). Weapons are marked; "x piercing" shows the Prosperity's x. Used by the load card on the Sheet tab.
-->
<script lang="ts">
  import { withPiercing, withoutCircles, type Carried } from '../../core/load'
  import { t } from '../../texts/texts'
  import BookText from './BookText.svelte'
  import TrackView from './TrackView.svelte'

  let { things, prosperity }: { things: Carried[]; prosperity?: number } = $props()
</script>

<ul class="carried">
  {#each things as thing (thing.key)}
    <li>
      <span class="load" title={t('sheet.load')}>{'◇'.repeat(thing.load)}</span>
      <span class="name">
        {#if thing.written !== undefined}{thing.written || t('gear.blankLine')}{:else}<BookText text={thing.name} />{/if}
      </span>
      {#if thing.weapon}<span class="weapon" title={t('sheet.weapon')} aria-label={t('sheet.weapon')}>⚔</span>{/if}
      {#if thing.details}<span class="details"><BookText text={withPiercing(thing.tracks ? withoutCircles(thing.details) : thing.details, prosperity)} /></span>{/if}
      {#each thing.tracks ?? [] as track (track.block.id)}
        <span class="uses"><TrackView block={track.block} entryId={track.entryId} /></span>
      {/each}
    </li>
  {/each}
</ul>

<style>
  .carried {
    list-style: none;
    margin: var(--space-1) 0;
    padding: 0;
  }
  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 var(--space-2);
    padding: var(--space-1) 0;
    border-bottom: 1px dotted var(--color-line);
  }
  .load {
    color: var(--color-accent);
    letter-spacing: -2px;
    min-width: 1.5rem;
  }
  .name {
    font-weight: 600;
  }
  .weapon {
    color: var(--color-accent);
  }
  .details {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  /* The ○ row on the thing's line, labelled by the line itself. */
  .uses :global(.track) {
    margin: 0;
  }
  .uses :global(.track .label) {
    display: none;
  }
</style>
