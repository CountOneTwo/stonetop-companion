<!--
  The campaign screen's Boards tab (step 6.3, GM_SCREEN.md 2–3, decided 2026-12-06, the user): pick a
  board (named boards under named groups), make, rename or delete one; then the board with its bar:
  📌 Pin (opens the finder: an opened entry has "Pin to board"), + Text, + Opponent, + Player,
  ⤳ Connect, zoom and fit all. On a phone the board is a list of its cards and lines. An attachment
  tapped (step 8.5) opens beside the board: a monster with Add to fight, anything with Give to player.
-->
<script lang="ts">
  import { addCard, boardGroups, detach, listOrder, changeCard, removeCard, type Board, type BoardCard } from '../../../core/boards'
  import { getEntry } from '../../../content/library'
  import { textIn } from '../../../core/model'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import Dialog from '../../blocks/Dialog.svelte'
  import type { CharacterSession } from '../../characterSession.svelte'
  import { boards } from '../../boards.svelte'
  import { fight } from '../../fight.svelte'
  import { finder } from '../../finderState.svelte'
  import { notes } from '../../notes.svelte'
  import { noteTitle } from '../../../core/notes'
  import BoardCanvas from './BoardCanvas.svelte'
  import BoardCardView from './BoardCardView.svelte'
  import EntryCard from '../../blocks/EntryCard.svelte'
  import { giving } from '../../giving.svelte'

  /** `fill`: in split view the board takes the column's full height (step 8.5b). */
  let { sessions, wide, fill = false }: { sessions: CharacterSession[]; wide: boolean; fill?: boolean } = $props()
  const board = $derived(boards.current)
  const groups = $derived(boardGroups(boards.all))
  const knownGroups = $derived([...new Set(boards.all.map((b) => b.group).filter(Boolean))])
  const lang = $derived(bookLanguage())
  let canvas: BoardCanvas | undefined = $state()
  let connecting = $state(false)

  // New / rename board.
  let dialogOpen = $state(false)
  let editing: Board | undefined = $state.raw()
  let name = $state('')
  let group = $state('')
  function openDialog(target?: Board) {
    editing = target
    name = target?.name ?? ''
    group = target?.group ?? board?.group ?? ''
    dialogOpen = true
  }
  async function saveDialog() {
    if (!name.trim()) return
    if (editing) await boards.rename(editing.id, name, group)
    else await boards.create(name, group)
  }
  async function deleteBoard() {
    if (!editing || !confirm(t('boards.deleteConfirm', { name: editing.name }))) return
    await boards.remove(editing.id)
    dialogOpen = false
  }

  const add = (card: Parameters<typeof addCard>[1]) => board && boards.update(addCard(board, card, boards.dropAt?.(board)))
  let menu: 'opponent' | 'player' | undefined = $state()
  const opponentName = (o: (typeof fight.opponents)[number]) => `${textIn(o.name, lang)}${o.number ? ` ${o.number}` : ''}`
  const cardName = (card: BoardCard | undefined) => {
    if (!card) return '?'
    if (card.kind === 'text') return card.title || t('boards.untitled')
    if (card.kind === 'entry') {
      const entry = card.ref ? getEntry(card.ref) : undefined
      return entry ? textIn(entry.name, lang) : t('boards.gone')
    }
    if (card.kind === 'opponent') {
      const o = fight.opponents.find((x) => x.id === card.ref)
      return o ? opponentName(o) : t('boards.gone')
    }
    if (card.kind === 'note') {
      const note = notes.get(card.ref)
      return note ? noteTitle(note) : t('boards.gone')
    }
    return sessions.find((s) => s.character.id === card.ref)?.character.name || t('boards.gone')
  }
  // The side view (step 8.5).
  const opened = $derived(boards.opened ? getEntry(boards.opened) : undefined)
  let fightCount = $state(1)
  let added = $state('')
  $effect(() => {
    if (boards.opened) {
      fightCount = 1
      added = ''
    }
  })
  async function addToFight() {
    if (!opened) return
    await fight.add(opened, Math.max(1, Math.min(20, Math.round(fightCount) || 1)))
    added = opened.id
  }
  const onBoard = (kind: string, ref: string) => !!board?.cards.some((c) => c.kind === kind && c.ref === ref)
</script>

<div class="boards-tab" class:fill>
<div class="switcher">
  {#if boards.all.length}
    <select aria-label={t('boards.pick')} value={board?.id} onchange={(event) => boards.select(event.currentTarget.value)}>
      {#each groups as { group: name, boards: list } (name)}
        {#if name}
          <optgroup label={name}>
            {#each list as b (b.id)}<option value={b.id}>{b.name}</option>{/each}
          </optgroup>
        {:else}
          {#each list as b (b.id)}<option value={b.id}>{b.name}</option>{/each}
        {/if}
      {/each}
    </select>
    {#if board}<button type="button" class="quiet" title={t('boards.rename')} aria-label={t('boards.rename')} onclick={() => openDialog(board)}>✎</button>{/if}
  {/if}
  <button type="button" class="secondary" onclick={() => openDialog()}>{t('boards.new')}</button>
</div>

{#if !board}
  <p class="empty">{t('boards.none')}</p>
{:else}
  <div class="bar" role="toolbar" aria-label={t('boards.tools')}>
    <button type="button" onclick={() => (finder.open = true)} title={t('boards.pinHint')}>📌 {t('boards.pin')}</button>
    <button type="button" onclick={() => add({ kind: 'text', title: '', text: '' })}>✎ {t('boards.text')}</button>
    <span class="menu-wrap">
      <button type="button" aria-expanded={menu === 'opponent'} onclick={() => (menu = menu === 'opponent' ? undefined : 'opponent')}>⚔ {t('boards.opponent')}</button>
      {#if menu === 'opponent'}
        <div class="menu" role="menu">
          {#each fight.opponents as o (o.id)}
            <button type="button" role="menuitem" disabled={onBoard('opponent', o.id)} onclick={() => { add({ kind: 'opponent', ref: o.id }); menu = undefined }}>{opponentName(o)}</button>
          {:else}
            <p class="muted">{t('boards.noOpponents')}</p>
          {/each}
        </div>
      {/if}
    </span>
    <span class="menu-wrap">
      <button type="button" aria-expanded={menu === 'player'} onclick={() => (menu = menu === 'player' ? undefined : 'player')}>♥ {t('boards.player')}</button>
      {#if menu === 'player'}
        <div class="menu" role="menu">
          {#each sessions as s (s.character.id)}
            <button type="button" role="menuitem" disabled={onBoard('player', s.character.id)} onclick={() => { add({ kind: 'player', ref: s.character.id }); menu = undefined }}>{s.character.name || t('character.unnamed')}</button>
          {:else}
            <p class="muted">{t('campaign.noPlayers')}</p>
          {/each}
        </div>
      {/if}
    </span>
    {#if wide}
      <span class="spacer"></span>
      <button type="button" class:on={connecting} aria-pressed={connecting} onclick={() => (connecting = !connecting)}>⤳ {t('boards.connect')}</button>
      <button type="button" aria-label={t('boards.zoomOut')} title={t('boards.zoomOut')} onclick={() => canvas?.zoomBy(1 / 1.25)}>−</button>
      <button type="button" aria-label={t('boards.zoomIn')} title={t('boards.zoomIn')} onclick={() => canvas?.zoomBy(1.25)}>+</button>
      <button type="button" onclick={() => canvas?.fit()}>⤢ {t('boards.fit')}</button>
    {/if}
  </div>

  {#snippet side(sheet = false)}
    {#if opened}
      {@const entry = opened}
      <aside class="side" class:sheet aria-label={textIn(entry.name, lang)}>
        <div class="side-bar">
          <span class="muted">{t(`finder.entry.${entry.kind}`)}</span>
          <button type="button" class="quiet" aria-label={t('dice.close')} title={t('dice.close')} onclick={() => (boards.opened = undefined)}>✕</button>
        </div>
        <div class="side-tools">
          {#if entry.kind === 'monster'}
            <form onsubmit={(event) => { event.preventDefault(); addToFight() }}>
              <label>{t('fight.count')} <input type="number" min="1" max="20" bind:value={fightCount} /></label>
              <button type="submit">{t('fight.addToFight')}</button>
              {#if added === entry.id}<span class="muted" role="status">{t('fight.added')}</span>{/if}
            </form>
          {/if}
          {#if entry.kind !== 'playbook'}<button type="button" onclick={() => giving.give(entry)}>⇩ {t('give.button')}</button>{/if}
        </div>
        {#key entry.id}<EntryCard {entry} />{/key}
      </aside>
    {/if}
  {/snippet}

  {#if wide}
    <div class="with-side" class:open={!!opened}>
      <BoardCanvas bind:this={canvas} {board} {sessions} {fill} bind:connecting />
      {@render side()}
    </div>
  {:else}
    <!-- Phones: the side view sits at the bottom of the screen like the dialogs (step 8.6 review). -->
    {@render side(true)}
    <!-- Phones: the board as a list (GM_SCREEN.md, INTERFACE.md B1). -->
    <div class="list">
      {#each listOrder(board.cards) as card (card.id)}
        <BoardCardView {card} boardId={board.id} {sessions} free={false} onchange={(change) => boards.update(changeCard(board, card.id, change))} onremove={() => boards.update(removeCard(board, card.id))} ondetach={(attachment) => boards.update(detach(board, card.id, attachment.id))} />
      {:else}
        <p class="empty">{t('boards.emptyBoard')}</p>
      {/each}
      {#if board.lines.length}
        <ul class="lines">
          {#each board.lines as line (line.id)}
            {@const from = board.cards.find((c) => c.id === line.from)}
            {@const to = board.cards.find((c) => c.id === line.to)}
            <li>{cardName(from)} {line.arrow ? '→' : '—'} {cardName(to)}{line.label ? `: ${line.label}` : ''}</li>
          {/each}
        </ul>
      {/if}
    </div>
  {/if}
{/if}

</div>

<Dialog title={editing ? t('boards.rename') : t('boards.new')} bind:open={dialogOpen} confirmLabel={t('fight.save')} confirmDisabled={!name.trim()} onconfirm={saveDialog}>
  <label class="field">{t('campaign.name')} <input type="text" bind:value={name} placeholder={t('boards.namePlaceholder')} /></label>
  <label class="field">{t('boards.group')} <input type="text" bind:value={group} list="board-groups" placeholder={t('boards.groupPlaceholder')} /></label>
  <datalist id="board-groups">{#each knownGroups as g (g)}<option value={g}></option>{/each}</datalist>
  {#if editing}<button type="button" class="delete" onclick={deleteBoard}>{t('boards.delete')}</button>{/if}
</Dialog>

<style>
  .boards-tab.fill {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .fill .with-side {
    flex: 1;
    min-height: 0;
  }
  .fill .with-side > :global(.viewport) {
    height: 100%;
  }
  .fill .with-side.open {
    grid-template-rows: minmax(0, 1fr);
  }
  .fill .with-side .side {
    height: auto;
    min-height: 0;
  }
  .with-side.open {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(16rem, 24rem);
    gap: var(--space-2);
  }
  .side {
    border: 1px solid var(--color-accent);
    border-radius: var(--radius);
    background: var(--color-card);
    padding: var(--space-2);
    margin-bottom: var(--space-2);
  }
  .side.sheet {
    position: fixed;
    left: var(--space-2);
    right: var(--space-2);
    bottom: var(--space-2);
    max-height: 70vh;
    overflow-y: auto;
    z-index: 30;
    margin: 0;
    box-shadow: 0 -4px 16px rgb(0 0 0 / 0.35);
  }
  .with-side .side {
    height: calc(100vh - 13rem);
    min-height: 26rem;
    overflow-y: auto;
    box-sizing: border-box;
    margin-bottom: 0;
  }
  .side-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .side-tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    margin: var(--space-1) 0 var(--space-2);
    font-size: var(--font-size-small);
  }
  .side-tools form {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }
  .side-tools input {
    width: 3.5rem;
    font: inherit;
  }
  .side-tools button {
    font: inherit;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  .switcher {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    margin-bottom: var(--space-2);
  }
  select {
    font: inherit;
    padding: var(--space-1) var(--space-2);
    min-width: 12rem;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
    margin-bottom: var(--space-2);
  }
  .bar button,
  .menu button {
    font: inherit;
    font-size: var(--font-size-small);
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
  }
  .bar button.on {
    background: var(--color-accent);
    color: var(--color-on-accent);
    border-color: var(--color-accent);
  }
  .spacer {
    flex: 1;
  }
  .menu-wrap {
    position: relative;
  }
  .menu {
    position: absolute;
    top: 100%;
    left: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 12rem;
    max-height: 18rem;
    overflow-y: auto;
    padding: var(--space-1);
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    box-shadow: 0 2px 8px rgb(0 0 0 / 0.3);
  }
  .menu button {
    text-align: left;
    border: none;
  }
  .menu button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .muted,
  .empty {
    color: var(--color-muted);
  }
  .muted {
    margin: var(--space-1);
    font-size: var(--font-size-small);
  }
  .list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .lines {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    padding-left: 1.2rem;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: var(--font-size-small);
    color: var(--color-muted);
    margin-bottom: var(--space-2);
  }
  .field input {
    font: inherit;
    font-size: var(--font-size-normal);
    padding: var(--space-1) var(--space-2);
    color: var(--color-ink);
  }
  .secondary {
    font: inherit;
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    border: 1px solid var(--color-accent);
    cursor: pointer;
  }
  .quiet {
    font: inherit;
    border: none;
    background: none;
    color: var(--color-muted);
    cursor: pointer;
  }
  .delete {
    font: inherit;
    border: 1px solid var(--color-bad);
    color: var(--color-bad);
    background: none;
    border-radius: var(--radius-small);
    padding: var(--space-1) var(--space-3);
    cursor: pointer;
  }
</style>
