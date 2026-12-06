<!--
  Playbook tab (INTERFACE.md A2): the playbook as in the book, with a sub-tab for each attached insert.
-->
<script lang="ts">
  import { textIn, type Character } from '../../../core/model'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import EntryBook from '../../blocks/EntryBook.svelte'

  let { character, subTab = $bindable(), spread }: { character: Character; subTab: string; spread: boolean } = $props()
  const pages = $derived([character.playbookId, ...character.insertIds])
  const shown = $derived(getEntry(pages.includes(subTab) ? subTab : character.playbookId))
</script>

{#if pages.length > 1}
  <nav class="sub-tabs" aria-label={t('tabs.playbook')}>
    {#each pages as id (id)}
      {@const entry = getEntry(id)}
      <button type="button" class:active={shown?.id === id} onclick={() => (subTab = id)}>{entry ? textIn(entry.name, bookLanguage()) : id}</button>
    {/each}
  </nav>
{/if}
{#if shown}<EntryBook entry={shown} {spread} />{/if}

<style>
  .sub-tabs {
    display: flex;
    gap: var(--space-1);
    overflow-x: auto;
    padding-bottom: var(--space-1);
    border-bottom: 1px solid var(--color-line);
  }
  button {
    font: inherit;
    white-space: nowrap;
    padding: var(--space-1) var(--space-3);
    border: 1px solid var(--color-line);
    border-radius: 999px;
    background: var(--color-card);
    cursor: pointer;
  }
  .active {
    background: var(--color-accent);
    color: var(--color-card);
    border-color: var(--color-accent);
  }
</style>
