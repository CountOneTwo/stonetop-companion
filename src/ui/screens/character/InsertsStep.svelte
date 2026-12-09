<!--
  The guided creation's Inserts step (decided 2026-12-06, the user): the inserts the playbook or a
  taken move brings, each with what brings it and an Attach button; any other insert from a list;
  then each attached insert in book form, to fill in right here (as on the Inserts tab). Removing
  is done on the Inserts tab. The Inventory isn't offered: every character has it (Gear tab).
-->
<script lang="ts">
  import { addInsert } from '../../../core/characters'
  import { suggestedInserts } from '../../../core/creation'
  import { textIn, type Entry } from '../../../core/model'
  import { attachableInserts, getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import EntryBook from '../../blocks/EntryBook.svelte'
  import type { CharacterSession } from '../../characterSession.svelte'

  let { session, playbook }: { session: CharacterSession; playbook: Entry } = $props()
  const suggested = $derived(suggestedInserts(playbook, session.values, session.entry))
  const attached = $derived(session.character.insertIds.map(getEntry).filter((e) => e !== undefined))
  const others = $derived(attachableInserts.filter((e) => !session.character.insertIds.includes(e.id) && !suggested.some((s) => s.insertId === e.id)))
  let adding = $state('')
  const nameOf = (id: string) => {
    const entry = getEntry(id)
    return entry ? textIn(entry.name, bookLanguage()) : id
  }
  const attach = (id: string) => session.apply(addInsert(session.character, id))
</script>

<p>{t('creation.inserts.lead')}</p>
<h3>{t('creation.inserts.suggested')}</h3>
{#if suggested.length}
  <ul class="suggested">
    {#each suggested as { insertId, from } (insertId)}
      {@const isAttached = session.character.insertIds.includes(insertId)}
      <li>
        <span><strong>{nameOf(insertId)}</strong> <span class="from">{from.startsWith('move/') ? t('creation.inserts.fromMove', { name: nameOf(from) }) : t('creation.inserts.fromPlaybook')}</span></span>
        <button type="button" class:done={isAttached} disabled={isAttached} onclick={() => attach(insertId)}>
          {isAttached ? t('creation.inserts.attached') : `+ ${t('creation.inserts.attach')}`}
        </button>
      </li>
    {/each}
  </ul>
{:else}
  <p class="muted">{t('creation.inserts.none')}</p>
{/if}

{#if others.length}
  <form
    class="other"
    onsubmit={(event) => {
      event.preventDefault()
      if (adding) attach(adding)
      adding = ''
    }}
  >
    <label for="other-insert">{t('creation.inserts.other')}</label>
    <select id="other-insert" bind:value={adding}>
      <option value="">{t('inserts.choose')}</option>
      {#each others as insert (insert.id)}<option value={insert.id}>{textIn(insert.name, bookLanguage())}</option>{/each}
    </select>
    <button type="submit" disabled={!adding}>+ {t('inserts.add')}</button>
  </form>
{/if}
<p class="muted">{t('inserts.hint')}</p>

{#each attached as insert (insert.id)}
  <div class="insert"><EntryBook entry={insert} /></div>
{/each}

<style>
  /* Headings in ink; brown is for things to tap (step 10.6). */
  h3 {
    color: var(--color-ink);
    margin: var(--space-3) 0 var(--space-1);
    font-size: var(--font-size-normal);
  }
  .suggested {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .suggested li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-1) 0;
    border-bottom: 1px solid var(--color-line);
  }
  .from,
  .muted {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  button {
    font: inherit;
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-accent);
    background: var(--color-accent);
    color: var(--color-on-accent);
    cursor: pointer;
  }
  button:disabled {
    cursor: default;
    opacity: 0.5;
  }
  button.done {
    background: var(--color-card);
    color: var(--color-good);
    border-color: var(--color-good);
    opacity: 1;
  }
  .other {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    margin-top: var(--space-3);
    font-size: var(--font-size-small);
  }
  .other select {
    font: inherit;
  }
  .insert {
    margin-top: var(--space-4);
    border-top: 2px solid var(--color-line);
    padding-top: var(--space-2);
  }
</style>
