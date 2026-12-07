<!--
  Inserts tab (INTERFACE.md A2, A2b): the attached inserts, each in full as in the book (decided
  2026-12-06: a partial card was not usable). With several, a sub-tab per insert. Under the insert:
  remove it (asks first) and "+ Add insert".
-->
<script lang="ts">
  import { addInsert, removeInsert } from '../../../core/characters'
  import { textIn, type Character } from '../../../core/model'
  import { attachableInserts, getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import EntryBook from '../../blocks/EntryBook.svelte'
  import InsertHints from '../../blocks/InsertHints.svelte'
  import { hintsOn } from '../../../core/insertHints'
  import type { CharacterSession } from '../../characterSession.svelte'

  let { session, spread }: { session: CharacterSession; spread: boolean } = $props()
  const character: Character = $derived(session.character)
  const attached = $derived(character.insertIds.map(getEntry).filter((e) => e !== undefined))
  const available = $derived(attachableInserts.filter((e) => !character.insertIds.includes(e.id)))
  let chosen = $state('')
  const shown = $derived(attached.find((e) => e.id === chosen) ?? attached[0])
  let adding = $state('')
  /** Inserts with hints still open (step 8.2): a dot on their sub-tab. */
  const hinted = $derived(new Set(attached.filter((e) => hintsOn(e.id, session.values, getEntry).some((s) => s.state === 'open')).map((e) => e.id)))

  function remove(insertId: string, name: string) {
    if (confirm(t('inserts.removeConfirm', { name }))) session.apply(removeInsert(character, insertId))
  }
</script>

{#if attached.length > 1}
  <nav class="sub-tabs" aria-label={t('tabs.inserts')}>
    {#each attached as insert (insert.id)}
      <button type="button" class="tab" class:active={shown?.id === insert.id} onclick={() => (chosen = insert.id)}>{textIn(insert.name, bookLanguage())}{#if hinted.has(insert.id)}<span class="dot" title={t('hints.title')}> •</span>{/if}</button>
    {/each}
  </nav>
{/if}

{#if shown}
  <InsertHints insert={shown} />
  <EntryBook entry={shown} {spread} />
  <p class="remove">
    <button type="button" class="quiet" onclick={() => remove(shown.id, textIn(shown.name, bookLanguage()))}>{t('inserts.remove')}: {textIn(shown.name, bookLanguage())}</button>
  </p>
{:else}
  <p class="empty">{t('inserts.none')}</p>
{/if}

{#if available.length}
  <form
    class="add"
    onsubmit={(event) => {
      event.preventDefault()
      if (adding) {
        session.apply(addInsert(character, adding))
        chosen = adding
      }
      adding = ''
    }}
  >
    <select bind:value={adding} aria-label={t('inserts.add')}>
      <option value="">{t('inserts.choose')}</option>
      {#each available as insert (insert.id)}<option value={insert.id}>{textIn(insert.name, bookLanguage())}</option>{/each}
    </select>
    <button type="submit" disabled={!adding}>+ {t('inserts.add')}</button>
  </form>
{/if}
<p class="hint">{t('inserts.hint')}</p>

<style>
  .sub-tabs {
    display: flex;
    gap: var(--space-1);
    overflow-x: auto;
    padding-bottom: var(--space-1);
    border-bottom: 1px solid var(--color-line);
  }
  .tab {
    white-space: nowrap;
    border-radius: 999px;
    border-color: var(--color-line);
    color: var(--color-ink);
  }
  .tab.active {
    background: var(--color-accent);
    color: var(--color-on-accent);
    border-color: var(--color-accent);
  }
  button,
  select {
    font: inherit;
    padding: var(--space-1) var(--space-3);
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  select {
    color: var(--color-ink);
    border-color: var(--color-line);
    flex: 1;
    min-width: 0;
  }
  button:disabled {
    opacity: 0.5;
  }
  .quiet {
    border-color: var(--color-line);
    color: var(--color-muted);
  }
  .remove {
    text-align: right;
  }
  .add {
    display: flex;
    gap: var(--space-2);
    margin-top: var(--space-3);
  }
  .empty,
  .hint {
    color: var(--color-muted);
  }
  .hint {
    font-size: var(--font-size-small);
  }
</style>
