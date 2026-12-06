<!--
  A group on the Sheet tab (decided 2026-12-06, the user: the sheet had about fifteen outlined boxes of
  equal weight, nothing read as belonging together): a small label above one frame; inside it the
  tiles are soft patches without outlines. Tiles read --tile-* and cards --card-* (falling back to
  their own outlined look outside a zone, e.g. on the Playbook tab).
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  let { label, children }: { label: string; children: Snippet } = $props()
</script>

<section class="zone" aria-label={label}>
  <h3>{label}</h3>
  <div class="frame">{@render children()}</div>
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
