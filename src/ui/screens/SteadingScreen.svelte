<!--
  The steading of a campaign you play in (step 8.3): a screen of its own, opened from the start screen
  (a campaign you run has it as a tab on the GM screen; a character has it as a column).
-->
<script lang="ts">
  import { onMount } from 'svelte'
  import { loadCampaign } from '../../storage/campaignStore'
  import { t } from '../../texts/texts'
  import { database } from '../database'
  import TopBar from './TopBar.svelte'
  import SteadingView from './steading/SteadingView.svelte'

  let { campaignId }: { campaignId: string } = $props()
  let name = $state('')
  let missing = $state(false)
  onMount(async () => {
    const campaign = await loadCampaign(database, campaignId)
    if (campaign) name = campaign.name
    else missing = true
  })
</script>

<TopBar title={name ? `${t('steading.title')}: ${name}` : t('steading.title')} back />
<main class="page">
  {#if missing}<p>{t('common.notFound')}</p>{:else}<SteadingView {campaignId} />{/if}
</main>

<style>
  .page {
    max-width: 80rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--space-6);
  }
</style>
