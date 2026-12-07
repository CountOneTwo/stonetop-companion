<!--
  ⇩ Give to player (step 6.6, decided 2026-12-06, the user): one entry as a small file for a player.
  Hidden parts stay hidden (left out of the file) unless "Reveal before giving" is ticked. The player
  imports it on the start screen, into their library or onto a character.
-->
<script lang="ts">
  import { hasHiddenSide, shownName } from '../../core/arcana'
  import { textIn } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import BookText from '../blocks/BookText.svelte'
  import Dialog from '../blocks/Dialog.svelte'
  import { giving } from '../giving.svelte'
  import { giveEntry } from '../libraryFiles'

  let reveal = $state(false)
  $effect(() => {
    if (giving.open) reveal = false
  })
  const entry = $derived(giving.entry)
</script>

<Dialog title={t('give.title')} bind:open={giving.open} confirmLabel={t('give.download')} onconfirm={() => entry && giveEntry(entry, reveal)}>
  {#if entry}
    <p class="name"><BookText text={entry.name} /></p>
    {#if hasHiddenSide(entry)}
      <label class="reveal"><input type="checkbox" bind:checked={reveal} /> {t('give.reveal')}</label>
      <p class="hint">{reveal ? t('give.revealedHint') : t('give.hiddenHint', { name: textIn(shownName(entry, false), bookLanguage()) })}</p>
    {/if}
    <p class="hint">{t('give.hint')}</p>
  {/if}
</Dialog>

<style>
  .name {
    font-weight: 700;
    margin: 0 0 var(--space-2);
  }
  .reveal {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }
  .hint {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
</style>
