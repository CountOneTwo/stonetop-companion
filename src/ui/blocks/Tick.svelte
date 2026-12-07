<!--
  One box to tick: square (moves, options), diamond (◇ load and marks) or circle (uses; every arcanum track: marks, charges, holds).
  Large enough to tap on a phone. Used by every block with boxes.
-->
<script lang="ts">
  let {
    checked,
    shape = 'square',
    disabled = false,
    label,
    onclick,
  }: { checked: boolean; shape?: 'square' | 'diamond' | 'circle'; disabled?: boolean; label: string; onclick?: () => void } = $props()
</script>

<button
  type="button"
  class="tick {shape}"
  class:checked
  role="checkbox"
  aria-checked={checked}
  aria-label={label.replace(/<[^>]+>/g, '')}
  {disabled}
  onclick={onclick}
><span class="mark"></span></button>

<style>
  .tick {
    flex: none;
    width: 1.75rem;
    height: 1.75rem;
    padding: 0;
    border: none;
    background: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    vertical-align: middle;
  }
  /* Touch screens: a full 44px target around the same small box (step 7.1). */
  @media (pointer: coarse) {
    .tick {
      width: var(--tap-size);
      height: var(--tap-size);
    }
  }
  .tick:disabled {
    cursor: default;
  }
  .mark {
    width: 1.05rem;
    height: 1.05rem;
    border: 2px solid var(--color-accent);
    border-radius: 3px;
    background: var(--color-card);
  }
  .diamond .mark {
    width: 0.85rem;
    height: 0.85rem;
    transform: rotate(45deg);
    border-radius: 1px;
  }
  .circle .mark {
    border-radius: 50%;
  }
  .checked .mark {
    background: var(--color-accent);
    box-shadow: inset 0 0 0 2px var(--color-card);
  }
</style>
