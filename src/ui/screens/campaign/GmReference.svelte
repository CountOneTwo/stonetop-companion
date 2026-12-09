<!--
  The campaign screen's Reference tab (step 6.2, decided 2026-12-06, the user): the GM's agenda,
  principles and GM moves (general, exploration, homefront, threats) as a cheat sheet. Each group is
  a list of names; tap one to unfold the book's text. Groups fold too; the book's page is next to each.
  Step 8.5b (decided 2026-12-07, the user): first a card for the campaign's content (excluded, veiled,
  special; kept with the steading, so players read it there), and the cards fill fixed columns top to
  bottom, so folding or opening one never leaves a gap beside a tall neighbor. Each GM move and the
  content card have the strip of notes (RailCard, step 8.5c).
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
  import { steadings } from '../../steadings.svelte'
  import RailCard from '../../blocks/RailCard.svelte'
  import { steadingData } from '../../../core/steading'
  import { textIn } from '../../../core/model'
  import { bookLanguage } from '../../../texts/language.svelte'

  // The campaign open: its steading in rolls, Seasons Change on its move (9.8).
  provideSheet({
    values: {},
    readonly: true,
    set: () => {},
    entry: getEntry,
    get campaignId() {
      return fight.campaign?.id
    },
  })
  const groups = gmReference([...bookEntries.values()])
  // 📌 pins a GM move to the board shown (step 6.3); ✓ for a moment after.
  let pinned = $state('')
  async function pin(id: string) {
    await boards.pin(id, undefined, t('boards.firstName'))
    pinned = id
    setTimeout(() => pinned === id && (pinned = ''), 1500)
  }
  // The campaign's content lists (Book I p. 165, kept in the steading).
  const campaignId = $derived(fight.campaign?.id)
  $effect(() => {
    if (campaignId) void steadings.load(campaignId)
  })
  const steading = $derived(campaignId ? steadings.current[campaignId] : undefined)
  type ContentField = 'excluded' | 'veiled' | 'special'
  const setContent = (field: ContentField, text: string) => {
    if (campaignId && steading) steadings.change(campaignId, { ...steading, content: { ...steading.content, [field]: text } }, true)
  }
  const tx = (text: { en: string; de?: string }) => textIn(text, bookLanguage())

  // Fixed columns, as many as fit (each at least 20rem); card n goes to column n mod count.
  let width = $state(0)
  const columnCount = $derived(Math.max(1, Math.floor((width + 16) / (320 + 16))))
  type Card = { kind: 'content' } | { kind: 'group'; group: (typeof groups)[number] }
  const cards: Card[] = [{ kind: 'content' }, ...groups.map((group) => ({ kind: 'group' as const, group }))]
  const columns = $derived(Array.from({ length: columnCount }, (_, c) => cards.filter((_, i) => i % columnCount === c)))
  const pageOf = (groupEntries: { source: { type: string; page?: number } }[]) => groupEntries.find((e) => e.source.page)?.source.page
</script>

<div class="reference" bind:clientWidth={width}>
  {#each columns as column, c (c)}
    <div class="column">
      {#each column as card (card.kind === 'content' ? 'content' : card.group.group)}
        {#if card.kind === 'content'}
          {#if steading}
            <details class="group" open>
              <summary><h3>{t('steading.content')}</h3><span class="page">{t('finder.bookPage', { book: 'I', page: 165 })}</span></summary>
              <RailCard noteKey="steading:content">
                <p class="hint">{tx(steadingData.content.intro)}</p>
                {#each ['excluded', 'veiled', 'special'] as const as field (field)}
                  <label class="field">{tx(steadingData.content[field])}<textarea rows="2" value={steading.content[field]} oninput={(e) => setContent(field, e.currentTarget.value)}></textarea></label>
                {/each}
                <p class="hint">{t('gmReference.contentHint')}</p>
              </RailCard>
            </details>
          {/if}
        {:else}
          {@const { group, entries } = card.group}
          <details class="group" open>
            <summary>
              <h3>{t(`gmReference.${group}`)}</h3>
              {#if pageOf(entries)}<span class="page">{t('finder.bookPage', { book: 'I', page: pageOf(entries)! })}</span>{/if}
            </summary>
            {#if entries.length === 1 && group === 'gm-agenda'}
              <RailCard noteKey={entries[0].id} report={entries[0]}><div class="text"><BlockList blocks={entries[0].blocks} entryId={entries[0].id} /></div></RailCard>
            {:else}
              <ul>
                {#each entries as entry (entry.id)}
                  <li>
                    <RailCard noteKey={entry.id} report={entry}>
                      <details class="entry">
                        <summary><BookText text={entry.name} />{#if fight.campaign}<button type="button" class="pin" title={boards.current ? t('boards.pinTo', { name: boards.current.name }) : t('boards.pinNew')} aria-label={boards.current ? t('boards.pinTo', { name: boards.current.name }) : t('boards.pinNew')} onclick={(event) => { event.preventDefault(); pin(entry.id) }}>{pinned === entry.id ? '✓' : '📌'}</button>{/if}</summary>
                        <div class="text"><BlockList blocks={entry.blocks} entryId={entry.id} /></div>
                      </details>
                    </RailCard>
                  </li>
                {/each}
              </ul>
            {/if}
          </details>
        {/if}
      {/each}
    </div>
  {/each}
</div>

<style>
  .reference {
    display: flex;
    gap: var(--space-3);
    align-items: flex-start;
  }
  .column {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .hint {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    margin: var(--space-2) 0;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    font-size: var(--font-size-small);
    margin-bottom: var(--space-2);
  }
  textarea {
    font: inherit;
    width: 100%;
    box-sizing: border-box;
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
  /* Headings in ink; brown is for things to tap (step 10.6). */
  h3 {
    margin: 0;
    color: var(--color-ink);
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
