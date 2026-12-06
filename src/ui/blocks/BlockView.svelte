<!--
  Draws one block: picks the building block for its type. A follower's HP comes with its maximum,
  armor and damage worked out from its picks (FollowerHpView).
-->
<script lang="ts">
  import { followerStats, isFollowerHp } from '../../core/companion'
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

  let { block, entryId, prefix = '' }: { block: Block; entryId: string; prefix?: string } = $props()
  const sheet = useSheet()
  const stats = $derived(isFollowerHp(block) && !prefix ? followerStats(sheet.entry(entryId), sheet.values) : undefined)
</script>

{#if block.type === 'text'}
  <TextView {block} />
{:else if block.type === 'checkbox'}
  <CheckboxView {block} {entryId} {prefix} />
{:else if block.type === 'choice'}
  <ChoiceView {block} {entryId} {prefix} />
{:else if block.type === 'track' && block.id === 'xp' && !prefix && sheet.entry(entryId)?.kind === 'playbook'}
  <XpTrack playbook={sheet.entry(entryId)!} />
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
