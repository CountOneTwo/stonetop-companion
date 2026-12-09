<!--
  Settings (INTERFACE.md A1, ⚙): about & attribution, where the German comes from, and the content
  reports saved on this device (Report a problem, ACCURACY.md 4). The language
  itself is switched only with the button in the top bar (decided 2026-12-06: one place, always visible).
  Appearance: Auto / Light / Dark (decided 2026-12-06, the user), first, as the thing most often changed;
  then the font: Book / System / Readable (decided 2026-12-08, INTERFACE.md "Fonts").
-->
<script lang="ts">
  import { bookLanguage, languageState } from '../../texts/language.svelte'
  import { textIn } from '../../core/model'
  import { getEntry } from '../../content/library'
  import { t } from '../../texts/texts'
  import Dialog from '../blocks/Dialog.svelte'
  import { reports } from '../reports.svelte'
  import ReportActions from './ReportActions.svelte'
  import { theme, themeChoices } from '../theme.svelte'
  import { fontMode, fontChoices } from '../fontMode.svelte'

  let { open = $bindable(false) }: { open?: boolean } = $props()
</script>

<Dialog title={t('settings.title')} bind:open confirmLabel={t('common.done')} hideCancel onconfirm={() => {}}>
  <section class="appearance">
    <h3>{t('settings.appearance')}</h3>
    <div class="segments" role="radiogroup" aria-label={t('settings.appearance')}>
      {#each themeChoices as choice (choice)}
        <button type="button" role="radio" aria-checked={theme.choice === choice} class:on={theme.choice === choice} onclick={() => theme.set(choice)}>{t(`settings.theme.${choice}`)}</button>
      {/each}
    </div>
    {#if theme.choice === 'auto'}<p class="muted">{t('settings.theme.autoNote')}</p>{/if}
    <h3>{t('settings.font')}</h3>
    <div class="segments fonts" role="radiogroup" aria-label={t('settings.font')}>
      {#each fontChoices as choice (choice)}
        <button type="button" role="radio" aria-checked={fontMode.choice === choice} class:on={fontMode.choice === choice} onclick={() => fontMode.set(choice)}>{t(`settings.font.${choice}`)}</button>
      {/each}
    </div>
    <p class="muted">{t('settings.font.note')}</p>
  </section>
  {#if languageState.code === 'de'}<p class="note">{t('settings.germanNote')}</p>{/if}
  <section class="reports">
    <h3>{t('report.listTitle')} ({reports.list.length})</h3>
    {#if reports.list.length}
      <ul>
        {#each reports.list as report (report.id)}
          <li>
            <strong>{report.entryId && getEntry(report.entryId) ? textIn(getEntry(report.entryId)!.name, bookLanguage()) : (report.entryName ?? t('report.aboutDice'))}</strong>
            <span class="meta">{t(`report.category.${report.category}`)} · {report.at.slice(0, 10)} · {report.status === 'sent' ? t('report.sent') : t('report.open')}</span>
            <p class="text">{report.description}</p>
            <ReportActions {report} inList />
          </li>
        {/each}
      </ul>
    {:else}
      <p class="muted">{t('report.listEmpty')}</p>
    {/if}
  </section>
  <section class="about">
    <h3>{t('settings.about')}</h3>
    <p>
      {t('attribution.text')}
      <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.
      {t('settings.source')}
      <a href="https://github.com/Bryan-Legend/stonetop-generator" target="_blank" rel="noreferrer">stonetop-generator</a>.
    </p>
    <p><a href="https://github.com/CountOneTwo/stonetop-companion" target="_blank" rel="noreferrer">{t('settings.code')}</a></p>
    <p><a href="#/about" onclick={() => (open = false)}>{t('about.link')} ›</a></p>
    <p><a href="#/drive-test" onclick={() => (open = false)}>{t('driveTest.link')} ›</a></p>
    <p>{t('about.version', { version: __APP_VERSION__ })}</p>
  </section>
</Dialog>

<style>
  .segments {
    display: flex;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    overflow: hidden;
    margin: var(--space-1) 0;
  }
  .segments button {
    flex: 1;
    font: inherit;
    padding: var(--space-2);
    border: none;
    border-left: 1px solid var(--color-line);
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
  }
  .segments.fonts {
    flex-wrap: wrap;
  }
  .segments.fonts button {
    flex: 1;
  }
  .segments button:first-child {
    border-left: none;
  }
  .segments button.on {
    background: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: 700;
  }
  .note,
  .about p {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    margin: var(--space-1) 0;
  }
  .reports ul {
    list-style: none;
    margin: var(--space-1) 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    max-height: 40vh;
    overflow-y: auto;
  }
  .reports li {
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    padding: var(--space-2);
  }
  .meta,
  .muted {
    display: block;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .text {
    margin: var(--space-1) 0;
    font-size: var(--font-size-small);
    white-space: pre-wrap;
  }
  h3 {
    font-size: var(--font-size-normal);
    margin: var(--space-2) 0 0;
  }
  a {
    color: var(--color-accent);
  }
</style>
