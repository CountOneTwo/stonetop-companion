<!--
  "☁ Open from Drive" on the start screen (Phase 12, docs/PHASE12_DRIVE_SYNC.md decision 3): the
  campaign files this app made in your Google Drive, to open one on this device (your second device).
  The button itself signs in if needed (Google's window needs the tap). Opening imports the campaign
  (merging if it's already here), links it, and syncs once.
-->
<script lang="ts">
  import { t } from '../../texts/texts'
  import Dialog from '../blocks/Dialog.svelte'
  import { driveSync } from '../driveSync.svelte'
  import { GoogleAuthError, preloadGoogle } from '../../drive/google'
  import type { DriveFile } from '../../drive/driveApi'

  let { onopened }: { onopened: (message: string) => void } = $props()

  let open = $state(false)
  let busy = $state(false)
  let files: DriveFile[] = $state([])
  let error = $state('')

  async function show() {
    error = ''
    busy = true
    try {
      files = await driveSync.listFiles()
      open = true
    } catch (e) {
      error = e instanceof GoogleAuthError && (e.reason === 'popup_closed' || e.reason === 'access_denied') ? t('drive.error.cancelled') : t('drive.error.list')
    } finally {
      busy = false
    }
  }

  async function pick(file: DriveFile) {
    busy = true
    try {
      const campaign = await driveSync.open(file)
      open = false
      onopened(t('drive.opened', { name: campaign?.name ?? file.appProperties?.campaignName ?? '?' }))
    } catch {
      error = t('drive.error.open')
      open = false
    } finally {
      busy = false
    }
  }

  const when = (iso?: string) => (iso ? new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '')
</script>

<button type="button" class="secondary" disabled={busy} onpointerenter={preloadGoogle} onfocus={preloadGoogle} onclick={show}>☁ {t('drive.openFromDrive')}</button>
{#if error}<p class="error" role="alert">{error}</p>{/if}

<Dialog title={t('drive.openFromDrive')} bind:open confirmLabel={t('common.done')} hideCancel onconfirm={() => {}}>
  {#if files.length}
    <p class="note">{t('drive.list.intro')}</p>
    <ul>
      {#each files as file (file.id)}
        {@const here = !!file.appProperties?.campaignId && driveSync.linked.includes(file.appProperties.campaignId)}
        <li>
          <button type="button" class="file" disabled={busy || here} onclick={() => pick(file)}>
            <strong>{file.appProperties?.campaignName ?? file.name}</strong>
            <span>{here ? t('drive.list.linked') : t('drive.list.changed', { time: when(file.modifiedTime) })}</span>
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p>{t('drive.list.none')}</p>
  {/if}
</Dialog>

<style>
  .secondary {
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    cursor: pointer;
    background: var(--color-card);
    color: var(--color-accent);
    border: 1px solid var(--color-accent);
    min-height: var(--tap-size);
  }
  .error {
    color: var(--color-bad);
    font-size: var(--font-size-small);
    margin: 0;
    flex-basis: 100%;
  }
  .note {
    color: var(--color-muted);
    font-size: var(--font-size-small);
    margin: 0;
  }
  ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .file {
    width: 100%;
    text-align: left;
    font: inherit;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
    min-height: var(--tap-size);
  }
  .file:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .file span {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
</style>
