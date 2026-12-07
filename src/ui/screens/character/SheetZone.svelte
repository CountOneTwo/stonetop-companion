<!--
  A group on the Sheet tab (decided 2026-12-06, the user: the sheet had about fifteen outlined boxes of
  equal weight, nothing read as belonging together): a small label above one frame; inside it the
  tiles are soft patches without outlines. Tiles read --tile-* and cards --card-* (falling back to
  their own outlined look outside a zone, e.g. on the Playbook tab). `noteKey`: notes on the zone
  (step 8.5c); since step 8.5f in the label's line, so the strip takes no width from the zone's content.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import RailCard from '../../blocks/RailCard.svelte'

  let { label, noteKey, children }: { label: string; noteKey?: string; children: Snippet } = $props()
</script>

{#snippet heading()}<h3>{label}</h3>{/snippet}

<section class="zone" aria-label={label}>
  {#if noteKey}
    <RailCard {noteKey} header={heading}><div class="frame">{@render children()}</div></RailCard>
  {:else}
    {@render heading()}
    <div class="frame">{@render children()}</div>
  {/if}
</section>

<style>
  .zone {
    margin: var(--space-4) 0 var(--space-3);
  }
  h3 {
    margin: 0 0 var(--space-1) var(--space-1);
    font-size: var(--font-size-small);
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--color-muted);
  }
  .frame {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-2);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    --tile-bg: var(--color-tile);
    --tile-border: 1px solid transparent;
    --tile-inner: var(--color-card);
    --tile-side: color-mix(in srgb, var(--color-ink) 6%, var(--color-tile));
    --card-bg: transparent;
    --card-border: 1px solid transparent;
    --card-pad: 0 var(--space-1);
    --card-margin: 0;
  }
  .frame > :global(*) {
    margin-top: 0;
    margin-bottom: 0;
  }
</style>
