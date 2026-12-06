<!--
  Report a problem (ACCURACY.md 4, step 3.4): the form (what's wrong, a description; the entry, the
  part tapped, the language and versions go with it, no character data), then, once saved, the offer
  to send it: "Open as GitHub issue" (pre-filled, checked and submitted by the user on GitHub; public)
  or "Copy as text". Saved reports are listed in settings.
-->
<script lang="ts">
  import { textIn } from '../../core/model'
  import { reportCategories, type ContentReport, type ReportCategory } from '../../core/reports'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import Dialog from '../blocks/Dialog.svelte'
  import { reports } from '../reports.svelte'
  import ReportActions from './ReportActions.svelte'

  let category: ReportCategory = $state('missing')
  let description = $state('')
  $effect(() => {
    if (reports.formOpen) {
      category = 'missing'
      description = ''
    }
  })
  const aboutName = $derived(reports.about.entry ? textIn(reports.about.entry.name, bookLanguage()) : t('report.aboutDice'))
</script>

<Dialog title={t('report.title')} bind:open={reports.formOpen} confirmLabel={t('report.save')} confirmDisabled={!description.trim()} onconfirm={() => reports.save(category, description)}>
  <p class="about">{t('report.about', { name: aboutName })}{#if reports.about.part}<span class="part"> · {reports.about.part}</span>{/if}</p>
  <fieldset>
    <legend>{t('report.whatsWrong')}</legend>
    {#each reportCategories as option (option)}
      <label class="option"><input type="radio" name="report-category" value={option} bind:group={category} /> {t(`report.category.${option}`)}</label>
    {/each}
  </fieldset>
  <label>
    {t('report.describe')}
    <textarea rows="4" bind:value={description} placeholder={t('report.describeHint')}></textarea>
  </label>
  <p class="small">{t('report.privacy')}</p>
</Dialog>

<Dialog title={t('report.savedTitle')} bind:open={reports.savedOpen} confirmLabel={t('common.done')} hideCancel onconfirm={() => {}}>
  <p class="small">{t('report.savedText')}</p>
  {#if reports.saved}<ReportActions report={reports.list.find((r) => r.id === reports.saved?.id) ?? (reports.saved as ContentReport)} />{/if}
</Dialog>

<style>
  .about {
    margin: 0;
    font-weight: 600;
  }
  .part {
    font-weight: normal;
    color: var(--color-muted);
  }
  fieldset {
    border: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  legend {
    font-weight: 600;
    margin-bottom: var(--space-1);
  }
  label.option {
    flex-direction: row !important;
    align-items: center;
    font-weight: normal !important;
    gap: var(--space-2) !important;
  }
  textarea {
    font: inherit;
    font-weight: normal;
    padding: var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    resize: vertical;
  }
  .small {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    margin: 0;
  }
</style>
