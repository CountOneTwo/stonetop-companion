<!--
  A campaign you run (step 6.1, INTERFACE.md B2, decided 2026-12-06, the user: its own screen, opened
  from the start screen): the Players overview first, as cards side by side (stacked on a phone).
  Import your players' character files here; tap a name for the full sheet (‹ › there flips through
  the campaign's characters). Boards, reference and notes join this screen in later steps.
-->
<script lang="ts">
  import { onMount } from 'svelte'
  import type { Campaign } from '../../core/model'
  import { loadCampaign } from '../../storage/campaignStore'
  import { listCharacters } from '../../storage/characterStore'
  import { t } from '../../texts/texts'
  import { CharacterSession } from '../characterSession.svelte'
  import { importCharacters } from '../characterFiles'
  import { askToKeepData, database } from '../database'
  import PlayerCard from './campaign/PlayerCard.svelte'
  import TopBar from './TopBar.svelte'

  let { campaignId }: { campaignId: string } = $props()
  let campaign: Campaign | undefined = $state.raw()
  let sessions: CharacterSession[] = $state.raw([])
  let loaded = $state(false)
  let message = $state('')
  let fileInput: HTMLInputElement | undefined = $state()

  async function reload() {
    campaign = await loadCampaign(database, campaignId)
    sessions = campaign ? (await listCharacters(database, campaignId)).map((c) => new CharacterSession(c)) : []
    loaded = true
  }
  onMount(reload)

  async function picked(file: File | undefined) {
    if (!file) return
    const result = await importCharacters(file, campaignId)
    message = 'error' in result ? result.error : t('import.done', { count: result.imported })
    if (fileInput) fileInput.value = ''
    askToKeepData()
    await reload()
  }
</script>

<TopBar title={campaign?.name ?? t('campaign.overview')} back />
<main class="page">
  {#if loaded && !campaign}
    <p>{t('common.notFound')}</p>
  {:else if campaign}
    <header class="head">
      <h2>{t('campaign.players')}</h2>
      <button type="button" class="secondary" onclick={() => fileInput?.click()}>{t('campaign.importPlayer')}</button>
      <input bind:this={fileInput} type="file" accept=".json,application/json" hidden onchange={(event) => picked(event.currentTarget.files?.[0])} />
    </header>
    {#if message}<p class="message" role="status">{message}</p>{/if}
    {#if sessions.length}
      <div class="grid">
        {#each sessions as session (session.character.id)}<PlayerCard {session} />{/each}
      </div>
    {:else}
      <p class="empty">{t('campaign.noPlayers')}</p>
    {/if}
  {/if}
</main>

<style>
  .page {
    max-width: 80rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--space-6);
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  h2 {
    color: var(--color-accent);
    margin: 0;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
    gap: var(--space-3);
    margin-top: var(--space-3);
  }
  .empty {
    color: var(--color-muted);
  }
  .message {
    background: var(--color-card);
    border-left: 4px solid var(--color-good);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-small);
  }
  .secondary {
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    border: 1px solid var(--color-accent);
    cursor: pointer;
  }
</style>
