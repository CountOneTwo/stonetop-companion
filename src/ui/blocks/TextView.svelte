<!--
  Book text: a heading, a paragraph, a list point, a question, a numbered step or a "(Requires …)" line;
  or a hint the app adds (ⓘ, set apart: not the book's words).
-->
<script lang="ts">
  import type { TextBlock } from '../../core/model'
  import { t } from '../../texts/texts'
  import BookText from './BookText.svelte'

  let { block }: { block: TextBlock } = $props()
</script>

{#if block.style === 'heading'}
  <h3><BookText text={block.text} /></h3>
{:else if block.style === 'step'}
  <p class="step"><span class="number">{block.number}</span><span><BookText text={block.text} /></span></p>
{:else if block.style === 'hint'}
  <p class="hint" title={t('sheet.hintTitle')}><span class="i" aria-hidden="true">ⓘ</span><span><BookText text={block.text} /></span></p>
{:else}
  <p class={block.style}><BookText text={block.text} /></p>
{/if}

<style>
  /* Headings in ink with a brown rule; brown is for things to tap (step 10.6). */
  h3 {
    color: var(--color-ink);
    font-size: var(--font-size-large);
    border-bottom: 1px solid var(--color-accent);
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
  /* Not the book's words: set apart, quieter. */
  .hint {
    display: flex;
    gap: var(--space-1);
    font-size: var(--font-size-small);
    color: var(--color-muted);
    border-left: 2px solid var(--color-line);
    padding-left: var(--space-2);
  }
  .hint .i {
    color: var(--color-accent);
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
    color: var(--color-on-accent);
    text-align: center;
    font-size: var(--font-size-small);
    line-height: 1.5rem;
  }
</style>
