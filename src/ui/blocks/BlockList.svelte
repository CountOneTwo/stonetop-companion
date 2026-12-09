<!--
  Draws a list of blocks in book order (DATA_MODEL.md 2). Rule data the book text already says
  (trigger, roll, results, hold, starting moves) isn't drawn, except a roll on a character: its 🎲
  buttons (step 3.3). Parts added by the app get a mark.
  A heading followed by a box with the same text (an initiate's name with its box to pick them) is
  drawn once: the box with the name as its heading. A choice's own question or lead-in ("What do the
  folk of Stonetop leave as offerings?", "rites of...") is drawn above it where it adds something
  (choiceLabelsDrawn). `owner`: the name of the option these blocks belong to, if any.
  Boxes that are one "pick 2–3" (the Initiates of Danu) get the count above the first, as a choice
  does, and once enough are marked, the followers not marked fold away (decided 2026-12-06).
  Blocks the GM hides (an arcanum's second side) follow hiddenContext: folded under a spoiler (finder,
  reference), left out (an arcanum on a character, not revealed), or drawn (revealed). Step 5.3.
  Each heading and each named box has the strip of notes (RailCard, step 8.5c), unless it is inside a
  card that has one already (a move).
-->
<script lang="ts">
  import type { Block } from '../../core/model'
  import { choiceLabelsDrawn, isDrawnInBookForm, isFolded, pickGroups } from '../../core/sheet'
  import { t } from '../../texts/texts'
  import BlockView from './BlockView.svelte'
  import BookText from './BookText.svelte'
  import CheckboxView from './CheckboxView.svelte'
  import HiddenSide from './HiddenSide.svelte'
  import { useHidden } from './hiddenContext'
  import PickGroupBar from './PickGroupBar.svelte'
  import RailCard from './RailCard.svelte'
  import { valueReference } from '../../core/sheet'
  import { useSheet } from './sheetContext'
  import { dice } from '../dice.svelte'
  import { isTabled, tabledId } from '../../core/places'

  let { blocks, entryId, prefix = '', owner = '' }: { blocks: Block[]; entryId: string; prefix?: string; owner?: string } = $props()
  const sheet = useSheet()
  const hiddenMode = useHidden()
  const showHidden = $derived(hiddenMode() === 'shown')
  /** The hidden side, folded under a spoiler here (only outside a character). */
  const spoiler = $derived(hiddenMode() === 'spoiler' && !prefix ? blocks.filter((b) => b.hidden) : [])
  const groups = $derived(pickGroups(blocks, entryId, sheet.values, sheet.readonly))
  // A place's local moves roll wherever a result panel is (the GM screen, 9.2).
  const canRoll = $derived(((!sheet.readonly && !!sheet.playbookId) || ((tabledId(entryId) || isTabled(sheet.entry(entryId))) && dice.panels > 0 && !sheet.noRolls)) && !prefix)
  const drawn = $derived(blocks.filter((b) => (!b.hidden || showHidden) && (isDrawnInBookForm(b) || (b.type === 'roll' && canRoll)) && !isFolded(b, groups)))
  /** The first box of each group (or the heading drawn with it), where the count goes. */
  const barAt = $derived.by(() => {
    const at = new Map<string, string>()
    drawn.forEach((block, index) => {
      if (block.type !== 'checkbox' || !block.pickGroup || [...at.values()].includes(block.pickGroup.id)) return
      at.set(isNamedBox(index) ? drawn[index - 1].id : block.id, block.pickGroup.id)
    })
    return at
  })
  const labelled = $derived(choiceLabelsDrawn(drawn, owner))
  const isNameOfNext = (block: Block, index: number): boolean => {
    const next = drawn[index + 1]
    return block.type === 'text' && block.style === 'heading' && next?.type === 'checkbox' && next.label.en === block.text.en
  }
  const isNamedBox = (index: number): boolean => index > 0 && isNameOfNext(drawn[index - 1], index - 1)
</script>

{#each drawn as block, index (block.id)}
  {#if barAt.has(block.id)}<PickGroupBar group={groups.get(barAt.get(block.id)!)!} />{/if}
  {#if isNameOfNext(block, index)}
    <!-- drawn with the box after it -->
  {:else if block.type === 'checkbox' && isNamedBox(index)}
    <div class="named"><RailCard noteKey={valueReference(entryId, block.id, prefix)}><CheckboxView {block} {entryId} {prefix} big /></RailCard></div>
  {:else if block.appExtra}
    <div class="app-extra" title={t('sheet.appExtra')}><BlockView {block} {entryId} {prefix} /></div>
  {:else}
    {#if block.type === 'choice' && labelled.has(block.id)}<p class="lead"><BookText text={block.label} /></p>{/if}
    {#if block.type === 'text' && block.style === 'heading'}
      <RailCard noteKey={valueReference(entryId, block.id, prefix)}><BlockView {block} {entryId} {prefix} /></RailCard>
    {:else}
      <BlockView {block} {entryId} {prefix} />
    {/if}
  {/if}
{/each}
{#if spoiler.some(isDrawnInBookForm)}<HiddenSide blocks={spoiler} {entryId} />{/if}

<style>
  .lead {
    margin: var(--space-3) 0 0;
    font-weight: 600;
  }
  .named {
    margin-top: var(--space-4);
  }
  .app-extra {
    border-left: 3px dotted var(--color-good);
    padding-left: var(--space-2);
  }
</style>
