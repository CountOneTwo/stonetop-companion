<!--
  Inserts tab (INTERFACE.md A2, A2b): each attached insert as a card with its tracked things,
  a button to open it in book form and one to remove it (asks first); "+ Add insert" below.
-->
<script lang="ts">
  import { addInsert, removeInsert } from '../../../core/characters'
  import { textIn, type Character } from '../../../core/model'
  import { blocksFor } from '../../../core/sheet'
  import { attachableInserts, getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import BookText from '../../blocks/BookText.svelte'
  import LabelledBlocks from '../../blocks/LabelledBlocks.svelte'
  import type { CharacterSession } from '../../characterSession.svelte'

  let { session, onopen }: { session: CharacterSession; onopen: (insertId: string) => void } = $props()
  const character: Character = $derived(session.character)
  const attached = $derived(character.insertIds.map(getEntry).filter((e) => e !== undefined))
  const available = $derived(attachableInserts.filter((e) => !character.insertIds.includes(e.id)))
  let adding = $state('')

  function remove(insertId: string, name: string) {
    if (confirm(t('inserts.removeConfirm', { name }))) session.apply(removeInsert(character, insertId))
  }
</script>

{#if attached.length === 0}<p class="empty">{t('inserts.none')}</p>{/if}

{#each attached as insert (insert.id)}
  <article class="card">
    <header>
      <h3><BookText text={insert.name} /></h3>
      <button type="button" onclick={() => onopen(insert.id)}>{t('inserts.open')}</button>
      <button type="button" class="quiet" onclick={() => remove(insert.id, textIn(insert.name, bookLanguage()))}>{t('inserts.remove')}</button>
    </header>
    <LabelledBlocks blocks={blocksFor(insert, 'sheet')} entryId={insert.id} />
  </article>
{/each}

{#if available.length}
  <form
    class="add"
    onsubmit={(event) => {
      event.preventDefault()
      if (adding) session.apply(addInsert(character, adding))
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
  .card {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
    margin-bottom: var(--space-3);
  }
  header {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  h3 {
    flex: 1;
    margin: 0;
    color: var(--color-accent);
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
  .add {
    display: flex;
    gap: var(--space-2);
  }
  .empty,
  .hint {
    color: var(--color-muted);
  }
  .hint {
    font-size: var(--font-size-small);
  }
</style>
