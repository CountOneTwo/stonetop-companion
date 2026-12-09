<!--
  A screen that failed to draw (code review 2026-12-09, finding 5): what went wrong, and a way on:
  try again, or back to the start screen. The error text can be copied for "Report a problem".
-->
<script lang="ts">
  import { t } from '../../texts/texts'
  import { go } from '../router.svelte'
  import TopBar from './TopBar.svelte'

  let { error, reset }: { error: unknown; reset: () => void } = $props()
  const text = $derived(error instanceof Error ? `${error.name}: ${error.message}` : String(error))
  const version = __APP_VERSION__
  let copied = $state(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${text}\n${location.hash}\n${version}`)
      copied = true
    } catch {
      copied = false
    }
  }
  function home() {
    go({ screen: 'start' })
    reset()
  }
</script>

<TopBar title={t('error.title')} />
<main class="page">
  <div class="card" role="alert">
    <h2>{t('error.title')}</h2>
    <p>{t('error.hint')}</p>
    <pre>{text}</pre>
    <div class="buttons">
      <button type="button" class="primary" onclick={home}>{t('error.home')}</button>
      <button type="button" onclick={reset}>{t('error.retry')}</button>
      <button type="button" onclick={copy}>{copied ? t('report.copied') : t('report.copy')}</button>
    </div>
  </div>
</main>

<style>
  .page {
    max-width: 40rem;
    margin: 0 auto;
    padding: var(--space-4);
  }
  .card {
    background: var(--color-card);
    border: 1px solid var(--color-warning);
    border-left-width: 4px;
    border-radius: var(--radius);
    padding: var(--space-3) var(--space-4);
  }
  pre {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
</style>
