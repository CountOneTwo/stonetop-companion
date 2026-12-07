<!--
  Hint cards on an insert (step 8.2, core/insertHints.ts): what a move taken asks of the insert, each
  with Do it where the app can apply it and a tick to mark it done by hand. Done ones fold into
  "Done (n)" with Undo. For the Crew, the numbers the applied hints give (HP each, damage).
-->
<script lang="ts">
  import { applyHint, hintEffects, hintsOn, undoHint } from '../../core/insertHints'
  import { textIn, type Entry, type StatsBlock } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import BookText from './BookText.svelte'
  import { useSheet } from './sheetContext'

  let { insert }: { insert: Entry } = $props()
  const sheet = useSheet()
  const states = $derived(sheet.playbookId ? hintsOn(insert.id, sheet.values, sheet.entry) : [])
  const open = $derived(states.filter((s) => s.state === 'open'))
  const done = $derived(states.filter((s) => s.state !== 'open'))
  let showDone = $state(false)
  /** The Crew's numbers with the applied hints (its own stats block: base HP and damage die). */
  const numbers = $derived.by(() => {
    const stats = insert.blocks.find((b): b is StatsBlock => b.type === 'stats' && b.id === 'stats')
    if (!stats?.baseHp || !done.some((s) => s.state === 'applied' && (s.hint.apply?.hp || s.hint.apply?.damageDie || s.hint.apply?.damageStep))) return undefined
    const changed = hintEffects(states, stats.damageDie)
    return { hp: stats.baseHp + changed.hp, die: changed.die }
  })
  const change = (changes: [string, unknown][]) => {
    for (const [reference, value] of changes) sheet.set(reference, value as never)
  }
</script>

{#if states.length}
  <section class="hints" aria-label={t('hints.title')}>
    {#if open.length}
      <h3>{t('hints.title')}</h3>
      <ul>
        {#each open as s (s.key)}
          <li>
            <BookText text={s.hint.text} />
            {#if !sheet.readonly}
              <span class="actions">
                {#if s.hint.apply && s.hint.doIt}
                  <button type="button" class="compact primary" onclick={() => change(applyHint(s))}>{t('hints.doIt')}: {textIn(s.hint.doIt, bookLanguage())}</button>
                {/if}
                <label class="tick"><input type="checkbox" checked={false} onchange={() => change([[s.key, 'done']])} /> {t('hints.done')}</label>
              </span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
    {#if numbers}
      <p class="numbers">{t('hints.crewNumbers', { hp: numbers.hp, die: numbers.die ?? '' })}</p>
    {/if}
    {#if done.length}
      <button type="button" class="quiet compact" aria-expanded={showDone} onclick={() => (showDone = !showDone)}>{showDone ? '▾' : '▸'} {t('hints.doneList', { count: done.length })}</button>
      {#if showDone}
        <ul class="done">
          {#each done as s (s.key)}
            <li>
              <BookText text={s.hint.text} />
              <span class="state">{s.state === 'applied' ? t('hints.applied') : t('hints.markedDone')}</span>
              {#if !sheet.readonly}<button type="button" class="quiet compact" onclick={() => change(undoHint(s))}>{t('hints.undo')}</button>{/if}
            </li>
          {/each}
        </ul>
      {/if}
    {/if}
  </section>
{/if}

<style>
  .hints {
    border: 1px solid var(--color-accent);
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
    margin: 0 0 var(--space-3);
    background: var(--color-surface);
  }
  h3 {
    margin: 0 0 var(--space-1);
    font-size: var(--font-size-base);
  }
  ul {
    list-style: none;
    margin: 0 0 var(--space-1);
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-2);
  }
  li :global(p) {
    margin: 0;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }
  .tick {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--font-size-small);
  }
  .done li,
  .numbers,
  .state {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .numbers {
    margin: 0 0 var(--space-1);
  }
</style>
