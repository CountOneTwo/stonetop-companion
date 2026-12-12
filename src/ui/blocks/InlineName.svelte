<!--
  A name you change by clicking it (2026-12-12, the user: "editing the name should be done by clicking on
  the actual name, similar to a field"). It reads as a heading; a faint ✎ shows it can be changed. Click
  (or Enter) turns it into a text field; Enter or leaving the field keeps the new name, Escape keeps the
  old one. An empty name is not kept.
-->
<script lang="ts">
  import { tick } from 'svelte'
  import { t } from '../../texts/texts'

  let { value, label, onsave }: { value: string; label: string; onsave: (name: string) => void } = $props()
  let editing = $state(false)
  let draft = $state('')
  let input: HTMLInputElement | undefined = $state()

  async function start() {
    draft = value
    editing = true
    await tick()
    input?.focus()
    input?.select()
  }
  function finish(keep: boolean) {
    if (!editing) return
    editing = false
    const name = draft.trim()
    if (keep && name && name !== value) onsave(name)
  }
</script>

{#if editing}
  <input
    bind:this={input}
    class="field"
    type="text"
    aria-label={label}
    bind:value={draft}
    onkeydown={(event) => {
      if (event.key === 'Enter') finish(true)
      else if (event.key === 'Escape') finish(false)
    }}
    onblur={() => finish(true)}
  />
{:else}
  <button type="button" class="name" title={t('common.clickToRename')} aria-label={`${label}: ${value}. ${t('common.clickToRename')}`} onclick={start}>
    <span class="text">{value}</span><span class="pen" aria-hidden="true">✎</span>
  </button>
{/if}

<style>
  .name,
  .field {
    font: inherit;
    color: inherit;
    width: 100%;
    min-width: 0;
    text-align: left;
    padding: 0 var(--space-1);
    margin-left: calc(-1 * var(--space-1) - 1px);
    border: 1px solid transparent;
    border-radius: var(--radius-small);
    line-height: 1.4;
  }
  .name {
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    background: none;
    cursor: text;
  }
  .text {
    overflow-wrap: anywhere;
  }
  .pen {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    opacity: 0.6;
  }
  .name:hover,
  .name:focus-visible {
    border-color: var(--color-line);
  }
  .name:hover .pen,
  .name:focus-visible .pen {
    opacity: 1;
    color: var(--color-accent);
  }
  .field {
    background: var(--color-card);
    border-color: var(--color-accent);
  }
</style>
