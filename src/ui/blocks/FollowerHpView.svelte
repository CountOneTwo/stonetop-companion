<!--
  A follower's HP with its maximum worked out, and its armor and damage next to it (core/companion.ts,
  asked by the user 2026-12-06): from the type picked plus the traits and Beast of Legend picks, where
  the book leaves the boxes "Max. [ ]", "See Type" for the player to add up.
-->
<script lang="ts">
  import type { FollowerStats } from '../../core/companion'
  import { textIn, type TrackBlock } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import TrackView from './TrackView.svelte'

  let { block, entryId, prefix = '', stats }: { block: TrackBlock; entryId: string; prefix?: string; stats: FollowerStats } = $props()
</script>

<TrackView block={{ ...block, maximum: stats.hp }} {entryId} {prefix} />
<p class="numbers">
  <span><strong>{t('follower.armor')}</strong> {stats.armor}</span>
  <span><strong>{t('follower.damage')}</strong> {stats.damage}{#if stats.tags.length}&nbsp;<em>({stats.tags.map((tag) => textIn(tag, bookLanguage())).join(', ')})</em>{/if}</span>
</p>
<p class="worked">{t('follower.workedOut')}</p>

<style>
  .numbers {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--space-4);
    margin: 0;
  }
  .worked {
    margin: 0 0 var(--space-2);
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
</style>
