<!--
  Joining a campaign through the GM's invite link "#/join/<file id>/<character id>" (Phase 13.4,
  docs/PHASE13_PLAYERS_SYNC.md 3.5). Steps, each from a tap (Google's windows need one):
    1. Sign in with Google (the invited account).
    2. Google's window (the Picker) shows exactly the shared file → Select. Skipped when the app can
       already read it (picked before with this account, on any device).
    3. The campaign and its characters, "Which character is yours?" (pre-set from the link) → Join.
  Joining merges into the campaign of the same id if it's here (players who used files before), else
  makes a play campaign; links it, and the first round runs.
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { t } from '../../texts/texts'
  import TopBar from './TopBar.svelte'
  import { driveAuth, ReconnectNeeded } from '../../drive/driveAuth.svelte'
  import { SyncFileError } from '../../core/syncFile'
  import { DriveError } from '../../drive/driveApi'
  import { GoogleAuthError, pickFile, pickerReady, preloadGoogle } from '../../drive/google'
  import { driveSync } from '../driveSync.svelte'
  import { inAppBrowser } from '../driveTest.svelte'
  import { go } from '../router.svelte'
  import type { SyncImport } from '../syncFiles'

  let { fileId, characterId }: { fileId: string; characterId?: string } = $props()
  // The file to join: the link's, or the one picked in Google's window when that differs and reads as a players' file.
  let activeId = $state(untrack(() => fileId))

  const embedded = inAppBrowser()
  type Step = 'signin' | 'pick' | 'choose' | 'own' | 'joined'
  let step: Step = $state(driveAuth.connected ? 'pick' : 'signin')
  let busy = $state(false)
  let error = $state('')
  let wrongAccount = $state(false)
  let text = ''
  let read: SyncImport | undefined = $state()
  let mine: string = $state('none')
  const linked = $derived(read?.target && driveSync.linked.includes(read.target.id))

  onMount(() => {
    preloadGoogle()
    if (driveAuth.connected) void tryRead()
  })

  function authMessage(e: unknown): string {
    if (e instanceof GoogleAuthError && (e.reason === 'popup_closed' || e.reason === 'access_denied')) return t('drive.error.cancelled')
    if (e instanceof GoogleAuthError && e.reason === 'popup_failed_to_open') return t('drive.error.popup')
    return t('drive.error.other')
  }

  /** Reads the file if this account may; false when it can't (yet). */
  async function tryRead(id: string = activeId): Promise<boolean> {
    try {
      const got = await driveSync.readForJoin(id)
      activeId = id
      text = got.text
      read = got.read
      if (read.target?.role === 'run') {
        step = 'own'
        return true
      }
      const ids = read.characters.map((c) => c.id)
      mine = characterId && ids.includes(characterId) ? characterId : (read.suggestedMine ?? 'none')
      step = 'choose'
      return true
    } catch (e) {
      if (e instanceof DriveError && (e.status === 404 || e.status === 403)) return false
      // Google's access ran out (or never was): sign in again first.
      if (e instanceof ReconnectNeeded || (e instanceof DriveError && e.status === 401)) {
        step = 'signin'
        return true
      }
      error = e instanceof SyncFileError ? t('drive.join.error.damaged') : t('drive.join.error.read')
      return true
    }
  }

  async function signIn() {
    error = ''
    busy = true
    try {
      await driveAuth.connect()
      step = 'pick'
      await tryRead()
    } catch (e) {
      error = authMessage(e)
    } finally {
      busy = false
    }
  }

  async function pick() {
    error = ''
    wrongAccount = false
    busy = true
    try {
      if (await tryRead()) return
      if (!pickerReady()) {
        error = t('drive.join.error.noPicker')
        return
      }
      const picked = await pickFile(await driveAuth.accessToken(), fileId, t('drive.join.pickTitle'))
      if (!picked) return
      // Google may need a moment before the picked file opens for this app: try a few times.
      // A different file picked (another campaign.json in the shared tab): try that one too.
      for (let attempt = 0; attempt < 5; attempt++) {
        if (await tryRead(fileId)) return
        if (picked.id !== fileId && (await tryRead(picked.id))) return
        await new Promise((resolve) => setTimeout(resolve, 1500))
      }
      wrongAccount = true
    } catch (e) {
      error = e instanceof GoogleAuthError ? authMessage(e) : t('drive.join.error.read')
    } finally {
      busy = false
    }
  }

  async function join() {
    if (!read) return
    error = ''
    busy = true
    try {
      const campaign = await driveSync.join(activeId, text, mine === 'none' ? null : mine)
      step = 'joined'
      go({ screen: mine !== 'none' ? 'character' : 'start', ...(mine !== 'none' ? { characterId: mine } : {}) } as Parameters<typeof go>[0])
      void campaign
    } catch {
      error = t('drive.join.error.join')
    } finally {
      busy = false
    }
  }

  async function otherAccount() {
    await driveAuth.signOut()
    wrongAccount = false
    step = 'signin'
  }
</script>

<TopBar title={t('drive.join.title')} back />
<main class="page">
  {#if embedded}<p class="warning" role="alert">{t('driveTest.inAppBrowser')}</p>{/if}

  {#if step === 'signin'}
    <p>{t('drive.join.intro')}</p>
    <p class="hint">{t('drive.join.signinHint')}</p>
    <button type="button" class="primary" disabled={busy} onclick={signIn}>{t('drive.join.signin')}</button>
  {:else if step === 'pick'}
    {#if driveAuth.account}<p class="hint">{t('drive.account', { email: driveAuth.account })}</p>{/if}
    <p>{t('drive.join.pickIntro')}</p>
    <button type="button" class="primary" disabled={busy} onclick={pick}>{t('drive.join.pick')}</button>
    {#if wrongAccount}
      <p class="warning" role="alert">{t('drive.join.wrongAccount', { email: driveAuth.account ?? '?' })}</p>
      <button type="button" class="secondary" onclick={otherAccount}>{t('drive.join.otherAccount')}</button>
    {/if}
  {:else if step === 'own'}
    <p>{t('drive.join.own')}</p>
    <button type="button" class="secondary" onclick={() => go({ screen: 'start' })}>{t('drive.join.toStart')}</button>
  {:else if step === 'choose' && read}
    <h2>{read.file.campaign.name}</h2>
    {#if driveAuth.account}<p class="hint">{t('drive.account', { email: driveAuth.account })}</p>{/if}
    <p>{read.target ? t('syncFile.into', { name: read.target.name }) : t('syncFile.newCampaign', { name: read.file.campaign.name })}</p>
    {#if linked}<p class="hint">{t('drive.join.already')}</p>{/if}
    {#if read.characters.length}
      <fieldset class="roles">
        <legend>{t('syncFile.whichIsMine')}</legend>
        {#each read.characters as c (c.id)}
          <label class="radio"><input type="radio" bind:group={mine} value={c.id} /> {c.name}{#if c.here}<span class="hint">&nbsp;· {c.viewOnly ? t('syncFile.hereViewOnly') : t('syncFile.here')}</span>{/if}</label>
        {/each}
        <label class="radio"><input type="radio" bind:group={mine} value="none" /> {t('syncFile.noneMine')}</label>
      </fieldset>
      <p class="hint">{t('syncFile.mineHint')}</p>
    {/if}
    <p class="hint">{t('drive.join.how')}</p>
    <button type="button" class="primary" disabled={busy} onclick={join}>{t('drive.join.join')}</button>
  {/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
</main>

<style>
  .page {
    max-width: 40rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--space-6);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    align-items: flex-start;
  }
  h2 {
    margin: 0;
  }
  p {
    margin: 0;
  }
  .hint {
    color: var(--color-muted);
    font-size: 0.9rem;
  }
  .warning {
    border: 1px solid var(--color-warning);
    border-radius: var(--radius-small);
    padding: var(--space-2) var(--space-3);
  }
  .error {
    color: var(--color-bad);
  }
  .primary,
  .secondary {
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    cursor: pointer;
    border: 1px solid var(--color-accent);
  }
  .primary {
    background: var(--color-accent);
    color: var(--color-on-accent);
  }
  .secondary {
    background: var(--color-card);
    color: var(--color-accent);
  }
  .primary:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .roles {
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    padding: var(--space-2) var(--space-3);
    margin: 0;
    width: 100%;
    box-sizing: border-box;
  }
  .radio {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-1) 0;
  }
</style>
