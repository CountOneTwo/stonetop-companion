<!--
  A ⋯ button that opens a short list of actions (step 10.4/10.5, decided 2026-12-09, the user: "one
  action style"): board card actions, the campaign's Export on a phone, the start screen's character
  cards, library entries. Each action has an icon and a word; a dangerous one (delete) is red. Closes
  on a pick, a tap outside or Escape. The list opens under the button, right-aligned, or above it
  when there is no room below.
-->
<script lang="ts" module>
  export type MoreAction = { icon: string; label: string; onclick: () => void; danger?: boolean; disabled?: boolean }
</script>

<script lang="ts">
  import { t } from '../../texts/texts'
  let { actions, label = t('common.more'), compact = false }: { actions: MoreAction[]; label?: string; compact?: boolean } = $props()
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
  <button type="button" class="more" class:compact aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} onclick={toggle}>⋯</button>
  {#if open}
    <span class="list" class:up role="menu">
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
