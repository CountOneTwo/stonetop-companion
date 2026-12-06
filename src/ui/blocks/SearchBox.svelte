<!--
  A search field over a list (moves): filters as you type, × clears it.
-->
<script lang="ts">
  import { t } from '../../texts/texts'

  let { value = $bindable(''), label }: { value?: string; label: string } = $props()
</script>

<div class="search">
  <input type="search" placeholder={label} aria-label={label} bind:value />
  {#if value}<button type="button" aria-label={t('moves.searchClear')} onclick={() => (value = '')}>×</button>{/if}
</div>

<style>
  .search {
    position: relative;
    margin: var(--space-2) 0;
  }
  input {
    width: 100%;
    box-sizing: border-box;
    font: inherit;
    padding: var(--space-1) 2rem var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
  }
  input:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  input::-webkit-search-cancel-button {
    display: none;
  }
  button {
    position: absolute;
    right: 0.25rem;
    top: 50%;
    transform: translateY(-50%);
    border: none;
    background: none;
    font-size: 1.2rem;
    color: var(--color-muted);
    cursor: pointer;
  }
</style>
