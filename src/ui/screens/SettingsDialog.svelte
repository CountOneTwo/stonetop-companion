<!--
  Settings (INTERFACE.md A1, ⚙): about & attribution, and where the German comes from. The language
  itself is switched only with the button in the top bar (decided 2026-12-06: one place, always visible).
-->
<script lang="ts">
  import { languageState } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import Dialog from '../blocks/Dialog.svelte'

  let { open = $bindable(false) }: { open?: boolean } = $props()
</script>

<Dialog title={t('settings.title')} bind:open confirmLabel={t('common.done')} hideCancel onconfirm={() => {}}>
  {#if languageState.code === 'de'}<p class="note">{t('settings.germanNote')}</p>{/if}
  <section class="about">
    <h3>{t('settings.about')}</h3>
    <p>
      {t('attribution.text')}
      <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.
      {t('settings.source')}
      <a href="https://github.com/Bryan-Legend/stonetop-generator" target="_blank" rel="noreferrer">stonetop-generator</a>.
    </p>
    <p><a href="https://github.com/CountOneTwo/stonetop-companion" target="_blank" rel="noreferrer">{t('settings.code')}</a></p>
  </section>
</Dialog>

<style>
  .note,
  .about p {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    margin: var(--space-1) 0;
  }
  h3 {
    font-size: var(--font-size-normal);
    margin: var(--space-2) 0 0;
  }
  a {
    color: var(--color-accent);
  }
</style>
