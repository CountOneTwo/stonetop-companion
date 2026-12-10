<!--
  A campaign you run (step 6.1, INTERFACE.md B2, decided 2026-12-06, the user: its own screen, opened
  from the start screen): the Overview first, as cards side by side (stacked on a phone): the players,
  then the NPCs and monsters of the fight (step 6.4, the user: on the same screen, under headings).
  Import your players' character files here; tap a name for the full sheet (‹ › there flips through
  the campaign's characters). Opponents: from Book II's monsters (with a count), your own quick one, or
  the finder's "Add to fight"; their attacks roll in the dice panel. Boards and notes join later.
  On a wide screen the tabs are columns to switch on and off, up to 3 side by side, like the character
  screen (step 8.4, decided 2026-12-07; kept on this device).
-->
<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { steadings } from '../steadings.svelte'
  import { claimGmMode } from '../gmMode.svelte'
  import { loadPref, savePref } from '../devicePrefs'
  import GmReference from './campaign/GmReference.svelte'
  import BoardsTab from './campaign/BoardsTab.svelte'
  import NoteList from './notes/NoteList.svelte'
  import SteadingView from './steading/SteadingView.svelte'
  import { notes } from '../notes.svelte'
  import type { Campaign } from '../../core/model'
  import { loadCampaign } from '../../storage/campaignStore'
  import { listCharacters } from '../../storage/characterStore'
  import { t } from '../../texts/texts'
  import { CharacterSession } from '../characterSession.svelte'
  import { applyCharacterImport, characterImportAsks, readCharacterImport, type CharacterImport } from '../characterFiles'
  import CharacterImportDialog from './CharacterImportDialog.svelte'
  import { summaryText } from '../merging.svelte'
  import { askToKeepData, database } from '../database'
  import PlayerCard from './campaign/PlayerCard.svelte'
  import InviteDialog from './campaign/InviteDialog.svelte'
  import TopBar from './TopBar.svelte'
  import Dialog from '../blocks/Dialog.svelte'
  import BookText from '../blocks/BookText.svelte'
  import OpponentCard from './campaign/OpponentCard.svelte'
  import RollPanel from './character/RollPanel.svelte'
  import RollAskDialog from './character/RollAskDialog.svelte'
  import { provideSheet } from '../blocks/sheetContext'
  import { entriesOfKind, getEntry } from '../../content/library'
  import { changeOpponent, copyOpponent, inOrder, quickOpponent } from '../../core/opponents'
  import { tablesOf } from '../../core/monsterOptions'
  import MonsterPicks from './campaign/MonsterPicks.svelte'
  import { textIn, type Entry } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import { dice } from '../dice.svelte'
  import { fight } from '../fight.svelte'
  import { boards } from '../boards.svelte'
  import { customLibrary } from '../customLibrary.svelte'
  import { startMonster } from '../monsters'
  import { exportCampaign } from '../campaignFiles'
  import SendDialog from './SendDialog.svelte'
  import { announceChange, onOtherTabChange, reloadWhenIdle } from '../otherTabs'
  import MoreMenu from '../blocks/MoreMenu.svelte'
  import DriveChip from './DriveChip.svelte'
  import { driveSync } from '../driveSync.svelte'

  let { campaignId }: { campaignId: string } = $props()
  let campaign: Campaign | undefined = $state.raw()
  // Phase 13.3: the character whose Invite window is open.
  let inviting: string | undefined = $state()
  let inviteOpen = $state(false)
  let sessions: CharacterSession[] = $state.raw([])
  let loaded = $state(false)
  let message = $state('')
  let fileInput: HTMLInputElement | undefined = $state()

  // The monsters' full text unfolds read-only on their cards.
  // The campaign: the steading's numbers in rolls, Seasons Change on its move card (9.8).
  provideSheet({
    values: {},
    readonly: true,
    set: () => {},
    entry: getEntry,
    get campaignId() {
      return campaignId
    },
  })

  let releaseFight: (() => void) | undefined
  let closed = false
  onDestroy(() => {
    closed = true
    releaseFight?.()
  })

  const invitingCharacter = $derived(sessions.find((s) => s.character.id === inviting)?.character)
  async function reload() {
    campaign = await loadCampaign(database, campaignId)
    if (campaign && !releaseFight && !closed) releaseFight = fight.open(campaign)
    sessions = campaign ? (await listCharacters(database, campaignId)).map((c) => new CharacterSession(c)) : []
    loaded = true
  }
  onMount(reload)
  // Changed in another open copy of the app (review 2026-12-09, finding 4): its characters, read again.
  onMount(() =>
    onOtherTabChange((kind, id) => {
      if (kind === 'everything' || (kind === 'character' && sessions.some((s) => s.character.id === id)) || (kind === 'campaign' && id === campaignId))
        reloadWhenIdle(() => sessions.some((s) => s.busy), () => void reload())
    }),
  )
  // The GM's own rolls (opponents' damage), kept apart from any character's.
  onMount(() => dice.open(`gm:${campaignId}`))
  // The steading's Prosperity goes into the players' weapons (9.7).
  onMount(() => void steadings.load(campaignId))
  // GM mode while the campaign is open: the finder shows the GM's material (step 6.2).
  onDestroy(claimGmMode())
  // The GM's session notes of the campaign (step 6.7).
  onDestroy(untrack(() => notes.open({ campaignId, owner: { type: 'gm' } })))

  /** Overview, Boards, Notes, Reference or Steading; remembered on this device. */
  type CampaignTab = 'players' | 'boards' | 'notes' | 'reference' | 'steading'
  let tab: CampaignTab = $state(loadPref<CampaignTab>('campaign-tab', 'players'))
  const wideQuery = window.matchMedia('(min-width: 768px)')
  let wide = $state(wideQuery.matches)
  onMount(() => {
    const update = () => (wide = wideQuery.matches)
    wideQuery.addEventListener('change', update)
    return () => wideQuery.removeEventListener('change', update)
  })
  /** Wide screens (step 8.4): the tabs shown side by side, in tab order, at most 3, at least 1. */
  const tabOrder: CampaignTab[] = ['players', 'boards', 'notes', 'reference', 'steading']
  let columns: CampaignTab[] = $state(loadPref<CampaignTab[]>('campaign-columns', [loadPref<CampaignTab>('campaign-tab', 'players')]))
  function toggleColumn(to: CampaignTab) {
    let next = columns.includes(to) ? columns.filter((c) => c !== to) : [...columns, to]
    if (!next.length) return
    // A fourth pushes out the one switched on longest ago.
    if (next.length > 3) next = next.slice(next.length - 3)
    columns = next
    savePref('campaign-columns', columns)
  }
  // Split view (step 8.5b, decided 2026-12-07, the user): the columns are as tall as the window below
  // the tabs; each scrolls on its own and the board fills its column.
  let columnsBox: HTMLDivElement | undefined = $state()
  let splitHeight = $state(0)
  $effect(() => {
    if (!columnsBox || shown.length < 2) return
    const box = columnsBox
    const measure = () => (splitHeight = Math.max(320, Math.round(window.innerHeight - box.getBoundingClientRect().top - window.scrollY - 8)))
    measure()
    window.scrollTo(0, 0)
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  })
  const ordered = $derived(tabOrder.filter((c) => columns.includes(c)))
  const shown: CampaignTab[] = $derived(wide ? ordered : [tab])
  function show(to: typeof tab) {
    tab = to
    savePref('campaign-tab', to)
    // Wide: "Open note" and the like bring their column in, if it isn't shown.
    if (wide && !columns.includes(to)) toggleColumn(to)
  }
  const tabLabel = (id: CampaignTab) => t(id === 'players' ? 'campaign.overviewTab' : id === 'steading' ? 'steading.title' : `campaign.${id}`)
  // "Open note" on an entry (step 6.8) shows the Notes tab.
  const openNotes = () => show('notes')
  notes.opener = openNotes
  const openBoards = () => show('boards')
  boards.opener = openBoards
  // Coming from a character's sheet with a note to open.
  if (notes.focus) untrack(() => show('notes'))
  onDestroy(() => {
    if (notes.opener === openNotes) notes.opener = undefined
    if (boards.opener === openBoards) boards.opener = undefined
  })

  // Compact player rows (step 10.4, decided 2026-12-09): phones start compact, a PC with full cards;
  // remembered on this device.
  let compact = $state(loadPref<boolean>('campaign-compact', window.innerWidth < 768))
  function toggleCompact() {
    compact = !compact
    savePref('campaign-compact', compact)
  }

  // Opponents (step 6.4).
  const opponents = $derived(inOrder(fight.opponents))
  // Book II's monsters and your own (a monster made in your library shows here too, step 6.5).
  const monsters = $derived.by(() => {
    void customLibrary.version
    return entriesOfKind('monster')
  })
  let monsterOpen = $state(false)
  let monsterQuery = $state('')
  let monsterPicked: Entry | undefined = $state.raw()
  let monsterCount = $state(1)
  let monsterPicks: Record<string, string[]> = $state({})
  const lang = $derived(bookLanguage())
  const monsterList = $derived.by(() => {
    const q = monsterQuery.trim().toLowerCase()
    const named = monsters.map((entry) => ({ entry, name: textIn(entry.name, lang) })).sort((a, b) => a.name.localeCompare(b.name))
    return q ? named.filter((m) => m.name.toLowerCase().includes(q) || m.entry.name.en.toLowerCase().includes(q)) : named
  })
  function openMonsters() {
    monsterQuery = ''
    monsterPicked = undefined
    monsterCount = 1
    monsterPicks = {}
    monsterOpen = true
  }
  const count = (n: number) => Math.max(1, Math.min(20, Math.round(n) || 1))
  async function addMonsters() {
    if (monsterPicked) await fight.add(monsterPicked, count(monsterCount), $state.snapshot(monsterPicks))
  }

  let quickOpen = $state(false)
  let quickName = $state('')
  let quickHp = $state(6)
  let quickArmor = $state(0)
  let quickDie = $state('d6')
  function openQuick() {
    quickName = ''
    quickHp = 6
    quickArmor = 0
    quickDie = 'd6'
    quickOpen = true
  }
  async function addQuick() {
    if (quickName.trim()) await fight.set([...fight.opponents, quickOpponent(quickName.trim(), Math.max(0, Math.round(quickHp) || 0), Math.max(0, Math.round(quickArmor) || 0), quickDie)])
  }
  async function clearFight() {
    if (confirm(t('fight.clearConfirm', { count: fight.opponents.length }))) await fight.set([])
  }

  // A player's character file: its own window when something needs asking (decided 2026-12-09).
  let characterImport: CharacterImport | undefined = $state.raw()
  let characterImportOpen = $state(false)
  async function picked(file: File | undefined) {
    if (!file) return
    const read = await readCharacterImport(await file.text())
    if (fileInput) fileInput.value = ''
    if ('error' in read) {
      message = read.error
      return
    }
    characterImport = read
    if (characterImportAsks(read, 1)) characterImportOpen = true
    else await finishImport({ merge: true, replaceEntries: false, restore: [] })
  }
  async function finishImport(choice: { merge: boolean; replaceEntries: boolean; restore: string[] }) {
    const read = characterImport
    if (!read) return
    characterImport = undefined
    try {
      const result = await applyCharacterImport(read, campaignId, choice)
      message = [t('import.done', { count: result.imported }), result.summary ? summaryText(result.summary) : ''].join(' ').trim()
    } catch (error) {
      message = `${t('import.error.damaged')} ${String(error)}`
    }
    askToKeepData()
    announceChange('everything')
    await reload()
  }
  // Send to players (Phase 11.3).
  let sendOpen = $state(false)
  let sendMessage = $state('')
</script>

<TopBar title={campaign?.name ?? t('campaign.overview')} back>
  {#if campaign?.role === 'run' && driveSync.linked.includes(campaignId)}<DriveChip {campaignId} compact />{/if}
  <!-- On a phone, Export sits in the top bar's ⋯ (step 10.4); the tabs get the whole row. -->
  {#if campaign && !wide}<MoreMenu actions={[{ icon: '⇪', label: t('send.toPlayers'), onclick: () => (sendOpen = true) }, { icon: '⇩', label: t('campaignFile.export'), onclick: () => exportCampaign(campaignId) }]} />{/if}
</TopBar>
{#if campaign && invitingCharacter}<InviteDialog bind:open={inviteOpen} {campaign} character={invitingCharacter} onchanged={() => void reload()} />{/if}
<SendDialog {campaignId} bind:open={sendOpen} onsent={(message) => (sendMessage = message)} />
<main class="page" class:full={wide && shown.length === 1 && (shown[0] === 'players' || shown[0] === 'boards')}>
  {#if loaded && !campaign}
    <p>{t('common.notFound')}</p>
  {:else if campaign}
    {#if sendMessage}<p class="send-message" role="status">{sendMessage} <button type="button" class="dismiss" aria-label={t('save.dismiss')} onclick={() => (sendMessage = '')}>✕</button></p>{/if}
    {#if wide}
      <div class="tabs" role="group" aria-label={t('tabs.columns')}>
        {#each tabOrder as id (id)}
          <button type="button" class="toggle" aria-pressed={columns.includes(id)} class:on={columns.includes(id)} onclick={() => toggleColumn(id)}>{tabLabel(id)}</button>
        {/each}
        <span class="columns-hint">{t('campaign.columnsHint')}</span>
        <button type="button" class="export" onclick={() => (sendOpen = true)}>⇪ {t('send.toPlayers')}</button>
        <button type="button" class="export next" onclick={() => exportCampaign(campaignId)}>⇩ {t('campaignFile.export')}</button>
      </div>
    {:else}
      <div class="tabs phone" role="tablist">
        {#each tabOrder as id (id)}
          <button type="button" role="tab" aria-selected={tab === id} class:on={tab === id} onclick={() => show(id)}>{tabLabel(id)}</button>
        {/each}
      </div>
    {/if}
    <div class="columns" class:split={shown.length > 1} bind:this={columnsBox} style:height={shown.length > 1 && splitHeight ? `${splitHeight}px` : undefined} style:grid-template-columns={shown.length > 1 ? shown.map((c) => (c === 'boards' ? 'minmax(0, 2fr)' : 'minmax(0, 1fr)')).join(' ') : undefined}>
    {#each shown as pane (pane)}
    <section class="column" class:board-column={pane === 'boards'} aria-label={tabLabel(pane)}>
    {#if pane === 'reference'}
      <GmReference />
    {:else if pane === 'steading'}
      <SteadingView {campaignId} narrow={shown.length > 1} gm={campaign.role === 'run'} />
    {:else if pane === 'boards'}
      <BoardsTab {sessions} {wide} fill={shown.length > 1} />
    {:else if pane === 'notes'}
      <NoteList gm hint={t('notes.gmHint')} />
    {:else}
    <!-- One wide column (step 10.4): Players and NPCs & monsters side by side. -->
    <div class="overview" class:halves={wide && shown.length === 1}>
    <div class="half">
    <header class="head">
      <h2>{t('campaign.players')}</h2>
      <span class="buttons">
        {#if sessions.length}<button type="button" class="pill" class:on={compact} aria-pressed={compact} onclick={toggleCompact}>{t('campaign.compact')}</button>{/if}
        <button type="button" class="secondary" onclick={() => fileInput?.click()}>{t('campaign.importPlayer')}</button>
      </span>
      <input bind:this={fileInput} type="file" accept=".json,application/json" hidden onchange={(event) => picked(event.currentTarget.files?.[0])} />
    </header>
    {#if message}<p class="message" role="status">{message}</p>{/if}
    {#if sessions.length}
      <div class="grid" class:rows={compact}>
        {#each sessions as session (session.character.id)}<PlayerCard {session} {compact} invite={campaign?.invites?.[session.character.id]} oninvite={campaign?.role === 'run' ? () => { inviting = session.character.id; inviteOpen = true } : undefined} />{/each}
      </div>
    {:else}
      <p class="empty">{t('campaign.noPlayers')}</p>
    {/if}
    </div>
    <div class="half">

    <header class="head opponents">
      <h2>{t('fight.heading')}</h2>
      <span class="buttons">
        <button type="button" class="secondary" onclick={openMonsters}>{t('fight.addMonster')}</button>
        <button type="button" class="secondary" onclick={() => startMonster(campaignId)}>{t('fight.makeMonster')}</button>
        <button type="button" class="secondary" onclick={openQuick}>{t('fight.addOwn')}</button>
        {#if fight.opponents.length}<button type="button" class="quiet" onclick={clearFight}>{t('fight.clear')}</button>{/if}
      </span>
    </header>
    {#if opponents.length}
      <div class="grid">
        {#each opponents as opponent (opponent.id)}
          <OpponentCard {opponent} onchange={(change) => fight.set(changeOpponent(fight.opponents, opponent.id, change))} onremove={() => fight.set(fight.opponents.filter((o) => o.id !== opponent.id))} oncopy={() => fight.set(copyOpponent(fight.opponents, opponent.id))} onsetup={(next) => fight.set(fight.opponents.map((o) => (o.id === next.id ? next : o)))} />
        {/each}
      </div>
    {:else}
      <p class="empty">{t('fight.none')}</p>
    {/if}
    </div>
    </div>
    {/if}
    </section>
    {/each}
    </div>
  {/if}
</main>

{#if campaign}
  <RollPanel {wide} />
  <RollAskDialog />
{/if}

<Dialog title={t('fight.addMonster')} bind:open={monsterOpen} wide confirmLabel={t('fight.add')} confirmDisabled={!monsterPicked} onconfirm={addMonsters}>
  <input class="search" type="search" bind:value={monsterQuery} placeholder={t('fight.searchMonster')} aria-label={t('fight.searchMonster')} />
  <ul class="monsters" role="listbox" aria-label={t('fight.monsters')}>
    {#each monsterList as { entry } (entry.id)}
      <li><button type="button" role="option" aria-selected={monsterPicked?.id === entry.id} class:on={monsterPicked?.id === entry.id} onclick={() => { monsterPicked = entry; monsterPicks = {} }}><BookText text={entry.name} /></button></li>
    {:else}
      <li class="empty">{t('finder.none')}</li>
    {/each}
  </ul>
  <label class="field">{t('fight.count')} <input type="number" min="1" max="20" bind:value={monsterCount} /></label>
  {#if monsterPicked && tablesOf(monsterPicked).length}
    <p class="picks-hint">{t('fight.picksAdd')}</p>
    {#key monsterPicked.id}<MonsterPicks entry={monsterPicked} bind:picks={monsterPicks} />{/key}
  {/if}
</Dialog>

<CharacterImportDialog read={characterImport} bind:open={characterImportOpen} onfinish={finishImport} />

<Dialog title={t('fight.addOwn')} bind:open={quickOpen} confirmLabel={t('fight.add')} confirmDisabled={!quickName.trim()} onconfirm={addQuick}>
  <label class="field">{t('campaign.name')} <input type="text" bind:value={quickName} placeholder={t('fight.ownPlaceholder')} /></label>
  <div class="row">
    <label class="field">HP <input type="number" min="0" bind:value={quickHp} /></label>
    <label class="field">{t('sheet.armor')} <input type="number" min="0" bind:value={quickArmor} /></label>
    <label class="field">{t('overview.damage')} <input type="text" bind:value={quickDie} placeholder="d6" /></label>
  </div>
</Dialog>

<style>
  .page {
    max-width: 80rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--space-6);
  }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    border-bottom: 1px solid var(--color-line);
    margin-bottom: var(--space-3);
  }
  .tabs button {
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border: none;
    border-bottom: 3px solid transparent;
    background: none;
    color: var(--color-muted);
    cursor: pointer;
  }
  .send-message {
    margin: 0 0 var(--space-2);
    padding: var(--space-2) var(--space-3);
    background: var(--color-card);
    border-left: 4px solid var(--color-good);
    border-radius: var(--radius-small);
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-2);
  }
  .send-message .dismiss {
    flex: none;
  }
  .tabs .export.next {
    margin-left: var(--space-2);
  }
  .tabs .export {
    margin-left: auto;
    font-size: var(--font-size-small);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    padding: var(--space-1) var(--space-3);
    align-self: center;
  }
  /* Phones: the five tabs as one row that scrolls sideways, like the character's (step 10.4). */
  .tabs.phone {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
    overscroll-behavior-x: contain;
  }
  .tabs.phone button {
    flex: 1 0 auto;
    white-space: nowrap;
    padding-inline: var(--space-3);
  }
  .page.full {
    max-width: none;
  }
  /* Players and NPCs & monsters as two halves on a wide single column. */
  @media (min-width: 1100px) {
    .overview.halves {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: var(--space-6);
    }
    .overview.halves .half + .half .head.opponents {
      margin-top: 0;
      padding-top: 0;
      border-top: none;
    }
  }
  .grid.rows {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr));
    gap: var(--space-2);
  }
  .pill {
    font: inherit;
    font-size: var(--font-size-small);
    min-height: 2rem;
    padding: 2px var(--space-3);
    border: 1px solid var(--color-line);
    border-radius: 1rem;
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
  }
  .pill.on {
    border-color: var(--color-accent);
    box-shadow: inset 0 0 0 1px var(--color-accent);
  }
  .columns-hint {
    align-self: center;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .tabs .toggle {
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    margin-bottom: var(--space-1);
    padding: var(--space-1) var(--space-3);
  }
  .tabs .toggle.on {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: 700;
  }
  /* Side by side (step 8.4): the page widens, each column with a line between. */
  .columns.split {
    display: grid;
    gap: 0;
  }
  .columns.split .column {
    min-width: 0;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0 var(--space-3);
    border-right: 1px solid var(--color-line);
  }
  .columns.split .column:first-child {
    padding-left: 0;
  }
  .columns.split .column:last-child {
    border-right: none;
    padding-right: 0;
  }
  .page:has(.columns.split) {
    max-width: none;
    padding-bottom: 0;
  }
  .columns.split .board-column {
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .tabs button.on {
    color: var(--color-accent);
    border-bottom-color: var(--color-accent);
    font-weight: 700;
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  h2 {
    margin: 0;
    font-size: var(--font-size-large);
  }
  .head.opponents {
    margin-top: var(--space-5);
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-line);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .quiet {
    font: inherit;
    padding: var(--space-2) var(--space-3);
    border: none;
    background: none;
    color: var(--color-muted);
    cursor: pointer;
    text-decoration: underline;
  }
  .picks-hint {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    margin: var(--space-3) 0 var(--space-1);
  }
  .search {
    font: inherit;
    width: 100%;
    box-sizing: border-box;
    padding: var(--space-2);
  }
  .monsters {
    list-style: none;
    margin: var(--space-2) 0;
    padding: 0;
    max-height: 18rem;
    overflow-y: auto;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
  }
  .monsters button {
    font: inherit;
    width: 100%;
    text-align: left;
    padding: var(--space-1) var(--space-2);
    border: none;
    background: none;
    color: var(--color-ink);
    cursor: pointer;
  }
  .monsters button.on {
    background: var(--color-accent);
    color: var(--color-on-accent);
  }
  .monsters .empty {
    padding: var(--space-2);
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .field input {
    font: inherit;
    font-size: var(--font-size-normal);
    padding: var(--space-1) var(--space-2);
    color: var(--color-ink);
  }
  .row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
    margin-top: var(--space-2);
  }
  .row input {
    width: 100%;
    box-sizing: border-box;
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
