<!--
  A small window over the screen for a short form (new campaign, new character, …).
  Closes with Cancel, Escape or a tap outside. An optional second answer (`secondaryLabel`) sits
  between Cancel and the main one, e.g. Cancel · Keep both · Merge.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { t } from '../../texts/texts'

  let {
    title,
    open = $bindable(false),
    confirmLabel,
    confirmDisabled = false,
    hideCancel = false,
    wide = false,
    secondaryLabel,
    onsecondary,
    onconfirm,
    children,
  }: {
    title: string
    open?: boolean
    confirmLabel: string
    confirmDisabled?: boolean
    hideCancel?: boolean
    wide?: boolean
    secondaryLabel?: string
    onsecondary?: () => void
    onconfirm: () => void
    children: Snippet
  } = $props()

  let dialog: HTMLDialogElement | undefined = $state()

  $effect(() => {
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  })
</script>

<dialog
  bind:this={dialog}
  class:wide
  onclose={() => (open = false)}
  onclick={(event) => event.target === dialog && (open = false)}
>
  <form
    method="dialog"
    onsubmit={(event) => {
      event.preventDefault()
      if (!confirmDisabled) {
        onconfirm()
        open = false
      }
    }}
  >
    <h2>{title}</h2>
    <div class="body">{@render children()}</div>
    <div class="actions">
      {#if !hideCancel}<button type="button" class="quiet" onclick={() => (open = false)}>{t('common.cancel')}</button>{/if}
      {#if secondaryLabel && onsecondary}<button type="button" class="secondary" disabled={confirmDisabled} onclick={() => { onsecondary(); open = false }}>{secondaryLabel}</button>{/if}
      <button type="submit" class="primary" disabled={confirmDisabled}>{confirmLabel}</button>
    </div>
  </form>
</dialog>

<style>
  dialog {
    border: none;
    border-radius: var(--radius);
    padding: 0;
    width: min(26rem, calc(100vw - 2rem));
  }
  /* A longer form (the item editor): more room on a big screen. */
  dialog.wide {
    width: min(36rem, calc(100vw - 2rem));
    background: var(--color-card);
    color: var(--color-ink);
  }
  /* Phones: the dialog sits at the bottom, where a thumb reaches (decided 2026-12-07, the user). */
  @media (max-width: 600px) {
    dialog,
    dialog.wide {
      width: 100vw;
      max-width: 100vw;
      max-height: 88vh;
      margin: auto 0 0;
      border-radius: var(--radius) var(--radius) 0 0;
    }
    form {
      padding-bottom: calc(var(--space-4) + env(safe-area-inset-bottom, 0px));
    }
  }
  dialog::backdrop {
    background: var(--color-backdrop);
  }
  form {
    padding: var(--space-4);
  }
  h2 {
    margin: 0 0 var(--space-3);
    font-size: var(--font-size-large);
  }
  .body {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .body :global(label) {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    font-weight: 600;
  }
  .body :global(input[type='text']),
  .body :global(select) {
    font: inherit;
    font-weight: normal;
    padding: var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
  }
  /* Native radios and ticks in a window in the app's brown, not the browser's grey or blue. */
  .body :global(input[type='radio']),
  .body :global(input[type='checkbox']) {
    accent-color: var(--color-accent);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-4);
  }
  button {
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    cursor: pointer;
  }
  .primary {
    background: var(--color-accent);
    color: var(--color-on-accent);
    border: 1px solid var(--color-accent);
  }
  .secondary {
    background: var(--color-card);
    color: var(--color-accent);
    border: 1px solid var(--color-accent);
  }
  .primary:disabled,
  .secondary:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .quiet {
    background: none;
    border: 1px solid var(--color-line);
    color: var(--color-ink);
  }
</style>
