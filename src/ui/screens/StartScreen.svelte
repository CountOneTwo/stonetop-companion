<!--
  Start screen (INTERFACE.md A1): your campaigns, each with its characters as cards; new campaign,
  new character, duplicate, delete (asks first); export / import character files and a backup
  reminder (step 2.3). Below: the playbooks to look at.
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
  import InlineName from '../blocks/InlineName.svelte'
  import { askToKeepData, database } from '../database'
  import { go } from '../router.svelte'
  import { applyCharacterImport, characterImportAsks, exportCharacters, hasNotes, readCharacterImport, type CharacterImport } from '../characterFiles'
  import TickLine from '../blocks/TickLine.svelte'
  import CharacterImportDialog from './CharacterImportDialog.svelte'
  import BackupReminder from './start/BackupReminder.svelte'
  import CharacterCard from './start/CharacterCard.svelte'
  import TopBar from './TopBar.svelte'
  import { customLibrary } from '../customLibrary.svelte'
  import { fileKind, goesOnCharacter } from '../../core/exports'
  import type { Entry } from '../../core/model'
  import { applyCampaignImport, campaignImportAsks, readCampaignImport, type CampaignImport } from '../campaignFiles'
  import DeletedTicks from './DeletedTicks.svelte'
  import { changedEntries, entryNames, giveToCharacter, readLibraryText, takeInEntries } from '../libraryFiles'
  import BookText from '../blocks/BookText.svelte'
  import { changeTimes } from '../../core/backup'
  import { announceChange, onOtherTabChange } from '../otherTabs'
  import { forgetPrefsOf, savePref } from '../devicePrefs'
  import { namesOnlyAtStart } from './character/moveCategories'
  import { applyBackupRestore, exportBackup, readBackupRestore, type BackupRestore } from '../backupFiles'
  import { applySyncImport, asksWhichIsMine, readSyncImport, type SyncImport } from '../syncFiles'
  import { restoreKeys, summaryText } from '../merging.svelte'
  import SendDialog from './SendDialog.svelte'
  import DriveChip from './DriveChip.svelte'
  import InvitePlayers from './start/InvitePlayers.svelte'
  import OpenFromDrive from './OpenFromDrive.svelte'
  import { driveSync } from '../driveSync.svelte'

  let campaigns: { campaign: Campaign; characters: Character[] }[] = $state.raw([])
  let loaded = $state(false)
  /** When something on the device was first made and last changed, for the backup reminder. */
  let times: { firstChangeAt?: string; lastChangeAt?: string } = $state.raw({})

  /** Reads everything from the device again (after each change). */
  async function reload() {
    const list = await listCampaigns(database)
    campaigns = await Promise.all(list.map(async (campaign) => ({ campaign, characters: await listCharacters(database, campaign.id) })))
    const notes = await database.notes.toArray()
    times = changeTimes([...list, ...campaigns.flatMap((c) => c.characters), ...notes])
    loaded = true
  }
  onMount(reload)
  /** After a change here: other open copies of the app are told (review 2026-12-09, finding 4). */
  async function changed() {
    announceChange('everything')
    await reload()
  }
  // …and a change made in one of them shows here.
  onMount(() => onOtherTabChange(() => void reload()))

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
    await changed()
  }
  /** The name changed in place or the role switched on the campaign's header. */
  async function changeCampaign(campaign: Campaign, change: { name?: string; role?: CampaignRole }) {
    await saveCampaign(database, updateCampaign(campaign, { name: change.name ?? campaign.name, role: change.role ?? campaign.role }))
    await changed()
  }
  async function removeCampaign(campaign: Campaign, count: number) {
    if (!confirm(t('campaign.deleteConfirm', { name: campaign.name, count }))) return
    const characterIds = (campaigns.find((c) => c.campaign.id === campaign.id)?.characters ?? []).map((c) => c.id)
    await deleteCampaign(database, campaign.id)
    // A synced campaign deleted here only stops syncing here; its file in Drive stays (Phase 12, decision 9).
    driveSync.unlink(campaign.id)
    for (const id of [campaign.id, ...characterIds]) forgetPrefsOf(id)
    await changed()
  }

  // The "new character" window.
  let characterDialogOpen = $state(false)
  let characterCampaignId = $state('')
  let characterName = $state('')
  let characterPlaybookId = $state(playbooks[0]?.id ?? '')
  /** Step-by-step creation (step 4.2); on by default. */
  let characterGuided = $state(true)

  function openCharacterDialog(campaignId: string) {
    characterCampaignId = campaignId
    characterName = ''
    characterDialogOpen = true
  }
  async function createCharacterFromDialog() {
    const character = newCharacter(characterCampaignId, characterName.trim(), characterPlaybookId, characterGuided)
    await saveCharacter(database, character)
    // The Moves tab starts with the moves a player rereads least folded to their names (step 10.1).
    savePref(`moves-names-only/${character.id}`, namesOnlyAtStart)
    askToKeepData()
    go({ screen: 'character', characterId: character.id })
  }
  async function duplicate(character: Character) {
    await saveCharacter(database, duplicateCharacter(character, t('character.copyName', { name: character.name })))
    await changed()
  }
  async function remove(character: Character) {
    if (!confirm(t('character.deleteConfirm', { name: character.name }))) return
    await deleteCharacter(database, character.id)
    forgetPrefsOf(character.id)
    await changed()
  }

  // Export and import (step 2.3).
  const allCharacters = $derived(campaigns.flatMap((c) => c.characters))
  async function backUpAll() {
    await exportBackup()
    await changed()
  }
  // Exporting one character: with session notes of their own, a tick offers to include them (off).
  let exporting: Character | undefined = $state.raw()
  let exportOpen = $state(false)
  let exportNotes = $state(false)
  async function exportOne(character: Character) {
    if (!(await hasNotes(character.id))) return exportCharacters([character])
    exporting = character
    exportNotes = false
    exportOpen = true
  }
  let fileInput: HTMLInputElement | undefined = $state()
  let importDialogOpen = $state(false)
  let importCampaignId = $state('')
  let importMessage = $state('')
  /** A read character file, while its window is open. */
  let characterImport: CharacterImport | undefined = $state.raw()
  /** Every import window's tick: custom entries that differ from yours replace them (off). */
  let replaceEntries = $state(false)
  /** Records deleted on this device that the window's ticks bring back anyway (none by default). */
  let restoreDeleted: string[] = $state([])

  /**
   * After picking a file: a campaign file (step 6.6) comes in as a campaign; a library file or an entry
   * the GM gave goes into your library or onto a character; a character file goes into a campaign (with
   * one campaign it goes there, with several you choose, with none one is made).
   */
  async function filePicked(file: File | undefined) {
    if (!file) return
    const text = await file.text()
    const kind = fileKind(text)
    if (kind === 'backup') {
      const read = await readBackupRestore(text)
      if (fileInput) fileInput.value = ''
      if ('error' in read) {
        importMessage = read.error
        return
      }
      backupRestore = read
      restoreMode = 'keep'
      restoreDeleted = []
      restoreOpen = true
      return
    }
    if (kind === 'campaign') {
      const read = await readCampaignImport(text)
      if (fileInput) fileInput.value = ''
      if ('error' in read) {
        importMessage = read.error
        return
      }
      if (!campaignImportAsks(read)) return finishCampaignImport(read)
      campaignImport = read
      keepHere = []
      restoreDeleted = []
      replaceEntries = false
      campaignImportOpen = true
      return
    }
    if (kind === 'sync') {
      // Sent by the GM or a player (Phase 11.3): merged into the campaign it belongs to, after asking.
      const read = await readSyncImport(text)
      if (fileInput) fileInput.value = ''
      if ('error' in read) {
        importMessage = read.error
        return
      }
      syncImport = read
      syncCampaignId = read.choices[0]?.id ?? ''
      syncMine = read.suggestedMine ?? ''
      replaceEntries = false
      restoreDeleted = []
      syncImportOpen = true
      return
    }
    if (kind === 'library') {
      const read = readLibraryText(text)
      if (fileInput) fileInput.value = ''
      if ('error' in read) {
        importMessage = read.error
        return
      }
      takeIn = read
      takeInTo = ''
      replaceEntries = false
      takeInOpen = true
      return
    }
    // A character file: its own window (decided 2026-12-09, the user) when there is something to ask:
    // which campaign, Merge / Keep both for one already here, your library's other versions.
    const read = await readCharacterImport(text)
    if (fileInput) fileInput.value = ''
    if ('error' in read) {
      importMessage = read.error
      return
    }
    characterImport = read
    replaceEntries = false
    importCampaignId = campaigns[0]?.campaign.id ?? ''
    if (!characterImportAsks(read, campaigns.length)) return finishImport(true)
    importDialogOpen = true
  }
  // Restoring a backup of everything (review 2026-12-09, finding 1): one question when some of it is here already.
  let backupRestore: BackupRestore | undefined = $state.raw()
  let restoreOpen = $state(false)
  let restoreMode: 'keep' | 'replace' = $state('keep')
  async function finishRestore() {
    if (!backupRestore) return
    try {
      const count = await applyBackupRestore(backupRestore, restoreMode, $state.snapshot(restoreDeleted))
      importMessage = t('backupFile.restored', { count })
    } catch (error) {
      importMessage = `${t('backupFile.error.damaged')} ${String(error)}`
    }
    backupRestore = undefined
    askToKeepData()
    await changed()
  }
  // Import campaign over what's here: per character, a tick to keep the one on this device.
  let campaignImport: CampaignImport | undefined = $state.raw()
  let campaignImportOpen = $state(false)
  let keepHere: string[] = $state([])
  async function finishCampaignImport(read: CampaignImport | undefined, keep: string[] = []) {
    if (!read) return
    try {
      const { campaign, summary, stayedDeleted } = await applyCampaignImport(read, keep, { replaceEntries, restore: $state.snapshot(restoreDeleted) })
      importMessage = stayedDeleted ? t('merge.heldBack', { names: summary.heldBack.join(', ') }) : `${t('campaignFile.imported', { name: campaign.name })} ${summaryText(summary)}`
    } catch (error) {
      // Nothing was written (one transaction): say so instead of failing without a word.
      importMessage = `${t('campaignFile.error.damaged')} ${String(error)}`
    }
    askToKeepData()
    await changed()
  }
  // A file sent by the GM or a player (Phase 11.3): one question, then merged all or nothing.
  let syncImport: SyncImport | undefined = $state.raw()
  let syncImportOpen = $state(false)
  let syncCampaignId = $state('')
  /** "Which one is yours?" (decided 2026-12-09): a character's id, `none`, or '' while unanswered. */
  let syncMine = $state('')
  const syncMineMissing = $derived(!!syncImport && asksWhichIsMine(syncImport) && !syncMine)
  async function finishSyncImport() {
    if (!syncImport) return
    try {
      const mine = asksWhichIsMine(syncImport) ? (syncMine === 'none' ? null : syncMine) : undefined
      const { summary, campaign, stayedDeleted } = await applySyncImport(syncImport, syncImport.target ? undefined : syncCampaignId || undefined, { replaceEntries, mine, restore: $state.snapshot(restoreDeleted) })
      importMessage = stayedDeleted ? t('merge.heldBack', { names: summary.heldBack.join(', ') }) : `${t('syncFile.imported', { name: campaign.name })} ${summaryText(summary)}`
    } catch (error) {
      importMessage = `${t('syncFile.error.damaged')} ${String(error)}`
    }
    syncImport = undefined
    askToKeepData()
    await changed()
  }
  // Send to GM (Phase 11.3), from a campaign you play in.
  let sendCampaignId = $state('')
  let sendOpen = $state(false)

  // Entries from a library file or given by the GM (step 6.6): into the library, or onto a character.
  let takeIn: { entries: Entry[]; given: boolean; revealed: boolean } | undefined = $state.raw()
  let takeInOpen = $state(false)
  let takeInTo = $state('')
  const canGoOnCharacter = $derived(!!takeIn && takeIn.given && takeIn.entries.length === 1 && goesOnCharacter(takeIn.entries[0]) && allCharacters.length > 0)
  async function finishTakeIn() {
    if (!takeIn) return
    const character = takeInTo ? allCharacters.find((c) => c.id === takeInTo) : undefined
    try {
      if (character && canGoOnCharacter) {
        const done = await giveToCharacter(takeIn.entries[0], takeIn.revealed, character, replaceEntries)
        importMessage = done ? t('give.onCharacter', { name: character.name }) : t('library.error.damaged')
      } else {
        const count = await takeInEntries(takeIn.entries, replaceEntries)
        importMessage = t('library.imported', { count: String(count) })
      }
    } catch (error) {
      importMessage = `${t('library.error.damaged')} ${String(error)}`
    }
    takeIn = undefined
    askToKeepData()
    await changed()
  }

  /** Imports the read character file: `merge` merges the ones already here, else they come in as copies (Keep both). */
  async function finishImport(merge: boolean, replace = false, restore: string[] = []) {
    const read = characterImport
    if (!read) return
    characterImport = undefined
    try {
      let campaignId = importCampaignId
      if (!campaigns.some((c) => c.campaign.id === campaignId)) {
        // No campaign yet: one is made for them.
        const campaign = createCampaign(t('import.campaignName'), 'play')
        await saveCampaign(database, campaign)
        campaignId = campaign.id
      }
      const result = await applyCharacterImport(read, campaignId, { merge, replaceEntries: replace, restore })
      importMessage = [t('import.done', { count: result.imported }), result.summary ? summaryText(result.summary) : ''].join(' ').trim()
    } catch (error) {
      importMessage = `${t('import.error.damaged')} ${String(error)}`
    }
    askToKeepData()
    await changed()
  }
</script>

<div class="screen">
  <TopBar title={t('app.title')} />

  <main class="content">
    <BackupReminder {times} onbackup={backUpAll} />
    {#if importMessage}<p class="message" role="status">{importMessage}</p>{/if}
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
          <h2><InlineName value={campaign.name} label={t('campaign.name')} onsave={(name) => void changeCampaign(campaign, { name })} /></h2>
          <!-- The role as a switch (2026-12-12, the user: "a simpler button for switching between roles"). -->
          <span class="role-switch" role="radiogroup" aria-label={t('campaign.role')}>
            {#each ['play', 'run'] as const as role (role)}
              <button type="button" role="radio" aria-checked={campaign.role === role} class:on={campaign.role === role} title={t(`campaign.role.${role}.long`)} onclick={() => campaign.role !== role && void changeCampaign(campaign, { role })}>{t(`campaign.role.${role}`)}</button>
            {/each}
          </span>
          <button type="button" class="icon" title={t('campaign.delete')} aria-label={t('campaign.delete')} onclick={() => removeCampaign(campaign, characters.length)}>🗑</button>
        </header>
        {#if campaign.role === 'play' && driveSync.linked.includes(campaign.id)}<div class="drive-line"><DriveChip campaignId={campaign.id} /></div>{/if}
        {#if campaign.role === 'run'}
          <!-- Drive sync (Phase 12): on its own line, so a long state never squeezes the name. -->
          <div class="drive-line"><DriveChip campaignId={campaign.id} /><InvitePlayers {campaign} {characters} onchanged={() => void reload()} /></div>
          <!-- The way into running the game (decided 2026-12-06, the user: a clearer button than "Players overview"). -->
          <button type="button" class="gm-screen" onclick={() => go({ screen: 'campaign', campaignId: campaign.id })}>
            <span class="gm-title">🎲 {t('campaign.openGmScreen')} ›</span>
            <span class="gm-sub">{t('campaign.gmScreenHint')}</span>
          </button>
        {:else}
          <!-- A campaign you play in: its steading as this device keeps it (step 8.3). -->
          <div class="play-links">
            <button type="button" class="steading-link secondary" onclick={() => go({ screen: 'steading', campaignId: campaign.id })}>🏘 {t('steading.open')} ›</button>
            {#if characters.some((c) => !c.viewOnly)}<button type="button" class="steading-link secondary" onclick={() => { sendCampaignId = campaign.id; sendOpen = true }}>⇪ {t('send.toGm')}</button>{/if}
          </div>
        {/if}
        <div class="cards">
          {#each characters as character (character.id)}
            <CharacterCard {character} onduplicate={() => duplicate(character)} ondelete={() => remove(character)} onexport={() => exportOne(character)} />
          {/each}
          <button type="button" class="add" onclick={() => openCharacterDialog(campaign.id)}>+ {t('character.new')}</button>
        </div>
      </section>
    {/each}

    <div class="main-actions">
      <button type="button" class="primary" onclick={() => openCampaignDialog()}>+ {t('campaign.new')}</button>
      <button type="button" class="secondary" onclick={() => fileInput?.click()}>{t('import.button')}</button>
      <button type="button" class="secondary" onclick={() => fileInput?.click()}>{t('campaignFile.import')}</button>
      {#if campaigns.length || customLibrary.entries.length}<button type="button" class="secondary" onclick={backUpAll}>{t('backup.all')}</button>{/if}
      <OpenFromDrive onopened={(message) => { importMessage = message; void reload() }} />
      <input bind:this={fileInput} type="file" accept=".json,application/json" hidden onchange={(event) => filePicked(event.currentTarget.files?.[0])} />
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

    <!-- The books, browsed by category and A–Z (2026-12-12, the user). -->
    <section class="library">
      <h2>{t('books.title')}</h2>
      <p class="library-line">
        <span>{t('books.startHint')}</span>
        <button type="button" class="secondary" onclick={() => go({ screen: 'books' })}>{t('books.open')}</button>
      </p>
    </section>

    <section class="library">
      <h2>{t('library.title')}</h2>
      <p class="library-line">
        <span>{customLibrary.entries.length ? t('library.count', { count: customLibrary.entries.length }) : t('library.startHint')}</span>
        <button type="button" class="secondary" onclick={() => go({ screen: 'library' })}>{t('library.open')}</button>
      </p>
    </section>
  </main>

  <footer class="attribution">
    {t('attribution.text')}
    <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>
    · <a href="#/about">{t('about.link')}</a>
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

<!-- A character file (decided 2026-12-09, the user): Merge / Keep both / Cancel in the app's own window. -->
<CharacterImportDialog read={characterImport} bind:open={importDialogOpen} campaigns={campaigns.map((c) => c.campaign)} bind:campaignId={importCampaignId} onfinish={(choice) => finishImport(choice.merge, choice.replaceEntries, choice.restore)} />

<Dialog title={t('export.title', { name: exporting?.name || t('character.unnamed') })} bind:open={exportOpen} confirmLabel={t('export.confirm')} onconfirm={() => exporting && exportCharacters([exporting], exportNotes)}>
  <label class="radio"><input type="checkbox" bind:checked={exportNotes} /> {t('export.withNotes')}</label>
  <p class="hint">{t('export.notesHint')}</p>
</Dialog>

<Dialog title={t('backupFile.restoreTitle')} bind:open={restoreOpen} confirmLabel={t('backupFile.restore')} onconfirm={finishRestore}>
  {#if backupRestore}
    {@const c = backupRestore.content}
    <p>{t('backupFile.restoreIntro', { date: backupRestore.exportedAt?.slice(0, 10) ?? '?', campaigns: c.campaigns.length, characters: c.characters.length, notes: c.notes.length, library: c.library.length })}</p>
    {#if backupRestore.clashing}
      <fieldset class="roles">
        <legend>{t('backupFile.clashing', { count: backupRestore.clashing })}</legend>
        <label class="radio"><input type="radio" bind:group={restoreMode} value="keep" /> {t('backupFile.keep')}</label>
        <label class="radio"><input type="radio" bind:group={restoreMode} value="replace" /> {t('backupFile.replace')}</label>
      </fieldset>
    {/if}
    <DeletedTicks deleted={backupRestore.deleted} bind:ticked={restoreDeleted} />
  {/if}
</Dialog>

<Dialog title={t('campaignFile.import')} bind:open={campaignImportOpen} confirmLabel={t('import.confirm')} onconfirm={() => finishCampaignImport(campaignImport, $state.snapshot(keepHere))}>
  {#if campaignImport}
    {#if campaignImport.existing}<p>{t('campaignFile.replaceIntro', { name: campaignImport.existing.name })}</p>
    {:else if campaignImport.clashes.length}<p>{t('campaignFile.clashIntro')}</p>
    {:else}<p>{t('campaignFile.intro', { name: campaignImport.content.campaign.name })}</p>{/if}
    <DeletedTicks deleted={campaignImport.deleted} bind:ticked={restoreDeleted} />
    {#if campaignImport.clashes.length}
      <fieldset class="roles">
        <legend>{t('campaignFile.clashes')}</legend>
        {#each campaignImport.clashes as clash (clash.id)}
          <label class="radio"><input type="checkbox" checked={keepHere.includes(clash.id)} onchange={(e) => (keepHere = e.currentTarget.checked ? [...keepHere, clash.id] : keepHere.filter((id) => id !== clash.id))} /> {t('campaignFile.keepHere', { name: clash.name || t('character.unnamed') })}</label>
        {/each}
      </fieldset>
      <p class="hint">{t('campaignFile.keepHint')}</p>
    {/if}
    {#if campaignImport.changedEntries.length}<TickLine bind:checked={replaceEntries} label={t('library.replaceTick', { names: entryNames(campaignImport.changedEntries) })} hint={t('library.replaceHint')} />{/if}
  {/if}
</Dialog>

<Dialog title={t('syncFile.title')} bind:open={syncImportOpen} confirmLabel={t('syncFile.confirm')} confirmDisabled={syncMineMissing || (!!syncImport && !syncImport.target && syncImport.choices.length > 1 && !syncCampaignId)} onconfirm={finishSyncImport}>
  {#if syncImport}
    {@const f = syncImport.file}
    <p>{f.writer.role === 'gm' ? t('syncFile.fromGm', { name: f.campaign.name, date: f.writtenAt.slice(0, 10) }) : t('syncFile.fromPlayer', { name: f.campaign.name, date: f.writtenAt.slice(0, 10) })}</p>
    {#if syncImport.target}
      <p>{t('syncFile.into', { name: syncImport.target.name })}</p>
      {#if f.for === 'players' && syncImport.target.role === 'play' && syncImport.target.name !== f.campaign.name}<p>{t('syncFile.gmName', { name: f.campaign.name })}</p>{/if}
    {:else if syncImport.choices.length > 1}
      <label>{t('import.into')}
        <select bind:value={syncCampaignId}>
          {#each syncImport.choices as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
        </select>
      </label>
    {:else if syncImport.choices.length === 1}
      <p>{t('syncFile.into', { name: syncImport.choices[0].name })}</p>
    {:else}
      <p>{t('syncFile.newCampaign', { name: f.campaign.name })}</p>
    {/if}
    {#if asksWhichIsMine(syncImport)}
      <!-- Which one is yours? (decided 2026-12-09, the user): that one stays editable, the others arriving are view only. -->
      <fieldset class="roles">
        <legend>{t('syncFile.whichIsMine')}</legend>

        {#each syncImport.characters.filter((c) => !c.deleted || restoreKeys(syncImport!.deleted, restoreDeleted).has(`character:${c.id}`)) as c (c.id)}
          <label class="radio"><input type="radio" bind:group={syncMine} value={c.id} /> {c.name}{#if c.here}<span class="hint">&nbsp;· {c.viewOnly ? t('syncFile.hereViewOnly') : t('syncFile.here')}</span>{/if}</label>
        {/each}
        <label class="radio"><input type="radio" bind:group={syncMine} value="none" /> {t('syncFile.noneMine')}</label>
      </fieldset>
      <p class="hint">{t('syncFile.mineHint')}</p>
    {:else}
      {#if syncImport.merging.length}<p>{t('syncFile.merging', { names: syncImport.merging.join(', ') })}</p>{/if}
      {#if syncImport.adding.length}<p>{t('syncFile.adding', { names: syncImport.adding.join(', ') })}</p>{/if}
    {/if}
    <DeletedTicks deleted={syncImport.deleted} bind:ticked={restoreDeleted} />
    {#if f.records.some((r) => r.type === 'campaign')}<p>{t('syncFile.steading')}</p>{/if}
    <p class="hint">{t('syncFile.hint')}</p>
    {#if syncImport.otherContent}<p class="hint">{t('syncFile.otherContent')}</p>{/if}
    {#if syncImport.changedEntries.length}<TickLine bind:checked={replaceEntries} label={t('library.replaceTick', { names: entryNames(syncImport.changedEntries) })} hint={t('library.replaceHint')} />{/if}
  {/if}
</Dialog>

{#if sendCampaignId}<SendDialog campaignId={sendCampaignId} bind:open={sendOpen} onsent={(message) => (importMessage = message)} />{/if}

<Dialog title={t('give.takeInTitle')} bind:open={takeInOpen} confirmLabel={t('import.confirm')} onconfirm={finishTakeIn}>
  {#if takeIn}
    <ul class="taken">{#each takeIn.entries as entry (entry.id)}<li><BookText text={entry.name} /></li>{/each}</ul>
    {#if canGoOnCharacter}
      <fieldset class="roles">
        <legend>{t('give.where')}</legend>
        <label class="radio"><input type="radio" bind:group={takeInTo} value="" /> {t('give.toLibrary')}</label>
        {#each allCharacters as character (character.id)}
          <label class="radio"><input type="radio" bind:group={takeInTo} value={character.id} /> {t('give.toCharacter', { name: character.name || t('character.unnamed') })}</label>
        {/each}
      </fieldset>
    {:else}
      <p class="hint">{t('give.intoLibrary')}</p>
    {/if}
    {#if changedEntries(takeIn.entries).length}<TickLine bind:checked={replaceEntries} label={t('library.replaceTick', { names: entryNames(changedEntries(takeIn.entries)) })} hint={t('library.replaceHint')} />{/if}
  {/if}
</Dialog>

<Dialog title={t('character.new')} bind:open={characterDialogOpen} confirmLabel={t('common.create')} confirmDisabled={!characterGuided && !characterName.trim()} onconfirm={createCharacterFromDialog}>
  <label>{t('character.name')}<input type="text" bind:value={characterName} placeholder={characterGuided ? t('character.nameLater') : ''} /></label>
  <label>
    {t('character.playbook')}
    <select bind:value={characterPlaybookId}>
      {#each playbooks as playbook (playbook.id)}<option value={playbook.id}>{textIn(playbook.name, bookLanguage())}</option>{/each}
    </select>
  </label>
  <label class="guided"><input type="checkbox" bind:checked={characterGuided} /> {t('character.guided')}</label>
  <p class="hint">{characterGuided ? t('character.guidedHint') : t('character.newHint')}</p>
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
  /* Headings in ink; brown is for things to tap (step 10.6). */
  h2 {
    font-size: var(--font-size-large);
    color: var(--color-ink);
    margin: var(--space-4) 0 var(--space-2);
  }
  .campaign h2 {
    flex: 1;
    min-width: 0;
  }
  .drive-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    margin: 0 0 var(--space-2);
  }
  .role-switch {
    display: inline-flex;
    flex-shrink: 0;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    overflow: hidden;
  }
  .role-switch button {
    font: inherit;
    font-size: var(--font-size-small);
    padding: var(--space-1) var(--space-3);
    border: none;
    background: none;
    color: var(--color-muted);
    cursor: pointer;
    min-height: 2.25rem;
  }
  .role-switch button + button {
    border-left: 1px solid var(--color-line);
  }
  .role-switch button.on {
    background: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: 600;
  }
  .role-switch button:not(.on):hover {
    color: var(--color-accent);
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
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .steading-link {
    margin-bottom: var(--space-2);
  }
  .play-links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .gm-screen {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    width: 100%;
    margin-bottom: var(--space-2);
    padding: var(--space-3) var(--space-4);
    font: inherit;
    text-align: left;
    border-radius: var(--radius);
    background: var(--color-accent);
    color: var(--color-on-accent);
    border: 1px solid var(--color-accent);
    cursor: pointer;
  }
  .gm-title {
    font-size: var(--font-size-large);
    font-weight: 700;
  }
  .gm-sub {
    font-size: var(--font-size-small);
    opacity: 0.85;
  }
  .library-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    color: var(--color-muted);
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
  .message {
    background: var(--color-card);
    border-left: 4px solid var(--color-good);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-small);
  }
  .primary {
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    background: var(--color-accent);
    color: var(--color-on-accent);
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
  .guided {
    flex-direction: row !important;
    align-items: center;
    font-weight: normal !important;
    gap: var(--space-2) !important;
  }
</style>
