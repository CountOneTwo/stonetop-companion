<!--
  An arcanum the character holds (step 5.3, GEAR.md 4). Its boxes and tracks tick like any entry's.
  Its second side stays left out until revealed: the card says so, and Reveal (asks "Has the GM said
  so?") shows it; it can be hidden again (decided 2026-12-06, the user: until the GM tools exist, the
  player taps Reveal). "Kept on you" counts it toward load and, with a range tag, as a weapon;
  unticked, it is stored away somewhere safe.
-->
<script lang="ts">
  import { removeInventoryItem, updateInventoryItem } from '../../../core/characters'
  import { hasHiddenSide, shownName } from '../../../core/arcana'
  import { textIn, type Entry, type InventoryItem } from '../../../core/model'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import EntryCard from '../../blocks/EntryCard.svelte'
  import { provideHidden } from '../../blocks/hiddenContext'
  import type { CharacterSession } from '../../characterSession.svelte'

  let { session, item, entry }: { session: CharacterSession; item: InventoryItem; entry: Entry } = $props()
  provideHidden(() => (item.revealed ? 'shown' : 'hidden'))
  const secret = $derived(hasHiddenSide(entry))
  const portable = $derived(entry.blocks.some((b) => b.type === 'item'))
  const name = $derived(textIn(shownName(entry, !!item.revealed), bookLanguage()))

  const update = (change: Partial<Pick<InventoryItem, 'equipped' | 'revealed'>>) => session.apply(updateInventoryItem(session.character, item.id, change))
  function reveal() {
    if (confirm(t('arcana.revealConfirm', { name }))) update({ revealed: true })
  }
  function remove() {
    if (confirm(t('arcana.removeConfirm', { name }))) session.apply(removeInventoryItem(session.character, item.id))
  }
</script>

<div class="arcanum">
  <EntryCard {entry} />
  {#if secret && !item.revealed}
    <p class="secret">
      <span>🔒 {t('arcana.hiddenNote')}</span>
      <button type="button" onclick={reveal}>{t('arcana.reveal')}</button>
    </p>
  {/if}
  <div class="actions">
    {#if portable}
      <label class="kept"><input type="checkbox" checked={item.equipped} onchange={(event) => update({ equipped: event.currentTarget.checked })} /> {t('arcana.kept')}</label>
    {/if}
    {#if secret && item.revealed}
      <button type="button" class="quiet" onclick={() => update({ revealed: false })}>{t('arcana.hideAgain')}</button>
    {/if}
    <button type="button" class="quiet" onclick={remove}>{t('arcana.remove')}</button>
  </div>
</div>

<style>
  .arcanum {
    margin-bottom: var(--space-3);
  }
  .secret {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    margin: var(--space-1) 0 0;
    padding: var(--space-1) var(--space-2);
    border: 1px dashed var(--color-line);
    border-radius: var(--radius);
    color: var(--color-muted);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
    margin-top: var(--space-1);
    font-size: 0.9rem;
  }
  .kept {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: var(--space-1);
    margin-right: auto;
  }
  .quiet {
    border: none;
    background: none;
    color: var(--color-muted);
    text-decoration: underline;
    cursor: pointer;
    padding: 0;
  }
</style>
