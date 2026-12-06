<!--
  An item block in the library's entry editor (decided 2026-12-06, the user: like the Gear tab's item
  editor): load as chips (none for a small item), the words before the tags ("iron", "~25 ft"), then
  the tag chips with own tags and uses (ui/blocks/TagPicker.svelte). What is printed after the name is
  written back from these; uses also put the ○ to tick under the item (`onuses`).
-->
<script lang="ts">
  import { untrack } from 'svelte'
  import { itemDetails, itemParts } from '../../../core/libraryEntries'
  import type { ItemBlock, LocalizedText } from '../../../core/model'
  import { t } from '../../../texts/texts'
  import TagPicker from '../../blocks/TagPicker.svelte'
  import TextField from './TextField.svelte'

  let { block, translating, onuses }: { block: ItemBlock; translating: boolean; onuses: (uses: string) => void } = $props()

  const start = untrack(() => itemParts(block.details))
  let before: LocalizedText | undefined = $state(start.before)
  let tags = $state(start.tags)
  let uses = $state(start.uses)
  let ownDe = $state(start.ownDe)

  // Written back only once something is changed (a copied book item keeps its printed text until then).
  let changed = false
  $effect(() => {
    const details = itemDetails({ before, tags, uses, ownDe }, translating)
    if (!untrack(() => changed)) {
      changed = true
      return
    }
    untrack(() => {
      if (details) block.details = details
      else delete block.details
    })
  })
  let lastUses = start.uses
  $effect(() => {
    if (uses === lastUses) return
    lastUses = uses
    untrack(() => onuses(uses))
  })
</script>

<div class="field">
  <span class="lab">{t('library.field.load')}</span>
  {#if block.small}
    <span class="muted">{t('itemEditor.small')}</span>
  {:else}
    <div class="chips">
      {#each [0, 1, 2, 3] as n (n)}
        <button type="button" class="chip" class:on={block.load === n} aria-pressed={block.load === n} onclick={() => (block.load = n)}>{n ? '◇'.repeat(n) : '0'}</button>
      {/each}
    </div>
  {/if}
</div>
<TextField label={t('library.field.before')} text={before} {translating} onchange={(text) => (before = text)} />
<TagPicker bind:tags bind:uses bind:ownDe {translating} />

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .lab {
    font-size: var(--font-size-small);
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--color-muted);
  }
  .muted {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }
  .chip {
    font: inherit;
    font-size: var(--font-size-small);
    min-height: 2rem;
    padding: 2px var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: 1rem;
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
  }
  .chip.on {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
</style>
