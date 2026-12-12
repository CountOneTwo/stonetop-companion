<!--
  A character (INTERFACE.md A2): six parts. On a phone, one at a time with tabs along the bottom;
  the tab open last time opens again. On a PC or tablet, toggle buttons in the top bar pick which
  parts sit side by side as columns (remembered on this device). The columns scroll together as one
  page, with the top bar staying in place (decided 2026-12-06: no column scrolls on its own).
  While the character is being created step by step (step 4.2), the creation flow shows instead.
-->
<script lang="ts">
  import { addFollower } from '../../core/followerMaking'
  import { onMount } from 'svelte'
  import { setLastTab } from '../../core/characters'
  import type { CharacterTab } from '../../core/model'
  import { getEntry } from '../../content/library'
  import { textIn } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import { listCharacters, loadCharacter } from '../../storage/characterStore'
  import { loadCampaign } from '../../storage/campaignStore'
  import { go, goInstead } from '../router.svelte'
  import { claimGmMode } from '../gmMode.svelte'
  import { notes } from '../notes.svelte'
  import { fight } from '../fight.svelte'
  import { onDestroy } from 'svelte'
  import { t } from '../../texts/texts'
  import { provideSheet } from '../blocks/sheetContext'
  import { CharacterSession } from '../characterSession.svelte'
  import { database } from '../database'
  import { loadPref, savePref } from '../devicePrefs'
  import GearTab from './character/GearTab.svelte'
  import InsertsTab from './character/InsertsTab.svelte'
  import MovesTab from './character/MovesTab.svelte'
  import PlaybookTab from './character/PlaybookTab.svelte'
  import RollPanel from './character/RollPanel.svelte'
  import RollAskDialog from './character/RollAskDialog.svelte'
  import { dice } from '../dice.svelte'
  import SheetTab from './character/SheetTab.svelte'
  import StoryTab from './character/StoryTab.svelte'
  import NoteList from './notes/NoteList.svelte'
  import SteadingView from './steading/SteadingView.svelte'
  import { steadings } from '../steadings.svelte'
  import { rollValue } from '../../core/steading'
  import { withSteadingProsperity } from '../../core/load'
  import TopBar from './TopBar.svelte'
  import CreationFlow from './character/CreationFlow.svelte'

  let { characterId }: { characterId: string } = $props()
  let session: CharacterSession | undefined = $state()
  let missing = $state(false)

  // The steading's Prosperity (9.7): in a campaign, the Inventory's Prosperity follows it (this device's copy).
  const steadingProsperity = $derived.by(() => {
    const kept = session?.character.campaignId ? steadings.current[session.character.campaignId] : undefined
    return kept ? rollValue(kept, 'Prosperity') : undefined
  })
  const shownValues = $derived(withSteadingProsperity(session?.values ?? {}, steadingProsperity?.value))

  // The blocks read the open character through this; it follows the session once loaded.
  provideSheet({
    get values() {
      return shownValues
    },
    get prosperityFrom() {
      return steadingProsperity
    },
    get readonly() {
      return !session || !!session.character.viewOnly
    },
    set: (reference, value) => session?.set(reference, value),
    addFollower: (start) => session?.apply(addFollower(session.character, start, t('follower.from'))),
    entry: getEntry,
    get playbookId() {
      return session?.character.playbookId
    },
    get insertIds() {
      return session?.character.insertIds
    },
    get heldArcana() {
      return session?.character.inventory.map((item) => item.entryId)
    },
    get campaignId() {
      return session?.character.campaignId
    },
    get creating() {
      return session?.character.creationStep !== undefined
    },
  })

  let siblings: { id: string; name: string }[] = $state.raw([])
  let releaseGm = () => {}
  let releaseFight = () => {}
  let releaseNotes = () => {}
  let releaseOpener = () => {}
  let releaseFollow = () => {}
  let closed = false
  onDestroy(() => {
    closed = true
    releaseGm()
    releaseFight()
    releaseNotes()
    releaseOpener()
    releaseFollow()
  })
  const place = $derived(siblings.findIndex((s) => s.id === characterId))
  const flip = (by: number) => goInstead({ screen: 'character', characterId: siblings[(place + by + siblings.length) % siblings.length].id })

  onMount(async () => {
    const character = await loadCharacter(database, characterId)
    if (character) {
      session = new CharacterSession(character)
      // Changes made to it in another open copy of the app show here (review 2026-12-09, finding 4).
      const follow = session.followOtherTabs()
      if (closed) follow()
      else releaseFollow = follow
      // Steading rolls are prefilled from the campaign's steading (step 8.3).
      void steadings.load(character.campaignId)
      // In a campaign you run, ‹ › flip through its characters (step 6.1), in the overview's order.
      const campaign = await loadCampaign(database, character.campaignId)
      // …and the finder's "Add to fight" adds to its fight (step 6.4).
      if (campaign?.role === 'run') {
        releaseGm = claimGmMode()
        releaseFight = fight.open(campaign)
      }
      // The notes in reach (steps 6.7–6.8): the GM's of a campaign you run, else the character's own.
      releaseNotes = notes.open({ campaignId: character.campaignId, owner: campaign?.role === 'run' ? { type: 'gm' } : { type: 'character', characterId: character.id } })
      // "Open note" (step 6.8): a player's notes are on their Notes tab (step 8.5d); the GM's on the campaign screen.
      const opener = campaign?.role === 'run' ? () => go({ screen: 'campaign', campaignId: campaign.id }) : () => openNotes()
      if (!closed) {
        notes.opener = opener
        releaseOpener = () => {
          if (notes.opener === opener) notes.opener = undefined
        }
      }
      if (closed) {
        releaseGm()
        releaseFight()
        releaseNotes()
      }
      if (campaign?.role === 'run') siblings = (await listCharacters(database, campaign.id)).map((c) => ({ id: c.id, name: c.name }))
      dice.open(character.id)
    }
    else missing = true
  })

  const tabs: { id: CharacterTab; icon: string }[] = [
    { id: 'playbook', icon: '📖' },
    { id: 'sheet', icon: '♥' },
    { id: 'moves', icon: '⚔' },
    { id: 'gear', icon: '🎒' },
    { id: 'inserts', icon: '🗂' },
    { id: 'notes', icon: '🗒' },
    { id: 'story', icon: '✎' },
    { id: 'steading', icon: '🏘' },
  ]

  // Phone or PC: wide screens get columns.
  const wideQuery = window.matchMedia('(min-width: 768px)')
  let wide = $state(wideQuery.matches)
  onMount(() => {
    const update = () => (wide = wideQuery.matches)
    wideQuery.addEventListener('change', update)
    return () => wideQuery.removeEventListener('change', update)
  })

  // First use: three columns on a PC, two on a tablet-sized screen (under 1024px wide), where three are too narrow (step 7.1).
  let columns: CharacterTab[] = $state(loadPref<CharacterTab[]>('columns', window.innerWidth < 1024 ? ['sheet', 'moves'] : ['sheet', 'moves', 'gear']))
  function toggleColumn(tab: CharacterTab) {
    const next = columns.includes(tab) ? columns.filter((c) => c !== tab) : tabs.map((x) => x.id).filter((id) => id === tab || columns.includes(id))
    if (next.length === 0) return
    columns = next
    savePref('columns', columns)
  }
  /** The Notes tab (as a column on a wide screen, added if not shown). */
  function openNotes() {
    if (wide && !columns.includes('notes')) toggleColumn('notes')
    if (!wide) openTab('notes')
  }
  function openTab(tab: CharacterTab) {
    if (session && session.character.lastTab !== tab) session.apply(setLastTab(session.character, tab))
    window.scrollTo(0, 0)
  }

  // The tab shown stays in view in the scrolling bottom bar.
  let bottomBar: HTMLElement | undefined = $state()
  $effect(() => {
    void session?.character.lastTab
    bottomBar?.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    updateFade()
  })
  // A soft fade at the edge where the bar scrolls on (step 10.3): Steading and Story are off-screen on a phone.
  let fadeStart = $state(false)
  let fadeEnd = $state(false)
  function updateFade() {
    if (!bottomBar) return
    const { scrollLeft, clientWidth, scrollWidth } = bottomBar
    fadeStart = scrollLeft > 2
    fadeEnd = scrollLeft + clientWidth < scrollWidth - 2
  }
  /** The playbook under the name in the top bar (step 10.3). */
  const playbookName = $derived.by(() => {
    const playbook = session ? getEntry(session.character.playbookId) : undefined
    return playbook ? textIn(playbook.name, bookLanguage()) : undefined
  })
  const shown: CharacterTab[] = $derived(wide ? columns : session ? [session.character.lastTab] : [])
</script>

<div class="screen" class:wide>
  <TopBar
    title={session ? session.character.name || t('character.unnamed') : ''}
    subtitle={playbookName}
    back
    onhistory={session
      ? (event) => {
          const r = (event.currentTarget as HTMLElement).getBoundingClientRect()
          dice.anchor = { x: r.left + r.width / 2, y: r.bottom + 8, below: true }
          dice.openHistory()
        }
      : undefined}
  >
    {#if siblings.length > 1 && place >= 0}
      <span class="flip">
        <button type="button" aria-label={t('character.previous')} title={t('character.previous')} onclick={() => flip(-1)}>‹</button>
        <span class="count">{place + 1}/{siblings.length}</span>
        <button type="button" aria-label={t('character.next')} title={t('character.next')} onclick={() => flip(1)}>›</button>
      </span>
    {/if}
    {#if wide && session && session.character.creationStep === undefined}
      <nav class="toggles" aria-label={t('tabs.columns')}>
        {#each tabs as tab (tab.id)}
          <button type="button" class:active={columns.includes(tab.id)} aria-pressed={columns.includes(tab.id)} onclick={() => toggleColumn(tab.id)}>{t(`tabs.${tab.id}`)}</button>
        {/each}
      </nav>
    {/if}
  </TopBar>

  {#if missing}
    <p class="message">{t('common.notFound')}</p>
  {:else if session && session.character.creationStep !== undefined}
    {#if session.saveError}<p class="message error">{t('character.saveError')} {session.saveError}</p>{/if}
    <div class="creation"><CreationFlow {session} /></div>
  {:else if session}
    {#if session.saveError}<p class="message error">{t('character.saveError')} {session.saveError}</p>{/if}
    {#if session.character.viewOnly}
      <p class="message view-only">{t('character.viewOnlyHint')} <button type="button" class="secondary" onclick={() => { if (confirm(t('character.makeEditableConfirm'))) void session?.makeEditable() }}>{t('character.makeEditable')}</button></p>
    {/if}
    <div class="columns" style:grid-template-columns={wide ? shown.map((tab) => (tab === 'playbook' ? 'minmax(0, 2fr)' : 'minmax(0, 1fr)')).join(' ') : undefined}>
      {#each shown as tab (tab)}
        <section class="column" class:playbook={tab === 'playbook'} aria-label={t(`tabs.${tab}`)}>
          {#if tab === 'playbook'}
            <PlaybookTab character={session.character} spread={!wide || shown.length === 1} />
          {:else if tab === 'sheet'}
            <SheetTab character={session.character} />
          {:else if tab === 'moves'}
            <MovesTab character={session.character} />
          {:else if tab === 'gear'}
            <GearTab {session} />
          {:else if tab === 'inserts'}
            <InsertsTab {session} spread={!wide || shown.length === 1} />
          {:else if tab === 'notes'}
            {#if notes.scope}<NoteList gm={notes.scope.owner.type === 'gm'} hint={notes.scope.owner.type === 'gm' ? t('notes.gmHint') : t('notes.playerHint')} />{/if}
          {:else if tab === 'steading'}
            <SteadingView campaignId={session.character.campaignId} narrow />
          {:else}
            <StoryTab character={session.character} />
          {/if}
        </section>
      {/each}
    </div>

    <RollPanel character={session.character} {wide} />
    <RollAskDialog />

    {#if !wide}
      <div class="bottom-bar">
      <nav class="bottom-tabs" class:fade-start={fadeStart} class:fade-end={fadeEnd} aria-label={t('tabs.label')} bind:this={bottomBar} onscroll={updateFade}>
        {#each tabs as tab (tab.id)}
          <button type="button" class:active={session.character.lastTab === tab.id} aria-current={session.character.lastTab === tab.id ? 'page' : undefined} onclick={() => openTab(tab.id)}>
            <span class="icon" aria-hidden="true">{tab.icon}</span>
            <span class="tab-label">{t(`tabs.${tab.id}`)}</span>
          </button>
        {/each}
      </nav>
      </div>
    {/if}
  {/if}
</div>

<style>
  .flip {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }
  .flip button {
    font: inherit;
    font-size: var(--font-size-large);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: none;
    color: var(--color-ink);
    width: 2rem;
    height: 2rem;
    cursor: pointer;
  }
  .count {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .screen {
    min-height: 100dvh;
  }
  .message {
    padding: var(--space-4);
  }
  .error {
    color: var(--color-bad);
  }
  /* Another player's sheet from the GM's file (Phase 11.3). */
  .message.view-only {
    margin: 0;
    padding: var(--space-2) var(--space-4);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .view-only button {
    font: inherit;
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    border: 1px solid var(--color-accent);
    cursor: pointer;
  }
  .column {
    padding: var(--space-3) var(--space-4) calc(4.5rem + env(safe-area-inset-bottom));
  }
  /* A 14px gap in the page colour between the columns, each edged by a line, so they read as separate pages (step 10.3). */
  .wide .columns {
    display: grid;
    column-gap: 0.875rem;
  }
  .wide .column {
    min-width: 0;
    padding-bottom: var(--space-6);
    border-inline: 1px solid var(--color-line);
  }
  .wide .column:first-child {
    border-left: none;
  }
  .wide .column:last-child {
    border-right: none;
  }
  .toggles {
    display: flex;
    gap: 2px;
  }
  .toggles button {
    font: inherit;
    font-size: var(--font-size-small);
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    background: var(--color-paper);
    color: var(--color-muted);
    border-radius: var(--radius-small);
    cursor: pointer;
  }
  .toggles button.active {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  .bottom-bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 10;
    background: var(--color-card);
    border-top: 1px solid var(--color-line);
    padding-bottom: env(safe-area-inset-bottom);
  }
  .bottom-tabs {
    /* Eight tabs: the bar scrolls sideways where they don't fit (step 8.5d, decided 2026-12-07, the user). */
    display: flex;
    overflow-x: auto;
    scrollbar-width: none;
    overscroll-behavior-x: contain;
  }
  .bottom-tabs.fade-end {
    mask-image: linear-gradient(to right, #000 calc(100% - 3rem), transparent);
  }
  .bottom-tabs.fade-start {
    mask-image: linear-gradient(to left, #000 calc(100% - 3rem), transparent);
  }
  .bottom-tabs.fade-start.fade-end {
    mask-image: linear-gradient(to right, transparent, #000 3rem, #000 calc(100% - 3rem), transparent);
  }
  .bottom-tabs button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    padding: var(--space-1) 0 var(--space-2);
    border: none;
    background: none;
    color: var(--color-muted);
    font: inherit;
    cursor: pointer;
    flex: 1 0 4.4rem;
    min-width: 4.4rem;
  }
  .bottom-tabs button.active {
    color: var(--color-accent);
    box-shadow: inset 0 3px 0 var(--color-accent);
  }
  .icon {
    font-size: 1.2rem;
    line-height: 1.4;
  }
  .tab-label {
    font-size: 0.65rem;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .creation {
    padding: var(--space-3) var(--space-4);
  }
</style>
