<!--
  Looking at a playbook without a character (step 2.1): the playbook in book form, read-only.
-->
<script lang="ts">
  import { getEntry } from '../../content/library'
  import { t } from '../../texts/texts'
  import EntryBook from '../blocks/EntryBook.svelte'
  import { provideSheet } from '../blocks/sheetContext'
  import TopBar from './TopBar.svelte'

  let { playbookId }: { playbookId: string } = $props()
  const playbook = $derived(getEntry(playbookId))

  provideSheet({ values: {}, readonly: true, set: () => {}, entry: getEntry })
</script>

<TopBar title={t('playbook.lookAt')} back />
<main class="page">
  {#if playbook}
    <p class="hint">{t('playbook.readonlyHint')}</p>
    <EntryBook entry={playbook} spread />
  {:else}
    <p>{t('common.notFound')}</p>
  {/if}
</main>

<style>
  .page {
    max-width: 72rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--space-6);
  }
  .hint {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
</style>
