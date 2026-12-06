<!--
  The bar at the top of every screen: back button, title, and room for buttons on the right.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { t } from '../../texts/texts'
  import { go } from '../router.svelte'

  let { title, back = false, children }: { title: string; back?: boolean; children?: Snippet } = $props()
</script>

<header class="topbar">
  {#if back}
    <button type="button" class="back" aria-label={t('common.back')} onclick={() => (history.length > 1 ? history.back() : go({ screen: 'start' }))}>‹</button>
  {/if}
  <h1>{title}</h1>
  <div class="right">{@render children?.()}</div>
</header>

<style>
  .topbar {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    padding-top: max(var(--space-2), env(safe-area-inset-top));
    background: var(--color-card);
    border-bottom: 1px solid var(--color-line);
    min-height: 3.25rem;
  }
  h1 {
    margin: 0;
    font-size: var(--font-size-title);
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .back {
    font-size: 1.75rem;
    line-height: 1;
    width: 2.5rem;
    height: 2.5rem;
    border: none;
    background: none;
    color: var(--color-accent);
    cursor: pointer;
  }
  .right {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }
</style>
