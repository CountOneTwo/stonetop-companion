<!--
  Draws one block: picks the building block for its type.
-->
<script lang="ts">
  import type { Block } from '../../core/model'
  import CheckboxView from './CheckboxView.svelte'
  import ChoiceView from './ChoiceView.svelte'
  import EntryListView from './EntryListView.svelte'
  import FillInView from './FillInView.svelte'
  import ItemView from './ItemView.svelte'
  import RepeatView from './RepeatView.svelte'
  import StatsView from './StatsView.svelte'
  import TextView from './TextView.svelte'
  import TrackView from './TrackView.svelte'

  let { block, entryId, prefix = '' }: { block: Block; entryId: string; prefix?: string } = $props()
</script>

{#if block.type === 'text'}
  <TextView {block} />
{:else if block.type === 'checkbox'}
  <CheckboxView {block} {entryId} {prefix} />
{:else if block.type === 'choice'}
  <ChoiceView {block} {entryId} {prefix} />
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
{/if}
