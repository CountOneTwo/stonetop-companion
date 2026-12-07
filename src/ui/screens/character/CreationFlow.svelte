<!--
  Creating a character step by step (CHARACTER_SHEET.md 3, step 4.2): the playbook one heading at a
  time, in the book's order, drawn as on the Playbook tab (so every pick works the same). On top: the
  steps as small numbered buttons to jump to any of them. Under the step: what is still open (a
  reminder, never a block), and the buttons Back, 🎲 Pick for me (random picks for what is still open
  in this step), Next; on the last step Finish. The step reached is saved with the character, so a
  half-made character opens where it was left. "Leave the guide" shows the full sheet at once; nothing
  picked here is locked. The app's own Inserts step (before the introductions) attaches the inserts the
  playbook or a move brings; Pick for me attaches them all.
-->
<script lang="ts">
  import { addInsert, setCreationStep } from '../../../core/characters'
  import { creationSteps, insertsStepId, pickForMe, stepGaps, suggestedInserts, type Gap } from '../../../core/creation'
  import InsertsStep from './InsertsStep.svelte'
  import { fairRandom } from '../../../core/dice'
  import { textIn } from '../../../core/model'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import BlockList from '../../blocks/BlockList.svelte'
  import type { CharacterSession } from '../../characterSession.svelte'

  let { session }: { session: CharacterSession } = $props()
  const playbook = $derived(getEntry(session.character.playbookId))
  const steps = $derived(playbook ? creationSteps(playbook) : [])
  const at = $derived(Math.min(Math.max(session.character.creationStep ?? 0, 0), Math.max(steps.length - 1, 0)))
  // On a phone the step buttons scroll sideways: keep the current one in view (step 7.1).
  let stepRow: HTMLOListElement | undefined = $state()
  $effect(() => {
    void at
    stepRow?.querySelector('[aria-current="step"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })
  const step = $derived(steps[at])
  const gaps = $derived(playbook && step ? stepGaps(step, playbook, session.values, session.entry, session.character.insertIds) : [])
  const stepTitle = (n: number) => (steps[n]?.title ? textIn(steps[n].title!, bookLanguage()) : t('creation.start'))
  let nothingLeft = $state(false)

  function go(to: number | undefined) {
    session.apply(setCreationStep(session.character, to))
    nothingLeft = false
    window.scrollTo(0, 0)
  }
  function pick() {
    if (!playbook || !step) return
    if (step.id === insertsStepId) {
      const missing = suggestedInserts(playbook, session.values, session.entry).filter((s) => !session.character.insertIds.includes(s.insertId))
      nothingLeft = missing.length === 0
      for (const { insertId } of missing) session.apply(addInsert(session.character, insertId))
      return
    }
    const changes = pickForMe(step, playbook, session.values, session.entry, fairRandom)
    nothingLeft = changes.length === 0
    for (const [reference, value] of changes) session.set(reference, value)
  }
  const nameOf = (id: string) => {
    const entry = getEntry(id)
    return entry ? textIn(entry.name, bookLanguage()) : id
  }
  function gapText(gap: Gap): string {
    const names = (gap.ids ?? []).map(nameOf)
    return t(gap.key, {
      label: gap.label ? textIn(gap.label, bookLanguage()) : '',
      picked: gap.picked ?? 0,
      pick: gap.pick ?? 0,
      left: gap.left ?? 0,
      names: names.join(gap.key === 'creation.gap.oneOf' ? t('rules.or') : ', '),
    })
  }
</script>

{#if playbook && step}
  <div class="flow">
    <header>
      <p class="what">{t('creation.title', { playbook: textIn(playbook.name, bookLanguage()) })}</p>
      <ol class="steps" bind:this={stepRow} aria-label={t('creation.steps')}>
        {#each steps as s, n (s.id)}
          <li>
            <button type="button" class:current={n === at} aria-current={n === at ? 'step' : undefined} title={stepTitle(n)} onclick={() => go(n)}>{n + 1}</button>
          </li>
        {/each}
      </ol>
      <h2>{t('creation.stepOf', { n: at + 1, total: steps.length })}: {stepTitle(at)}</h2>
    </header>

    {#key step.id}
      <div class="step">
        {#if step.id === insertsStepId}<InsertsStep {session} {playbook} />{:else}<BlockList blocks={step.blocks} entryId={playbook.id} />{/if}
      </div>
    {/key}

    {#if gaps.length}
      <div class="gaps" role="status">
        <strong>{t('creation.open')}</strong>
        <ul>{#each gaps as gap, i (i)}<li>{gapText(gap)}</li>{/each}</ul>
      </div>
    {:else if nothingLeft}
      <p class="done">{t('creation.nothingLeft')}</p>
    {/if}

    <div class="buttons">
      <button type="button" disabled={at === 0} onclick={() => go(at - 1)}>‹ {t('creation.back')}</button>
      <button type="button" class="pick" onclick={pick}>🎲 {t('creation.pickForMe')}</button>
      {#if at < steps.length - 1}
        <button type="button" class="next" onclick={() => go(at + 1)}>{t('creation.next')} ›</button>
      {:else}
        <button type="button" class="next" onclick={() => go(undefined)}>{t('creation.finish')}</button>
      {/if}
    </div>
    <p class="leave">
      {t('creation.later')}
      <button type="button" class="quiet" onclick={() => go(undefined)}>{t('creation.leave')}</button>
    </p>
  </div>
{/if}

<style>
  .flow {
    max-width: 44rem;
    margin: 0 auto;
    padding-bottom: var(--space-6, 3rem);
  }
  .what {
    margin: 0;
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .steps {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    margin: var(--space-2) 0;
    padding: 0;
  }
  .steps button {
    width: 2rem;
    height: 2rem;
    border-radius: 50%;
    border: 1px solid var(--color-line);
    background: var(--color-card);
    font: inherit;
    font-size: var(--font-size-small);
    cursor: pointer;
  }
  /* Touch screens: round 44px step buttons in one row that scrolls sideways (step 7.1). */
  @media (pointer: coarse) {
    .steps {
      flex-wrap: nowrap;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .steps li {
      flex: none;
    }
    .steps button {
      width: var(--tap-size);
      height: var(--tap-size);
    }
  }
  .steps button.current {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: 700;
  }
  h2 {
    margin: var(--space-2) 0;
    font-size: var(--font-size-large);
  }
  .step {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
  }
  .gaps {
    margin: var(--space-3) 0 0;
    padding: var(--space-2) var(--space-3);
    border-left: 3px solid var(--color-accent);
    background: var(--color-card);
    font-size: var(--font-size-small);
  }
  .gaps ul {
    margin: var(--space-1) 0 0;
    padding-left: 1.2rem;
  }
  .done {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .buttons {
    display: flex;
    gap: var(--space-2);
    margin-top: var(--space-3);
    position: sticky;
    bottom: 0;
    padding: var(--space-2) 0;
    background: var(--color-paper);
  }
  .buttons button {
    font: inherit;
    /* One line each on a phone (decided 2026-12-07, the user): the middle button gives way. */
    white-space: nowrap;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-line);
    background: var(--color-card);
    cursor: pointer;
  }
  .buttons button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .buttons .pick {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    border-color: var(--color-accent);
    color: var(--color-accent);
  }
  .buttons .next {
    margin-left: auto;
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: 700;
  }
  .leave {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .quiet {
    border: none;
    background: none;
    color: var(--color-accent);
    text-decoration: underline;
    font: inherit;
    cursor: pointer;
    padding: 0;
  }
</style>
