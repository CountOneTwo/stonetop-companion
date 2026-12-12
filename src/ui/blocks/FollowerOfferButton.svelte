<!--
  "➕ Add the Andalau of the Flute as a follower" (2026-12-12, the user): on an arcanum or move that
  gives a follower, once it applies (the arcanum's side known, the move taken), on a character's sheet.
  Fills a new follower on the Followers insert (attached if needed) with what is printed
  (core/followerMaking.ts); once added, says so instead.
-->
<script lang="ts">
  import { followerOffer, hasFollowerFrom } from '../../core/followerMaking'
  import type { Entry } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import { useHidden } from './hiddenContext'
  import { useSheet } from './sheetContext'

  let { entry }: { entry: Entry } = $props()
  const sheet = useSheet()
  const hiddenMode = useHidden()
  const offer = $derived(sheet.addFollower && !sheet.readonly ? followerOffer(entry, (b) => !b.hidden || hiddenMode() === 'shown', bookLanguage()) : undefined)
  const added = $derived(offer ? hasFollowerFrom(sheet.values, offer.from) : false)
</script>

{#if offer}
  <p class="offer">
    {#if added}
      <span class="added">✓ {t('follower.offerAdded', { name: offer.name })}</span>
    {:else}
      <button type="button" class="action" onclick={() => sheet.addFollower?.(offer!)}>➕ {t('follower.offer', { name: offer.name })}</button>
    {/if}
  </p>
{/if}

<style>
  .offer {
    margin: var(--space-2) 0 0;
  }
  /* The app's button look, as on "+ Follower" (RepeatView): brown outline; quiet ones grey. */
  .action {
    font: inherit;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
    .added {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
</style>
