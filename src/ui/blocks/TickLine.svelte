<!--
  One Tick with its text beside it, the whole line tappable (in an import window: "Replace my
  versions", "Bring it back anyway"). The box is the app's own Tick, never the browser's.
-->
<script lang="ts">
  import Tick from './Tick.svelte'

  let { checked = $bindable(false), label, hint }: { checked?: boolean; label: string; hint?: string } = $props()
</script>

<div class="tick-line">
  <Tick {checked} {label} onclick={() => (checked = !checked)} />
  <button type="button" class="text" onclick={() => (checked = !checked)}>
    <span>{label}</span>
    {#if hint}<span class="hint">{hint}</span>{/if}
  </button>
</div>

<style>
  .tick-line {
    display: flex;
    align-items: flex-start;
    gap: var(--space-1);
  }
  .text {
    font: inherit;
    font-weight: normal;
    text-align: left;
    background: none;
    border: none;
    padding: var(--space-1) 0;
    color: inherit;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .hint {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
</style>
