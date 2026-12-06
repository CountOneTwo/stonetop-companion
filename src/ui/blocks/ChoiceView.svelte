<!--
  "Pick N from this list": each option with its box, a blank line where the book prints one, and
  what comes with it (its text, its own move or a nested choice). Once N are picked, the other
  options are hidden; untick one and they come back (decided 2026-12-06). Not on a read-only sheet.
-->
<script lang="ts">
  import { textIn, type ChoiceBlock } from '../../core/model'
  import { blankTextReference, pickedOptions, toggleOption, valueReference } from '../../core/sheet'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import BlankLine from './BlankLine.svelte'
  import BlockList from './BlockList.svelte'
  import BookText from './BookText.svelte'
  import { useSheet } from './sheetContext'
  import Tick from './Tick.svelte'

  let { block, entryId, prefix = '' }: { block: ChoiceBlock; entryId: string; prefix?: string } = $props()
  const sheet = useSheet()
  const reference = $derived(valueReference(entryId, block.id, prefix))
  const picked = $derived(pickedOptions(sheet.values[reference], block))
  const full = $derived(!sheet.readonly && picked.length >= block.pick)
  const range = $derived(
    block.minimumPick !== undefined && block.minimumPick !== block.pick
      ? t('sheet.pickRange', { from: block.minimumPick, to: block.pick })
      : t('sheet.pick', { count: block.pick }),
  )
</script>

<fieldset class="choice">
  <legend><span class="count">{range}</span> <span class="picked">{picked.length}/{block.pick}</span></legend>
  {#each block.options as option (option.id)}
    {@const checked = picked.includes(option.id)}
    {#if checked || !full}
    <div class="option" class:checked>
      <div class="line">
        <Tick
          {checked}
          shape={option.load ? 'diamond' : 'square'}
          disabled={sheet.readonly}
          label={textIn(option.label, bookLanguage())}
          onclick={() => sheet.set(reference, toggleOption(picked, option.id, block))}
        />
        {#if option.load}<span class="load" title={t('sheet.load')}>{'◇'.repeat(option.load)}</span>{/if}
        {#if option.blank && option.label.en.trim() === '___'}
          <BlankLine reference={blankTextReference(reference, option.id)} label={textIn(block.label, bookLanguage())} />
        {:else}
          <span class="label"><BookText text={option.label} /></span>
          {#if option.blank}<BlankLine reference={blankTextReference(reference, option.id)} label={textIn(option.label, bookLanguage())} />{/if}
        {/if}
      </div>
      {#if option.details?.length}
        <div class="details"><BlockList blocks={option.details} {entryId} {prefix} owner={option.label.en} /></div>
      {/if}
    </div>
    {/if}
  {/each}
</fieldset>

<style>
  .choice {
    border: none;
    padding: 0;
    margin: var(--space-2) 0;
  }
  legend {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    padding: 0;
  }
  .picked {
    margin-left: var(--space-1);
  }
  .line {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 var(--space-1);
  }
  /* A long option wraps beside its box instead of dropping below it. */
  .line > .label {
    flex: 1 1 10rem;
  }
  .option.checked > .line > .label {
    font-weight: 600;
  }
  .load {
    color: var(--color-accent);
    letter-spacing: -2px;
  }
  .details {
    margin-left: 2.25rem;
    font-size: 0.95em;
    color: var(--color-ink);
  }
  .details :global(p) {
    margin-top: 0;
  }
</style>
