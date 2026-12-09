<!--
  The Google Drive test page (prototype, SYNC_CONCEPT.md 5.10 phase 3), #/drive-test and, from an
  invite link, #/drive-test/<file id>. Not linked from the app: a page to try sign-in, a test file in
  Drive with the real merge, sharing, the Picker and the hidden app folder, step by step. Each step
  writes a line to the log; "Copy log" puts it on the clipboard to send to Claude. Nothing of your
  campaigns, characters or notes is read or sent.
-->
<script lang="ts">
  import { t } from '../../texts/texts'
  import TopBar from './TopBar.svelte'
  import { onMount } from 'svelte'
  import { deviceLabel, driveTest, inAppBrowser } from '../driveTest.svelte'

  let { fileId }: { fileId?: string } = $props()
  $effect(() => {
    if (fileId) driveTest.join(fileId)
  })
  onMount(() => void driveTest.pickUpReturn())
  const embedded = inAppBrowser()

  let email = $state('')
  let copied = $state(false)
  const minutesLeft = $derived(driveTest.token ? Math.max(0, Math.round((driveTest.token.expiresAt - Date.now()) / 60000)) : 0)
  const visits = $derived(Object.entries(driveTest.copy?.record.devices ?? {}).sort((a, b) => b[1].at.localeCompare(a[1].at)))

  async function copyLog() {
    await navigator.clipboard.writeText([`Drive test · ${deviceLabel()} · ${new Date().toISOString()}`, ...[...driveTest.log].reverse()].join('\n'))
    copied = true
    setTimeout(() => (copied = false), 2000)
  }
  async function copyInvite() {
    await navigator.clipboard.writeText(driveTest.inviteLink())
    driveTest.write('invite link copied')
  }
</script>

<TopBar title={t('driveTest.title')} back />
<main class="page">
  <p class="intro">{t('driveTest.intro')}</p>
  {#if embedded}<p class="warning" role="alert">{t('driveTest.inAppBrowser')}</p>{/if}

  <section class="card">
    <h2>1 · {t('driveTest.signInTitle')}</h2>
    {#if driveTest.account}
      <p>{t('driveTest.signedIn', { email: driveTest.account.email ?? '?' })} · {t('driveTest.tokenLeft', { minutes: minutesLeft })}</p>
      <div class="buttons">
        <button type="button" class="secondary" disabled={driveTest.busy} onclick={() => driveTest.renewQuietly('tap')}>{t('driveTest.renewTap')}</button>
        <button type="button" class="secondary" disabled={driveTest.busy || !!driveTest.autoRenewAt} onclick={() => driveTest.renewLater()}>{driveTest.autoRenewAt ? t('driveTest.renewWaiting') : t('driveTest.renewTimer')}</button>
        <button type="button" class="quiet" disabled={driveTest.busy} onclick={() => driveTest.signOut()}>{t('driveTest.signOut')}</button>
      </div>
      <p class="hint">{t('driveTest.renewHint')}</p>
    {:else}
      <div class="buttons">
        <button type="button" class="primary" disabled={driveTest.busy} onclick={() => driveTest.signIn()}>{t('driveTest.signIn')}</button>
        <button type="button" class="secondary" disabled={driveTest.busy} onclick={() => driveTest.signInOnPage()}>{t('driveTest.signInPage')}</button>
      </div>
      <p class="hint">{t('driveTest.signInHint')} {t('driveTest.signInPageHint')}</p>
    {/if}
  </section>

  <section class="card">
    <h2>2 · {t('driveTest.fileTitle')}</h2>
    {#if driveTest.file}
      <p>{driveTest.file.joined ? t('driveTest.fileJoined') : t('driveTest.fileMine')}{#if driveTest.file.link} · <a href={driveTest.file.link} target="_blank" rel="noreferrer">{t('driveTest.openInDrive')}</a>{/if}</p>
      <div class="buttons">
        <button type="button" class="primary" disabled={driveTest.busy || !driveTest.account} onclick={() => driveTest.syncNow()}>{t('driveTest.sync')}</button>
        {#if driveTest.needsPick || driveTest.file.joined}
          <button type="button" class="secondary" disabled={driveTest.busy || !driveTest.account || !driveTest.canPick} onclick={() => driveTest.pick()}>{t('driveTest.pick')}</button>
        {/if}
        <button type="button" class="quiet" disabled={driveTest.busy} onclick={() => driveTest.forget()}>{t('driveTest.forget')}</button>
      </div>
      {#if driveTest.needsPick}<p class="hint">{t('driveTest.pickHint')}</p>{/if}
      {#if !driveTest.canPick && (driveTest.needsPick || driveTest.file.joined)}<p class="hint">{t('driveTest.noApiKey')}</p>{/if}
      {#if visits.length}
        <ul class="visits">
          {#each visits as [device, v] (device)}<li><strong>{v.label}</strong> · {t('driveTest.visits', { count: v.count })} · {new Date(v.at).toLocaleString()}</li>{/each}
        </ul>
      {/if}
      <p class="hint">{t('driveTest.syncHint')}</p>
    {:else}
      <button type="button" class="primary" disabled={driveTest.busy || !driveTest.account} onclick={() => driveTest.createFile()}>{t('driveTest.create')}</button>
      <p class="hint">{t('driveTest.createHint')}</p>
    {/if}
  </section>

  {#if driveTest.file && !driveTest.file.joined}
    <section class="card">
      <h2>3 · {t('driveTest.shareTitle')}</h2>
      <form class="share" onsubmit={(e) => { e.preventDefault(); if (email.includes('@')) void driveTest.share(email) }}>
        <input type="email" bind:value={email} placeholder={t('driveTest.emailPlaceholder')} aria-label={t('driveTest.emailPlaceholder')} />
        <button type="submit" class="secondary" disabled={driveTest.busy || !driveTest.account || !email.includes('@')}>{t('driveTest.share')}</button>
      </form>
      <p class="link-line"><code>{driveTest.inviteLink()}</code> <button type="button" class="quiet" onclick={copyInvite}>{t('driveTest.copyLink')}</button></p>
      <p class="hint">{t('driveTest.shareHint')}</p>
    </section>
  {/if}

  <section class="card">
    <h2>4 · {t('driveTest.appFolderTitle')}</h2>
    <button type="button" class="secondary" disabled={driveTest.busy || !driveTest.account} onclick={() => driveTest.appFolder()}>{t('driveTest.appFolder')}</button>
    <p class="hint">{t('driveTest.appFolderHint')}</p>
  </section>

  <section class="card">
    <h2>{t('driveTest.logTitle')}</h2>
    <button type="button" class="secondary" disabled={!driveTest.log.length} onclick={copyLog}>{copied ? t('driveTest.copied') : t('driveTest.copyLog')}</button>
    <ol class="log">{#each driveTest.log as line, i (i)}<li class:failed={line.includes('FAILED')}>{line}</li>{/each}</ol>
  </section>
</main>

<style>
  .page {
    max-width: 48rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--space-6);
  }
  .intro {
    margin: 0 0 var(--space-3);
  }
  .card {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-3) var(--space-4);
    margin-bottom: var(--space-3);
  }
  h2 {
    margin: 0 0 var(--space-2);
    font-size: var(--font-size-large);
    color: var(--color-ink);
  }
  p {
    margin: var(--space-2) 0;
  }
  .warning {
    border: 1px solid var(--color-warning);
    border-radius: var(--radius-small);
    padding: var(--space-2) var(--space-3);
    margin: 0 0 var(--space-3);
  }
  .hint {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .buttons,
  .share {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .share input {
    flex: 1;
    min-width: 12rem;
    font: inherit;
    padding: var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
  }
  button {
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    cursor: pointer;
    min-height: var(--tap-size);
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .primary {
    background: var(--color-accent);
    color: var(--color-on-accent);
    border: 1px solid var(--color-accent);
  }
  .secondary {
    background: var(--color-card);
    color: var(--color-accent);
    border: 1px solid var(--color-accent);
  }
  .quiet {
    background: none;
    border: 1px solid var(--color-line);
    color: var(--color-ink);
  }
  a {
    color: var(--color-accent);
  }
  .visits {
    padding-left: var(--space-4);
    margin: var(--space-2) 0;
  }
  .link-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }
  code {
    font-size: var(--font-size-small);
    word-break: break-all;
    color: var(--color-muted);
  }
  .log {
    list-style: none;
    padding: 0;
    margin: var(--space-2) 0 0;
    font-size: var(--font-size-small);
    font-family: ui-monospace, monospace;
    max-height: 20rem;
    overflow: auto;
  }
  .log li {
    padding: 2px 0;
    border-bottom: 1px solid var(--color-line);
  }
  .log li.failed {
    color: var(--color-bad);
  }
</style>
