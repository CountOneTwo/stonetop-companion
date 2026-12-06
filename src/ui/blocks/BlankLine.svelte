<!--
  A blank line (___) printed in a box or option, to write on. Saved when you leave the field.
-->
<script lang="ts">
  import { useSheet } from './sheetContext'

  let { reference, label }: { reference: string; label: string } = $props()
  const sheet = useSheet()
  const value = $derived(sheet.values[reference])
</script>

<input
  class="blank"
  type="text"
  aria-label={label}
  value={typeof value === 'string' ? value : ''}
  disabled={sheet.readonly}
  onchange={(event) => sheet.set(reference, event.currentTarget.value || undefined)}
/>

<style>
  .blank {
    font: inherit;
    border: none;
    border-bottom: 1px solid var(--color-muted);
    background: transparent;
    min-width: 6rem;
    flex: 1;
    padding: 0 var(--space-1);
  }
  .blank:focus {
    outline: none;
    border-bottom-color: var(--color-accent);
  }
</style>
