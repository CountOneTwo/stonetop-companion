<!--
  "Invite" for one character on the GM's Players overview (Phase 13.3, docs/PHASE13_PLAYERS_SYNC.md 3.4
  and 3.6; the user's answer 3 A): the GM types the player's Google address, the app shares the
  players' file with it (Google emails them) and shows the link to send the player by messenger. Once
  invited: the address, the link again, and "Stop sharing with them". Signs in and turns on Drive sync
  for the campaign first if needed (both need the tap).
-->
<script lang="ts">
  import { t } from '../../../texts/texts'
  import Dialog from '../../blocks/Dialog.svelte'
  import { driveSync, joinLink } from '../../driveSync.svelte'
  import { DriveError } from '../../../drive/driveApi'
  import { GoogleAuthError } from '../../../drive/google'
  import type { Campaign, Character } from '../../../core/model'
  import { seatText } from '../../seatText'

  let { open = $bindable(false), campaign, character, onchanged }: { open?: boolean; campaign: Campaign; character: Character; onchanged: () => void } = $props()

  let email = $state('')
  let busy = $state(false)
  let error = $state('')
  let copied = $state(false)
  const invite = $derived(campaign.invites?.[character.id])
  const link = $derived(invite && campaign.playersFile ? joinLink(campaign.playersFile, character.id) : '')
  const valid = $derived(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
  const name = $derived(character.name || t('character.unnamed'))

  $effect(() => {
    if (open) {
      error = ''
      copied = false
      email = ''
    }
  })

  function reason(e: unknown): string {
    if (e instanceof GoogleAuthError) return e.reason === 'popup_closed' || e.reason === 'access_denied' ? t('drive.error.cancelled') : t('drive.error.other')
    if (e instanceof DriveError && e.status === 400) return t('drive.invite.error.address')
    return t('drive.invite.error.other')
  }

  async function share() {
    if (!valid || busy) return
    busy = true
    error = ''
    try {
      await driveSync.invite(campaign.id, character.id, email)
      onchanged()
    } catch (e) {
      error = reason(e)
    } finally {
      busy = false
    }
  }

  async function stop() {
    busy = true
    error = ''
    try {
      await driveSync.stopSharing(campaign.id, character.id)
      onchanged()
    } catch (e) {
      error = reason(e)
    } finally {
      busy = false
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      copied = true
    } catch {
      copied = false
    }
  }
</script>

<Dialog title={t('drive.invite.title', { name })} bind:open confirmLabel={invite ? t('common.done') : t('drive.invite.share')} confirmDisabled={!invite && (!valid || busy)} hideCancel={!!invite} onconfirm={() => { if (invite) open = false; else void share() }}>
  {#if invite}
    <p>{t('drive.invite.invited', { email: invite.email })}</p>
    {@const seat = driveSync.seatOf(campaign.id, character.id)}
    <p class:joined={seat?.joinedAt}>{seatText(seat)}</p>
    <p class="note">{t('drive.invite.sendLink')}</p>
    <div class="link">
      <input type="text" readonly value={link} aria-label={t('drive.invite.link')} onfocus={(e) => e.currentTarget.select()} />
      <button type="button" class="secondary" onclick={copy}>{copied ? t('drive.invite.copied') : t('drive.invite.copy')}</button>
    </div>
    <p class="note">{t('drive.invite.howJoin')}</p>
    <button type="button" class="danger" disabled={busy} onclick={stop}>{t('drive.invite.stop')}</button>
    <p class="note">{t('drive.invite.stopNote')}</p>
  {:else}
    <p class="note">{t('drive.invite.intro')}</p>
    {#if !driveSync.linked.includes(campaign.id)}<p class="note">{t('drive.invite.turnsOnSync')}</p>{/if}
    <label>{t('drive.invite.address')}<input type="email" autocomplete="off" inputmode="email" placeholder="name@gmail.com" bind:value={email} onkeydown={(e) => { if (e.key === 'Enter') void share() }} /></label>
    {#if busy}<p class="note">{t('drive.invite.sharing')}</p>{/if}
  {/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
</Dialog>

<style>
  .note {
    color: var(--color-muted);
    font-size: 0.9rem;
  }
  .joined {
    color: var(--color-good);
  }
  .link {
    display: flex;
    gap: var(--space-2);
  }
  .link input {
    flex: 1;
    min-width: 0;
    font: inherit;
    font-size: 0.85rem;
  }
  .secondary,
  .danger {
    font: inherit;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-small);
    cursor: pointer;
    background: var(--color-card);
    border: 1px solid var(--color-accent);
    color: var(--color-accent);
  }
  .danger {
    border-color: var(--color-bad);
    color: var(--color-bad);
    align-self: flex-start;
  }
  .secondary:disabled,
  .danger:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .error {
    color: var(--color-bad);
  }
</style>
