<!--
  A character on the start screen (INTERFACE.md A1): name, playbook, level, HP. Tap to open;
  buttons to duplicate and delete (asks first).
-->
<script lang="ts">
  import { textIn, type Character } from '../../../core/model'
  import { keyNumbers } from '../../../core/sheet'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import { go } from '../../router.svelte'

  let { character, onduplicate, ondelete, onexport }: { character: Character; onduplicate: () => void; ondelete: () => void; onexport?: () => void } = $props()
  const playbook = $derived(getEntry(character.playbookId))
  const numbers = $derived(keyNumbers(playbook, character.values))
</script>

<div class="card">
  <button type="button" class="open" onclick={() => go({ screen: 'character', characterId: character.id })}>
    <span class="name">{character.name || t('character.unnamed')}</span>
    <span class="playbook">{playbook ? textIn(playbook.name, bookLanguage()) : character.playbookId}</span>
    <span class="numbers">
      {t('character.level')} {numbers.level}
      {#if numbers.hp !== undefined} · HP {numbers.hp}{#if numbers.maximumHp}/{numbers.maximumHp}{/if}{/if}
    </span>
  </button>
  <div class="actions">
    {#if onexport}<button type="button" onclick={onexport} title={t('character.export')} aria-label={t('character.export')}>⇩</button>{/if}
    <button type="button" onclick={onduplicate} title={t('character.duplicate')} aria-label={t('character.duplicate')}>⧉</button>
    <button type="button" onclick={ondelete} title={t('character.delete')} aria-label={t('character.delete')}>🗑</button>
  </div>
</div>

<style>
  .card {
    display: flex;
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    overflow: hidden;
  }
  .open {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    padding: var(--space-3);
    border: none;
    background: none;
    font: inherit;
    text-align: left;
    cursor: pointer;
    min-width: 0;
  }
  .name {
    font-weight: 700;
    font-size: var(--font-size-large);
  }
  .playbook {
    color: var(--color-accent);
  }
  .numbers {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .actions {
    display: flex;
    flex-direction: column;
    border-left: 1px solid var(--color-line);
  }
  .actions button {
    flex: 1;
    width: 2.75rem;
    border: none;
    background: none;
    cursor: pointer;
    color: var(--color-muted);
    font-size: 1rem;
  }
  .actions button + button {
    border-top: 1px solid var(--color-line);
  }
</style>
