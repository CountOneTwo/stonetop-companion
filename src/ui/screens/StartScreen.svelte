<!--
  Start screen (INTERFACE.md A1): your campaigns, each with its characters as cards; new campaign,
  new character, duplicate, delete (asks first). Below: the playbooks to look at.
-->
<script lang="ts">
  import { onMount } from 'svelte'
  import { createCampaign, updateCampaign } from '../../core/campaigns'
  import { duplicateCharacter, newCharacter } from '../../core/characters'
  import { textIn, type Campaign, type CampaignRole, type Character } from '../../core/model'
  import { playbooks } from '../../content/library'
  import { deleteCampaign, listCampaigns, saveCampaign } from '../../storage/campaignStore'
  import { deleteCharacter, listCharacters, saveCharacter } from '../../storage/characterStore'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import Dialog from '../blocks/Dialog.svelte'
  import { askToKeepData, database } from '../database'
  import { go } from '../router.svelte'
  import CharacterCard from './start/CharacterCard.svelte'
  import TopBar from './TopBar.svelte'

  let campaigns: { campaign: Campaign; characters: Character[] }[] = $state.raw([])
  let loaded = $state(false)

  /** Reads everything from the device again (after each change). */
  async function reload() {
    const list = await listCampaigns(database)
    campaigns = await Promise.all(list.map(async (campaign) => ({ campaign, characters: await listCharacters(database, campaign.id) })))
    loaded = true
  }
  onMount(reload)

  // The "new campaign" / "rename campaign" window.
  let campaignDialogOpen = $state(false)
  let editedCampaign: Campaign | undefined = $state.raw()
  let campaignName = $state('')
  let campaignRole: CampaignRole = $state('play')

  function openCampaignDialog(campaign?: Campaign) {
    editedCampaign = campaign
    campaignName = campaign?.name ?? ''
    campaignRole = campaign?.role ?? 'play'
    campaignDialogOpen = true
  }
  async function saveCampaignDialog() {
    const name = campaignName.trim()
    await saveCampaign(database, editedCampaign ? updateCampaign(editedCampaign, { name, role: campaignRole }) : createCampaign(name, campaignRole))
    askToKeepData()
    await reload()
  }
  async function removeCampaign(campaign: Campaign, count: number) {
    if (!confirm(t('campaign.deleteConfirm', { name: campaign.name, count }))) return
    await deleteCampaign(database, campaign.id)
    await reload()
  }

  // The "new character" window.
  let characterDialogOpen = $state(false)
  let characterCampaignId = $state('')
  let characterName = $state('')
  let characterPlaybookId = $state(playbooks[0]?.id ?? '')

  function openCharacterDialog(campaignId: string) {
    characterCampaignId = campaignId
    characterName = ''
    characterDialogOpen = true
  }
  async function createCharacterFromDialog() {
    const character = newCharacter(characterCampaignId, characterName.trim(), characterPlaybookId)
    await saveCharacter(database, character)
    askToKeepData()
    go({ screen: 'character', characterId: character.id })
  }
  async function duplicate(character: Character) {
    await saveCharacter(database, duplicateCharacter(character, t('character.copyName', { name: character.name })))
    await reload()
  }
  async function remove(character: Character) {
    if (!confirm(t('character.deleteConfirm', { name: character.name }))) return
    await deleteCharacter(database, character.id)
    await reload()
  }
</script>

<div class="screen">
  <TopBar title={t('app.title')} />

  <main class="content">
    {#if loaded && campaigns.length === 0}
      <div class="empty">
        <img class="logo" src="{import.meta.env.BASE_URL}icon.svg" alt="" />
        <p class="empty-title">{t('start.emptyTitle')}</p>
        <p class="empty-text">{t('start.emptyText')}</p>
      </div>
    {/if}

    {#each campaigns as { campaign, characters } (campaign.id)}
      <section class="campaign">
        <header>
          <h2>{campaign.name}</h2>
          <span class="role">{t(`campaign.role.${campaign.role}`)}</span>
          <button type="button" class="icon" title={t('campaign.edit')} aria-label={t('campaign.edit')} onclick={() => openCampaignDialog(campaign)}>✎</button>
          <button type="button" class="icon" title={t('campaign.delete')} aria-label={t('campaign.delete')} onclick={() => removeCampaign(campaign, characters.length)}>🗑</button>
        </header>
        <div class="cards">
          {#each characters as character (character.id)}
            <CharacterCard {character} onduplicate={() => duplicate(character)} ondelete={() => remove(character)} />
          {/each}
          <button type="button" class="add" onclick={() => openCharacterDialog(campaign.id)}>+ {t('character.new')}</button>
        </div>
      </section>
    {/each}

    <div class="main-actions">
      <button type="button" class="primary" onclick={() => openCampaignDialog()}>+ {t('campaign.new')}</button>
    </div>

    <section>
      <h2>{t('start.playbooks')}</h2>
      <div class="playbooks">
        {#each playbooks as playbook (playbook.id)}
          <button type="button" class="playbook" onclick={() => go({ screen: 'playbook', playbookId: playbook.id })}>
            {textIn(playbook.name, bookLanguage())}
          </button>
        {/each}
      </div>
    </section>
  </main>

  <footer class="attribution">
    {t('attribution.text')}
    <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>
  </footer>
</div>

<Dialog
  title={editedCampaign ? t('campaign.edit') : t('campaign.new')}
  bind:open={campaignDialogOpen}
  confirmLabel={editedCampaign ? t('common.save') : t('common.create')}
  confirmDisabled={!campaignName.trim()}
  onconfirm={saveCampaignDialog}
>
  <label>{t('campaign.name')}<input type="text" bind:value={campaignName} /></label>
  <fieldset class="roles">
    <legend>{t('campaign.role')}</legend>
    <label class="radio"><input type="radio" bind:group={campaignRole} value="play" /> {t('campaign.role.play.long')}</label>
    <label class="radio"><input type="radio" bind:group={campaignRole} value="run" /> {t('campaign.role.run.long')}</label>
  </fieldset>
</Dialog>

<Dialog title={t('character.new')} bind:open={characterDialogOpen} confirmLabel={t('common.create')} confirmDisabled={!characterName.trim()} onconfirm={createCharacterFromDialog}>
  <label>{t('character.name')}<input type="text" bind:value={characterName} /></label>
  <label>
    {t('character.playbook')}
    <select bind:value={characterPlaybookId}>
      {#each playbooks as playbook (playbook.id)}<option value={playbook.id}>{textIn(playbook.name, bookLanguage())}</option>{/each}
    </select>
  </label>
  <p class="hint">{t('character.newHint')}</p>
</Dialog>

<style>
  .screen {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .content {
    flex: 1;
    width: 100%;
    max-width: 48rem;
    margin: 0 auto;
    padding: var(--space-4);
  }
  .empty {
    text-align: center;
    padding: var(--space-6) 0;
  }
  .logo {
    width: 80px;
    height: 80px;
  }
  .empty-title {
    font-size: var(--font-size-large);
    font-weight: 600;
    margin: var(--space-3) 0 var(--space-1);
  }
  .empty-text,
  .hint {
    color: var(--color-muted);
    margin: 0;
  }
  .hint {
    font-size: var(--font-size-small);
  }
  .campaign header {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  h2 {
    font-size: var(--font-size-large);
    color: var(--color-accent);
    margin: var(--space-4) 0 var(--space-2);
  }
  .campaign h2 {
    flex: 1;
    min-width: 0;
  }
  .role {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    border: 1px solid var(--color-line);
    border-radius: 999px;
    padding: 0 var(--space-2);
  }
  .icon {
    border: none;
    background: none;
    cursor: pointer;
    color: var(--color-muted);
    width: 2.25rem;
    height: 2.25rem;
  }
  .cards,
  .playbooks {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
    gap: var(--space-2);
  }
  .playbooks {
    grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
  }
  .add,
  .playbook {
    font: inherit;
    text-align: left;
    padding: var(--space-3);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    background: var(--color-card);
    cursor: pointer;
  }
  .add {
    border-style: dashed;
    color: var(--color-accent);
    text-align: center;
  }
  .main-actions {
    margin: var(--space-4) 0;
  }
  .primary {
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    background: var(--color-accent);
    color: var(--color-card);
    border: 1px solid var(--color-accent);
    cursor: pointer;
  }
  .roles {
    border: none;
    padding: 0;
    margin: 0;
    font-weight: 600;
  }
  .roles .radio {
    flex-direction: row;
    align-items: center;
    font-weight: normal;
    gap: var(--space-2);
    padding: var(--space-1) 0;
  }
  .attribution {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    text-align: center;
    padding: var(--space-3) var(--space-4);
    padding-bottom: max(var(--space-3), env(safe-area-inset-bottom));
  }
  .attribution a {
    color: inherit;
  }
</style>
