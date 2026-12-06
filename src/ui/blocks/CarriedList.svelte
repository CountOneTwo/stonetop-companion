<!--
  A list of things the character carries (core/load.ts): name (or what is written on a write-in
  line), its ◇ load, and its tags as printed. Used for "What you carry" (Gear) and Weapons (Sheet).
-->
<script lang="ts">
  import type { Carried } from '../../core/load'
  import { t } from '../../texts/texts'
  import BookText from './BookText.svelte'

  let { things, showLoad = true }: { things: Carried[]; showLoad?: boolean } = $props()
</script>

<ul class="carried">
  {#each things as thing (thing.key)}
    <li>
      {#if showLoad && thing.load}<span class="load" title={t('sheet.load')}>{'◇'.repeat(thing.load)}</span>{/if}
      <span class="name">
        {#if thing.written !== undefined}{thing.written || t('gear.blankLine')}{:else}<BookText text={thing.name} />{/if}
      </span>
      {#if thing.details}<span class="details"><BookText text={thing.details} /></span>{/if}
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
    align-items: baseline;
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
  .details {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
</style>
