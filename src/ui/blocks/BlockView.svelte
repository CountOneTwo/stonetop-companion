<!--
  Draws one block: picks the building block for its type. A follower's HP comes with its maximum,
  armor and damage worked out from its picks (FollowerHpView).
-->
<script lang="ts">
  import { followerStats, isFollowerHp } from '../../core/companion'
  import { recipeStatsAt } from '../../core/followers'
  import RecipeStatView from './RecipeStatView.svelte'
  import type { Block } from '../../core/model'
  import CheckboxView from './CheckboxView.svelte'
  import ChoiceView from './ChoiceView.svelte'
  import EntryListView from './EntryListView.svelte'
  import FillInView from './FillInView.svelte'
  import FollowerHpView from './FollowerHpView.svelte'
  import ItemView from './ItemView.svelte'
  import RepeatView from './RepeatView.svelte'
  import RollButtons from './RollButtons.svelte'
  import StatsView from './StatsView.svelte'
  import TextView from './TextView.svelte'
  import TrackView from './TrackView.svelte'
  import XpTrack from './XpTrack.svelte'
  import { useSheet } from './sheetContext'
  import { t } from '../../texts/texts'

  let { block, entryId, prefix = '' }: { block: Block; entryId: string; prefix?: string } = $props()
  const sheet = useSheet()
  const stats = $derived(isFollowerHp(block) && !prefix ? followerStats(sheet.entry(entryId), sheet.values) : undefined)
  /** A follower on the Followers insert: its Max HP and Armor worked out from the picks. */
  const recipe = $derived(prefix && ['hp', 'max-hp', 'armor'].includes(block.id) ? recipeStatsAt(sheet.entry(entryId), sheet.values, prefix) : undefined)
</script>

<!-- One block that can't be drawn (e.g. a value of the wrong kind from an old file) leaves the rest of the sheet as it is (review 2026-12-09, finding 5). -->
<svelte:boundary onerror={(error) => console.error(block.id, error)}>
{#if block.type === 'text'}
  <TextView {block} />
{:else if block.type === 'checkbox'}
  <CheckboxView {block} {entryId} {prefix} />
{:else if block.type === 'choice'}
  <ChoiceView {block} {entryId} {prefix} />
{:else if block.type === 'track' && block.id === 'xp' && !prefix && sheet.entry(entryId)?.kind === 'playbook'}
  <XpTrack playbook={sheet.entry(entryId)!} />
{:else if recipe && block.type === 'track' && block.id === 'hp'}
  <TrackView block={{ ...block, ...(recipe.maxHp !== undefined ? { maximum: recipe.maxHp } : {}) }} {entryId} {prefix} />
{:else if recipe && (block.id === 'max-hp' || block.id === 'armor')}
  <RecipeStatView {block} {entryId} {prefix} stats={recipe} />
{:else if block.type === 'track' && stats}
  <FollowerHpView {block} {entryId} {prefix} {stats} />
{:else if block.type === 'track'}
  <TrackView {block} {entryId} {prefix} />
{:else if block.type === 'fill-in'}
  <FillInView {block} {entryId} {prefix} />
{:else if block.type === 'stats'}
  <StatsView {block} {entryId} {prefix} />
{:else if block.type === 'entry-list'}
  <EntryListView {block} />
{:else if block.type === 'repeat'}
  <RepeatView {block} {entryId} {prefix} />
{:else if block.type === 'item'}
  <ItemView {block} {entryId} {prefix} />
{:else if block.type === 'roll' && !prefix}
  <RollButtons {block} {entryId} />
{/if}
{#snippet failed()}<p class="block-error" role="alert">{t('error.block')}</p>{/snippet}
</svelte:boundary>

<style>
  .block-error {
    color: var(--color-warning);
    font-size: var(--font-size-small);
  }
</style>
