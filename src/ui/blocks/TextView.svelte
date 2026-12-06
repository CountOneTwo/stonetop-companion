<!--
  Book text: a heading, a paragraph, a list point, a question, a numbered step or a "(Requires …)" line.
-->
<script lang="ts">
  import type { TextBlock } from '../../core/model'
  import BookText from './BookText.svelte'

  let { block }: { block: TextBlock } = $props()
</script>

{#if block.style === 'heading'}
  <h3><BookText text={block.text} /></h3>
{:else if block.style === 'step'}
  <p class="step"><span class="number">{block.number}</span><span><BookText text={block.text} /></span></p>
{:else}
  <p class={block.style}><BookText text={block.text} /></p>
{/if}

<style>
  h3 {
    color: var(--color-accent);
    font-size: var(--font-size-large);
    border-bottom: 1px solid var(--color-line);
    margin: var(--space-4) 0 var(--space-2);
  }
  p {
    margin: var(--space-1) 0;
  }
  .bullet,
  .question {
    padding-left: var(--space-4);
    position: relative;
  }
  .bullet::before,
  .question::before {
    position: absolute;
    left: var(--space-1);
    color: var(--color-accent);
  }
  .bullet::before {
    content: '•';
  }
  .question::before {
    content: '?';
    font-weight: 700;
  }
  .requirement {
    font-style: italic;
    color: var(--color-muted);
  }
  .step {
    display: flex;
    gap: var(--space-2);
  }
  .number {
    flex: none;
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 50%;
    background: var(--color-accent);
    color: var(--color-card);
    text-align: center;
    font-size: var(--font-size-small);
    line-height: 1.5rem;
  }
</style>
