<!--
  One text of a custom entry in the editor. Written once, it shows in both languages (decided
  2026-12-06, the user); with "Translate" on, English and German are written on their own.
-->
<script lang="ts">
  import { writeText } from '../../../core/libraryEntries'
  import type { LocalizedText } from '../../../core/model'

  let { label, text, translating, multiline = false, onchange }: { label: string; text: LocalizedText | undefined; translating: boolean; multiline?: boolean; onchange: (text: LocalizedText) => void } = $props()
  const languages = $derived(translating ? (['en', 'de'] as const) : (['en'] as const))
</script>

<div class="field">
  <span class="lab">{label}</span>
  {#each languages as language (language)}
    <label class="language">
      {#if translating}<span class="code">{language.toUpperCase()}</span>{/if}
      {#if multiline}
        <textarea rows="3" value={language === 'de' ? (text?.de ?? '') : (text?.en ?? '')} oninput={(event) => onchange(writeText(text, event.currentTarget.value, language, translating))}></textarea>
      {:else}
        <input type="text" value={language === 'de' ? (text?.de ?? '') : (text?.en ?? '')} oninput={(event) => onchange(writeText(text, event.currentTarget.value, language, translating))} />
      {/if}
    </label>
  {/each}
</div>

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    flex: 1;
  }
  .lab {
    font-size: var(--font-size-small);
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--color-muted);
  }
  .language {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
  }
  .code {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    padding-top: var(--space-1);
    width: 1.6rem;
  }
  input,
  textarea {
    font: inherit;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }
  textarea {
    resize: vertical;
  }
</style>
