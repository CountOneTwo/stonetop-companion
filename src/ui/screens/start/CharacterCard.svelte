<!--
  A character on the start screen (INTERFACE.md A1): name, playbook, level, HP. Tap to open;
  one ⋯ for export, copy and delete (asks first; step 10.5, decided 2026-12-09: was three stacked buttons).
-->
<script lang="ts">
  import { textIn, type Character } from '../../../core/model'
  import { keyNumbers } from '../../../core/sheet'
  import { holderOf, maxHp } from '../../../core/moveEffects'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import { go } from '../../router.svelte'
  import MoreMenu from '../../blocks/MoreMenu.svelte'

  let { character, onduplicate, ondelete, onexport }: { character: Character; onduplicate: () => void; ondelete: () => void; onexport?: () => void } = $props()
  const playbook = $derived(getEntry(character.playbookId))
  // Max HP with the moves that change it (Carved Out of Wood …, core/moveEffects.ts).
  const numbers = $derived(keyNumbers(playbook, character.values, (printed) => maxHp(printed, holderOf(character, getEntry)).value))
</script>

<div class="card">
  <button type="button" class="open" onclick={() => go({ screen: 'character', characterId: character.id })}>
    <span class="name">{character.name || t('character.unnamed')}{#if character.viewOnly} <span class="chip">{t('character.viewOnly')}</span>{/if}</span>
    <span class="playbook">{playbook ? textIn(playbook.name, bookLanguage()) : character.playbookId}</span>
    <span class="numbers">
      {t('character.level')} {numbers.level}
      {#if numbers.hp !== undefined} · HP {numbers.hp}{#if numbers.maximumHp}/{numbers.maximumHp}{/if}{/if}
    </span>
  </button>
  <div class="actions">
    <MoreMenu
      label={t('character.actions', { name: character.name || t('character.unnamed') })}
      actions={[
        ...(onexport ? [{ icon: '⇩', label: t('character.export'), onclick: onexport }] : []),
        { icon: '⧉', label: t('character.duplicate'), onclick: onduplicate },
        { icon: '🗑', label: t('character.delete'), onclick: ondelete, danger: true },
      ]}
    />
  </div>
</div>

<style>
  /* Another player's sheet from the GM's file (Phase 11.3), styled like the campaign's role chip. */
  .chip {
    font-size: var(--font-size-small);
    font-weight: normal;
    color: var(--color-muted);
    border: 1px solid var(--color-line);
    border-radius: 999px;
    padding: 0 var(--space-2);
  }
  .card {
    display: flex;
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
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
    align-items: center;
    padding: var(--space-2);
  }
</style>
