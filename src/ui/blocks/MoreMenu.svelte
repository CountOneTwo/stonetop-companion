<!--
  A ⋯ button that opens a short list of actions (step 10.4/10.5, decided 2026-12-09, the user: "one
  action style"): board card actions, the campaign's Export on a phone, the start screen's character
  cards, library entries. Each action has an icon and a word; a dangerous one (delete) is red. Closes
  on a pick, a tap outside or Escape. The list opens under the button, right-aligned, or above it
  when there is no room below. With `text` the button is a brown one with that text ("+ New ▾" in the
  library) and the list opens left-aligned under it.
-->
<script lang="ts" module>
  export type MoreAction = { icon: string; label: string; onclick: () => void; danger?: boolean; disabled?: boolean }
</script>

<script lang="ts">
  import { t } from '../../texts/texts'
  let { actions, label = t('common.more'), compact = false, text }: { actions: MoreAction[]; label?: string; compact?: boolean; text?: string } = $props()
  let open = $state(false)
  let up = $state(false)
  let box: HTMLElement | undefined = $state()

  function toggle(event: MouseEvent) {
    event.stopPropagation()
    if (!open && box) up = box.getBoundingClientRect().bottom > window.innerHeight - 40 * actions.length - 24
    open = !open
  }
  function pick(action: MoreAction) {
    open = false
    action.onclick()
  }
  function outside(event: PointerEvent) {
    if (open && box && !box.contains(event.target as Node)) open = false
  }
  function onkeydown(event: KeyboardEvent) {
    if (open && event.key === 'Escape') {
      open = false
      box?.querySelector<HTMLButtonElement>('.more')?.focus()
    }
  }
</script>

<svelte:window onpointerdown={outside} {onkeydown} />
<span class="menu" bind:this={box}>
  {#if text}
    <button type="button" class="more primary" aria-haspopup="menu" aria-expanded={open} onclick={toggle}>{text} <span aria-hidden="true">{open ? '▴' : '▾'}</span></button>
  {:else}
    <button type="button" class="more" class:compact aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} onclick={toggle}>⋯</button>
  {/if}
  {#if open}
    <span class="list" class:up class:left={!!text} role="menu">
      {#each actions as action (action.label)}
        <button type="button" role="menuitem" class:danger={action.danger} disabled={action.disabled} onclick={(e) => { e.stopPropagation(); pick(action) }}>
          <span class="icon" aria-hidden="true">{action.icon}</span>{action.label}
        </button>
      {/each}
    </span>
  {/if}
</span>

<style>
  .menu {
    position: relative;
    display: inline-flex;
  }
  .more {
    font: inherit;
    font-size: 1.2rem;
    line-height: 1;
    min-width: 2rem;
    min-height: 2rem;
    padding: 0 var(--space-1);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  .more.compact {
    min-width: 1.6rem;
    min-height: 1.6rem;
    font-size: 1rem;
    border-color: transparent;
    background: transparent;
  }
  .more[aria-expanded='true'] {
    border-color: var(--color-accent);
  }
  .list {
    position: absolute;
    right: 0;
    top: calc(100% + 4px);
    z-index: 30;
    display: flex;
    flex-direction: column;
    min-width: 11rem;
    padding: var(--space-1);
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    box-shadow: 0 4px 16px rgb(0 0 0 / 0.25);
  }
  .more.primary {
    font-size: inherit;
    padding: var(--space-2) var(--space-4);
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: 600;
  }
  .list.left {
    right: auto;
    left: 0;
  }
  .list.up {
    top: auto;
    bottom: calc(100% + 4px);
  }
  .list button {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font: inherit;
    text-align: left;
    white-space: nowrap;
    padding: var(--space-2) var(--space-3);
    border: none;
    border-radius: var(--radius-small);
    background: none;
    color: var(--color-ink);
    cursor: pointer;
  }
  .list button:hover,
  .list button:focus-visible {
    background: var(--color-tile);
  }
  .list button:disabled {
    color: var(--color-muted);
    cursor: default;
  }
  .list .danger {
    color: var(--color-bad);
  }
  .icon {
    width: 1.25rem;
    text-align: center;
  }
</style>
