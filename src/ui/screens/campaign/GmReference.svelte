<!--
  The campaign screen's Reference tab (step 6.2, decided 2026-12-06, the user): the GM's agenda,
  principles and GM moves (general, exploration, homefront, threats) as a cheat sheet. Each group is
  a list of names; tap one to unfold the book's text. Groups fold too; the book's page is next to each.
-->
<script lang="ts">
  import { gmReference } from '../../../core/gmReference'
  import { bookEntries, getEntry } from '../../../content/library'
  import { t } from '../../../texts/texts'
  import BlockList from '../../blocks/BlockList.svelte'
  import BookText from '../../blocks/BookText.svelte'
  import { provideSheet } from '../../blocks/sheetContext'
  import { boards } from '../../boards.svelte'
  import { fight } from '../../fight.svelte'

  provideSheet({ values: {}, readonly: true, set: () => {}, entry: getEntry })
  const groups = gmReference([...bookEntries.values()])
  // 📌 pins a GM move to the board shown (step 6.3); ✓ for a moment after.
  let pinned = $state('')
  async function pin(id: string) {
    await boards.pin(id, undefined, t('boards.firstName'))
    pinned = id
    setTimeout(() => pinned === id && (pinned = ''), 1500)
  }
  const pageOf = (groupEntries: { source: { type: string; page?: number } }[]) => groupEntries.find((e) => e.source.page)?.source.page
</script>

<div class="reference">
  {#each groups as { group, entries } (group)}
    <details class="group" open>
      <summary>
        <h3>{t(`gmReference.${group}`)}</h3>
        {#if pageOf(entries)}<span class="page">{t('finder.bookPage', { book: 'I', page: pageOf(entries)! })}</span>{/if}
      </summary>
      {#if entries.length === 1 && group === 'gm-agenda'}
        <div class="text"><BlockList blocks={entries[0].blocks} entryId={entries[0].id} /></div>
      {:else}
        <ul>
          {#each entries as entry (entry.id)}
            <li>
              <details class="entry">
                <summary><BookText text={entry.name} />{#if fight.campaign}<button type="button" class="pin" title={boards.current ? t('boards.pinTo', { name: boards.current.name }) : t('boards.pinNew')} aria-label={boards.current ? t('boards.pinTo', { name: boards.current.name }) : t('boards.pinNew')} onclick={(event) => { event.preventDefault(); pin(entry.id) }}>{pinned === entry.id ? '✓' : '📌'}</button>{/if}</summary>
                <div class="text"><BlockList blocks={entry.blocks} entryId={entry.id} /></div>
              </details>
            </li>
          {/each}
        </ul>
      {/if}
    </details>
  {/each}
</div>

<style>
  .reference {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
    gap: var(--space-3);
    align-items: start;
  }
  .group {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
  }
  .group > summary {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
    cursor: pointer;
    list-style: none;
  }
  .group > summary::-webkit-details-marker {
    display: none;
  }
  h3 {
    margin: 0;
    color: var(--color-accent);
  }
  .page {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  ul {
    list-style: none;
    margin: var(--space-2) 0 0;
    padding: 0;
  }
  li {
    border-top: 1px solid var(--color-line);
  }
  .entry > summary {
    cursor: pointer;
    padding: var(--space-1) 0;
    font-weight: 600;
  }
  .pin {
    float: right;
    border: none;
    background: none;
    cursor: pointer;
    font: inherit;
    opacity: 0.6;
  }
  .pin:hover {
    opacity: 1;
  }
  .entry[open] > summary {
    color: var(--color-accent);
  }
  .text {
    padding: 0 0 var(--space-2);
  }
</style>
