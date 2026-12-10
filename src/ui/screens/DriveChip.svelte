<!--
  Drive sync of a campaign you run (Phase 12, docs/PHASE12_DRIVE_SYNC.md decision 8): a chip on the
  campaign's card and in its top bar. Linked: "☁ Synced 14:32", "☁ Syncing …", "☁ Waiting",
  "☁ Tap to reconnect" (the user's decision: a clear tap, no hidden renewal), "☁ Problem",
  "☁ Update the app". Not linked: a quiet "☁ Drive" that offers to start. A tap opens the window with
  the account, the last sync, Sync now, Open in Drive and Stop syncing on this device. "Tap to
  reconnect" reconnects straight away (Google's window needs the tap itself).
-->
<script lang="ts">
  import { t } from '../../texts/texts'
  import Dialog from '../blocks/Dialog.svelte'
  import { driveAuth } from '../../drive/driveAuth.svelte'
  import { driveSync } from '../driveSync.svelte'
  import { GoogleAuthError, preloadGoogle } from '../../drive/google'

  let { campaignId, compact = false }: { campaignId: string; compact?: boolean } = $props()

  let open = $state(false)
  let error = $state('')
  const status = $derived(driveSync.statusOf(campaignId))
  const link = $derived(status ? driveSync.linkOf(campaignId) : undefined)

  /** "14:32" today, else "9 Dec, 14:32". */
  function when(iso: string | undefined): string {
    if (!iso) return ''
    const d = new Date(iso)
    const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })}, ${time}`
  }

  const label = $derived.by(() => {
    if (!status) return t('drive.chip.off')
    if (status.state === 'unshared') return t('drive.chip.unshared')
    if (status.state === 'synced') return status.at ? t('drive.chip.synced', { time: when(status.at) }) : t('drive.chip.syncedNever')
    return t(`drive.chip.${status.state}`)
  })

  function reasonText(reason: string): string {
    const known = ['offline', 'file-gone', 'damaged', 'other-campaign', 'campaign-deleted-here', 'drive-403', 'drive-429']
    return known.includes(reason) ? t(`drive.reason.${reason}`) : reason.startsWith('drive-5') ? t('drive.reason.drive-5xx') : t('drive.reason.other', { reason })
  }

  function authMessage(e: unknown): string {
    if (e instanceof GoogleAuthError && (e.reason === 'popup_closed' || e.reason === 'access_denied')) return t('drive.error.cancelled')
    if (e instanceof GoogleAuthError && e.reason === 'popup_failed_to_open') return t('drive.error.popup')
    return t('drive.error.other')
  }

  async function reconnect() {
    error = ''
    try {
      await driveAuth.connect()
      driveSync.syncAll()
    } catch (e) {
      error = authMessage(e)
    }
  }

  function tapped() {
    error = ''
    preloadGoogle()
    if (status?.state === 'reconnect') void reconnect()
    else open = true
  }

  async function start() {
    error = ''
    try {
      await driveSync.connect(campaignId)
    } catch (e) {
      error = authMessage(e)
    }
  }
</script>

<!-- In a top bar (compact): just the coloured ☁, the words in its label (the bottom bar asks to reconnect). -->
<button type="button" class="chip {status?.state ?? 'off'}" class:compact onclick={tapped} title={compact ? label : t('drive.chip.title')} aria-label={compact ? label : undefined}>{compact ? '☁' : label}</button>
{#if error}<span class="error" role="alert">{error}</span>{/if}

{#if status}
  <Dialog title={t('drive.dialog.title')} bind:open confirmLabel={t('drive.syncNow')} onconfirm={() => void driveSync.sync(campaignId)} secondaryLabel={t('drive.stop')} onsecondary={() => driveSync.unlink(campaignId)}>
    {#if driveAuth.account}<p>{t('drive.account', { email: driveAuth.account })}</p>{/if}
    <p>{status.state === 'synced' && status.at ? t('drive.lastSync', { time: when(status.at) }) : label}</p>
    {#if status.state === 'waiting' || status.state === 'problem'}<p class="note">{reasonText(status.reason)}</p>{/if}
    {#if status.state === 'update'}<p class="note">{t('drive.reason.update')}</p>{/if}
    {#if status.state === 'unshared'}<p class="note">{t('drive.reason.unshared')}</p>{/if}
    {#if link?.link}<p><a href={link.link} target="_blank" rel="noreferrer">{t('drive.openInDrive')} ↗</a></p>{/if}
    <p class="note">{t('drive.dialog.how')}</p>
    <p class="note">{t('drive.stopHint')}</p>
    <p><button type="button" class="link" onclick={() => { open = false; void driveAuth.signOut() }}>{t('drive.signOut')}</button></p>
  </Dialog>
{:else}
  <Dialog title={t('drive.start.title')} bind:open confirmLabel={t('drive.start.confirm')} onconfirm={() => void start()}>
    <p>{t('drive.start.what')}</p>
    <p class="note">{t('drive.start.privacy')}</p>
    <p class="note">{t('drive.start.other')}</p>
  </Dialog>
{/if}

<style>
  .chip {
    font: inherit;
    font-size: var(--font-size-small);
    color: var(--color-muted);
    background: none;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    padding: 0 var(--space-2);
    cursor: pointer;
    white-space: nowrap;
    min-height: 1.75rem;
  }
  .chip.synced,
  .chip.syncing {
    color: var(--color-good);
    border-color: var(--color-good);
  }
  .chip.unshared,
  .chip.reconnect,
  .chip.waiting,
  .chip.update {
    color: var(--color-warning);
    border-color: var(--color-warning);
    font-weight: 600;
  }
  .chip.problem {
    color: var(--color-bad);
    border-color: var(--color-bad);
    font-weight: 600;
  }
  .chip.compact {
    min-width: 2.25rem;
    font-size: var(--font-size-large);
    line-height: 1;
  }
  @media (pointer: coarse) {
    .chip {
      min-height: var(--tap-size);
    }
  }
  .error {
    font-size: var(--font-size-small);
    color: var(--color-bad);
  }
  p {
    margin: 0;
  }
  .note {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  a {
    color: var(--color-accent);
  }
  .link {
    font: inherit;
    font-size: var(--font-size-small);
    background: none;
    border: none;
    padding: 0;
    color: var(--color-accent);
    text-decoration: underline;
    cursor: pointer;
  }
</style>
