<!--
  Settings (INTERFACE.md A1, ⚙): the app's language (one for the whole app, CONTENT.md 4),
  and about & attribution. Changes apply at once; ticks stay, because they're stored by id.
-->
<script lang="ts">
  import type { LanguageCode } from '../../core/model'
  import { languageState, setLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import Dialog from '../blocks/Dialog.svelte'

  let { open = $bindable(false) }: { open?: boolean } = $props()
  const languages: { code: LanguageCode; name: string }[] = [
    { code: 'en', name: 'English' },
    { code: 'de', name: 'Deutsch' },
  ]
</script>

<Dialog title={t('settings.title')} bind:open confirmLabel={t('common.done')} hideCancel onconfirm={() => {}}>
  <fieldset>
    <legend>{t('settings.language')}</legend>
    {#each languages as language (language.code)}
      <label class="radio">
        <input type="radio" name="language" checked={languageState.code === language.code} onchange={() => setLanguage(language.code)} />
        {language.name}
      </label>
    {/each}
    {#if languageState.code === 'de'}<p class="note">{t('settings.germanNote')}</p>{/if}
  </fieldset>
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
  fieldset {
    border: none;
    padding: 0;
    margin: 0;
  }
  legend {
    font-weight: 600;
    padding: 0;
  }
  .radio {
    flex-direction: row !important;
    align-items: center;
    gap: var(--space-2) !important;
    font-weight: normal !important;
    padding: var(--space-1) 0;
  }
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
