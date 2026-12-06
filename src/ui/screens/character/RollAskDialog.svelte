<!--
  Asked before every roll (decided 2026-12-06, replacing the advantage switches): what is about to be
  rolled, and three buttons that each roll at once: Disadvantage, Normal, Advantage. Normal has the
  focus, so Enter rolls normally. A marked debility is said here: it already counts as disadvantage,
  and advantage cancels it (Book I, Advantage/Disadvantage). Escape, Cancel or a tap outside rolls nothing.
  It opens centred on the spot tapped (decided 2026-12-06, the user: less travel for the eye and
  the finger), moved inwards as far as needed to stay whole on the screen; opened by keyboard, on
  the button pressed.
-->
<script lang="ts">
  import type { Edge } from '../../../core/dice'
  import { textIn } from '../../../core/model'
  import { rollName } from '../../../core/moveRolls'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import { dice } from '../../dice.svelte'

  let dialog: HTMLDialogElement | undefined = $state()
  let normal: HTMLButtonElement | undefined = $state()
  /** Where the screen was last tapped or clicked, and when. */
  let lastTap = { x: 0, y: 0, at: 0 }
  const margin = 8
  const signed = (value: number) => (value >= 0 ? `+${value}` : `${value}`)

  $effect(() => {
    if (!dialog) return
    if (dice.asking && !dialog.open) {
      const anchor = anchorPoint()
      dialog.showModal()
      place(dialog, anchor)
      normal?.focus()
    }
    if (!dice.asking && dialog.open) dialog.close()
  })

  /** The spot to open on: the tap that just happened, else the focused button, else the middle. */
  function anchorPoint(): { x: number; y: number } {
    if (Date.now() - lastTap.at < 1500) return lastTap
    const focused = document.activeElement
    if (focused instanceof HTMLElement && focused !== document.body) {
      const r = focused.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
  }
  /** Centres the window on the spot, kept whole on the screen. */
  function place(element: HTMLDialogElement, { x, y }: { x: number; y: number }) {
    const { width, height } = element.getBoundingClientRect()
    const left = Math.min(Math.max(x - width / 2, margin), Math.max(margin, window.innerWidth - width - margin))
    const top = Math.min(Math.max(y - height / 2, margin), Math.max(margin, window.innerHeight - height - margin))
    element.style.left = `${left}px`
    element.style.top = `${top}px`
  }

  /** Rolls, and leaves the window's middle as the spot for the result card. */
  function rollWith(edge: Edge) {
    if (dialog) {
      const r = dialog.getBoundingClientRect()
      dice.anchor = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    }
    dice.roll(edge)
  }

  const request = $derived(dice.asking)
  const title = $derived.by(() => {
    if (!request) return ''
    if (request.kind === 'damage') return [t('damage.roll'), request.die, ...dice.extras()].join(' ') + (dice.weapon ? ` · ${textIn(dice.weapon.name, bookLanguage())}` : '')
    const move = request.move ? getEntry(request.move.entryId) : undefined
    const roll = request.stat ? `2d6 ${signed(request.modifier)} (${request.stat})` : '2d6'
    return move && request.move ? `${textIn(rollName(move, request.move.rollId), bookLanguage())} · ${roll}` : roll
  })
  const kind = $derived(request?.kind ?? 'stat')
  const options: { edge: Edge; key: string }[] = [
    { edge: -1, key: 'disadvantage' },
    { edge: 0, key: 'normal' },
    { edge: 1, key: 'advantage' },
  ]
</script>

<svelte:window onpointerdown={(event) => (lastTap = { x: event.clientX, y: event.clientY, at: Date.now() })} />

<dialog
  bind:this={dialog}
  class="ask"
  aria-label={t('rollAsk.title')}
  onclose={() => dice.cancel()}
  onclick={(event) => event.target === dialog && dice.cancel()}
>
  <p class="what">{t('rollAsk.title')}</p>
  <h2>{title}</h2>
  {#if request?.kind === 'stat' && request.debility}<p class="debility">{t('rollAsk.debility')}</p>{/if}
  <div class="choices">
    {#each options as option (option.edge)}
      {#if option.edge === 0}
        <button type="button" class="normal" bind:this={normal} onclick={() => rollWith(0)}>
          <strong>🎲 {t('dice.normal')}</strong>
          <span>{t(`rollAsk.${kind}.normal`)}</span>
        </button>
      {:else}
        <button type="button" class={option.key} onclick={() => rollWith(option.edge)}>
          <strong>{t(`dice.${option.key}`)}</strong>
          <span>{t(`rollAsk.${kind}.${option.key}`)}</span>
        </button>
      {/if}
    {/each}
  </div>
  <div class="bottom">
    <button type="button" class="cancel" onclick={() => dice.cancel()}>{t('common.cancel')}</button>
  </div>
</dialog>

<style>
  .ask {
    position: fixed;
    inset: auto;
    margin: 0;
    max-height: calc(100vh - 16px);
    overflow-y: auto;
    border: none;
    border-radius: var(--radius);
    padding: var(--space-4);
    width: min(30rem, calc(100vw - 1rem));
    background: var(--color-paper);
    color: var(--color-ink);
  }
  .ask::backdrop {
    background: var(--color-backdrop);
  }
  .what {
    margin: 0;
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  h2 {
    margin: var(--space-1) 0 var(--space-3);
    font-size: var(--font-size-large);
  }
  .debility {
    margin: 0 0 var(--space-3);
    padding: var(--space-1) var(--space-2);
    border-left: 3px solid var(--color-bad);
    background: var(--color-card);
    font-size: var(--font-size-small);
  }
  .choices {
    display: grid;
    grid-template-columns: 1fr 1.3fr 1fr;
    gap: var(--space-2);
  }
  .choices button {
    font: inherit;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-3) var(--space-2);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-line);
    background: var(--color-card);
    cursor: pointer;
  }
  .choices span {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .choices .normal {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  .choices .normal span {
    color: var(--color-on-accent);
  }
  .choices .advantage {
    border-color: var(--color-good);
  }
  .choices .disadvantage {
    border-color: var(--color-bad);
  }
  .bottom {
    display: flex;
    justify-content: flex-end;
    margin-top: var(--space-3);
  }
  .cancel {
    font: inherit;
    border: none;
    background: none;
    color: var(--color-accent);
    text-decoration: underline;
    cursor: pointer;
  }
  @media (max-width: 30rem) {
    .choices {
      grid-template-columns: 1fr;
    }
    .choices .normal {
      order: -1;
    }
  }
</style>
