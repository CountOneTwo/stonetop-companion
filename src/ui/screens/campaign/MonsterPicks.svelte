<!--
  A monster's pick-or-roll tables (GM_SCREEN.md 4a, decided 2026-12-06, the user): each table with
  its book heading, 🎲 to roll it, and its options as chips to pick (up to as many as it allows; a
  "roll twice" is rolled, not picked). Used when adding the monster and in ⚙ setting one up.
  `tables`: other tables to show instead (a place's lists, one at a time where they stand; step 8.6).
  A place's tables (9.5): several picks, 🎲 adds the rolled row; a table printed inside a row is drawn
  under that row's chip (`under`).
-->
<script lang="ts">
  import type { Entry } from '../../../core/model'
  import { optionText, rollTable, tableHeading, tablesOf, type MonsterTable } from '../../../core/monsterOptions'
  import { t } from '../../../texts/texts'
  import BookText from '../../blocks/BookText.svelte'

  let { entry, picks = $bindable({}), onchange, tables: given }: { entry: Entry; picks?: Record<string, string[]>; onchange?: () => void; tables?: MonsterTable[] } = $props()
  const tables = $derived(given ?? tablesOf(entry))
  const top = $derived(tables.filter((table) => !table.under))
  const inside = (optionId: string) => tables.filter((table) => table.under === optionId)

  function set(table: MonsterTable, ids: string[]) {
    picks = { ...picks, [table.id]: ids }
    if (!ids.length) delete picks[table.id]
    onchange?.()
  }
  function toggle(table: MonsterTable, id: string) {
    const now = picks[table.id] ?? []
    if (now.includes(id)) set(table, now.filter((p) => p !== id))
    else set(table, [...now, id].slice(-table.pick))
  }
  function roll(table: MonsterTable) {
    const rolled = rollTable(table)
    set(table, table.adds ? [...new Set([...(picks[table.id] ?? []), ...rolled])] : rolled)
  }
</script>

{#snippet tableView(table: MonsterTable)}
  <fieldset class="table" class:nested={!!table.under}>
    <legend>
      <BookText text={tableHeading(entry, table)} />
      {#if table.adds}<span class="muted">· {t('place.pickSeveral')}</span>{:else if table.pick > 1}<span class="muted">· {t('fight.pickUpTo', { count: table.pick })}</span>{/if}
      <button type="button" class="roll" title={t(table.adds ? 'place.rollAdds' : 'fight.rollTable')} aria-label={t(table.adds ? 'place.rollAdds' : 'fight.rollTable')} onclick={() => roll(table)}>🎲</button>
    </legend>
    <div class="options">
      {#each table.options.filter((o) => !o.rollTwice) as option (option.id)}
        {@const on = (picks[table.id] ?? []).includes(option.id)}
        <button type="button" class="chip" class:on aria-pressed={on} onclick={() => toggle(table, option.id)}><span class="roll-no">{option.roll}</span> <BookText text={optionText(entry, option)} /></button>
        {#each inside(option.id) as inner (inner.id)}{@render tableView(inner)}{/each}
      {/each}
    </div>
  </fieldset>
{/snippet}

{#each top as table (table.id)}{@render tableView(table)}{/each}

<style>
  .table {
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    margin: 0 0 var(--space-2);
    padding: var(--space-1) var(--space-2) var(--space-2);
  }
  .table.nested {
    margin: 0 0 0 var(--space-3);
  }
  legend {
    font-weight: 700;
    padding: 0 var(--space-1);
  }
  .muted {
    font-weight: normal;
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .roll {
    font: inherit;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    cursor: pointer;
    margin-left: var(--space-1);
  }
  .options {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .chip {
    font: inherit;
    font-size: var(--font-size-small);
    text-align: left;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
  }
  .chip.on {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  .roll-no {
    font-weight: 700;
    opacity: 0.7;
  }
</style>
