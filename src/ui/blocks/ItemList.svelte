<!--
  The Inventory's items, compact (decided 2026-12-06): one line per item instead of a card, its ◇ (or
  □) first, then its name and tags, then its uses (○) on the same line where they fit; in parallel
  columns where the screen has room. Small items have short names, so they get narrower columns.
  The book groups its items by kind with space between; each group gets a heading here.
-->
<script lang="ts">
  import type { Entry, EntryListBlock, ItemBlock, LocalizedText } from '../../core/model'
  import { withoutCircles } from '../../core/load'
  import BlockView from './BlockView.svelte'
  import BookText from './BookText.svelte'
  import ItemView from './ItemView.svelte'
  import RailCard from './RailCard.svelte'

  let { entries, groups = [] }: { entries: Entry[]; groups?: EntryListBlock['groups'] } = $props()
  /** The ○ printed in the text, where the item has a row of them to tick: shown once, tickable. */
  function withCirclesStripped(block: ItemBlock, entry: Entry): ItemBlock {
    if (!block.details || !entry.blocks.some((b) => b.type === 'track')) return block
    return { ...block, details: withoutCircles(block.details) }
  }
  const small = $derived(entries.every((e) => e.blocks.some((b) => b.type === 'item' && b.small)))
  /** The entries split at the group headings; one group without a heading if there are none. */
  const sections = $derived.by(() => {
    const out: { label?: LocalizedText; entries: Entry[] }[] = []
    for (const entry of entries) {
      const group = groups.find((g) => g.firstEntryId === entry.id)
      if (group || out.length === 0) out.push({ label: group?.label, entries: [] })
      out[out.length - 1].entries.push(entry)
    }
    return out
  })
</script>

<div class="groups" class:small>
  {#each sections as section, index (index)}
    <section class="group">
      {#if section.label}<h5><BookText text={section.label} /></h5>{/if}
      <ul class="items">
        {#each section.entries as entry (entry.id)}
          <li id={entry.id}>
            <RailCard noteKey={entry.id}><div class="line">
            {#each entry.blocks as block (block.id)}
              {#if block.type === 'item'}
                <ItemView block={withCirclesStripped(block, entry)} entryId={entry.id} name={entry.name} />
              {:else}
                <span class="extra"><BlockView {block} entryId={entry.id} /></span>
              {/if}
            {/each}
            </div></RailCard>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</div>

<style>
  /* Groups flow in columns where the screen has room; a group stays together. */
  .groups {
    columns: 18rem;
    column-gap: var(--space-5, 1.5rem);
    margin: var(--space-2) 0;
  }
  .groups.small {
    columns: 9rem;
  }
  .group {
    break-inside: avoid;
    margin-bottom: var(--space-2);
  }
  /* The long last group of small items (Awl … Whistle) may break across columns. */
  .groups.small .group:last-child {
    break-inside: auto;
  }
  h5 {
    margin: 0;
    font-size: var(--font-size-small);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-muted);
  }
  .items {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  li {
    break-inside: avoid;
    padding: 2px 0;
    border-bottom: 1px dotted var(--color-line);
  }
  /* One line per item: its boxes, name and tags, then its uses; the note strip (RailCard) stands right of it. */
  .line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 var(--space-2);
  }
  /* Uses (○) on the item's line, without their own label and spacing. */
  .extra :global(.track) {
    margin: 0;
  }
  .extra :global(.track .label) {
    display: none;
  }
</style>
