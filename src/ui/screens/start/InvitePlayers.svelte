<!--
  "☁ Invite players" on the start screen's card of a campaign you run (Phase 13.3; moved here at the
  user's request 2026-12-10: inviting is setting up the campaign). A window lists the campaign's
  characters with whom each is shared; a tap opens the Invite window for that character (the same one
  as the player card's ⋯ → Invite player).
-->
<script lang="ts">
  import { t } from '../../../texts/texts'
  import Dialog from '../../blocks/Dialog.svelte'
  import InviteDialog from '../campaign/InviteDialog.svelte'
  import type { Campaign, Character } from '../../../core/model'
  import { driveSync } from '../../driveSync.svelte'
  import { seatText } from '../../seatText'

  let { campaign, characters, onchanged }: { campaign: Campaign; characters: Character[]; onchanged: () => void } = $props()

  let listOpen = $state(false)
  let inviteOpen = $state(false)
  let chosen: string | undefined = $state()
  const character = $derived(characters.find((c) => c.id === chosen))
  const invitedCount = $derived(characters.filter((c) => campaign.invites?.[c.id]).length)

  function choose(id: string) {
    chosen = id
    listOpen = false
    inviteOpen = true
  }
</script>

<button type="button" class="chip" onclick={() => (listOpen = true)}>☁ {invitedCount ? t('drive.invitePlayers.count', { count: invitedCount }) : t('drive.invitePlayers.button')}</button>

<Dialog title={t('drive.invitePlayers.title')} bind:open={listOpen} confirmLabel={t('common.done')} hideCancel onconfirm={() => {}}>
  {#if characters.length}
    <p class="note">{t('drive.invitePlayers.intro')}</p>
    <ul>
      {#each characters as c (c.id)}
        {@const invite = campaign.invites?.[c.id]}
        <li>
          <button type="button" class="row" onclick={() => choose(c.id)}>
            <strong>{c.name || t('character.unnamed')}</strong>
            <span>{invite ? t('drive.invite.invited', { email: invite.email }) : t('drive.invitePlayers.notYet')}</span>
            {#if invite}{@const seat = driveSync.seatOf(campaign.id, c.id)}<span class:joined={seat?.joinedAt}>{seatText(seat)}</span>{/if}
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p>{t('drive.invitePlayers.none')}</p>
  {/if}
</Dialog>

{#if character}<InviteDialog bind:open={inviteOpen} {campaign} {character} {onchanged} />{/if}

<style>
  .chip {
    font: inherit;
    font-size: var(--font-size-small);
    color: var(--color-accent);
    background: none;
    border: 1px solid var(--color-accent);
    border-radius: 999px;
    padding: 0 var(--space-2);
    cursor: pointer;
    white-space: nowrap;
    min-height: 1.75rem;
  }
  .note {
    color: var(--color-muted);
    font-size: 0.9rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .row {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    font: inherit;
    text-align: left;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: inherit;
    cursor: pointer;
  }
  .row span {
    color: var(--color-muted);
    font-size: 0.9rem;
  }
  .row span.joined {
    color: var(--color-good);
  }
</style>
