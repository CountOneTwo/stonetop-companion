<!--
  One card on a GM board (step 6.3, GM_SCREEN.md 2–3, decided 2026-12-06, the user): a pinned entry
  (collapsed: its name and key numbers; open: the full text), a text card of your own, one of the
  fight's opponents or a player (live: the same card as on the Overview). The bar on top moves it
  (on the free board), ▸/▾ folds it, ✕ takes it off the board; the corner resizes it.
  A pinned place (step 8.6) keeps its picks on the card, and offers what it mentions (monsters, arcana)
  as dashed chips under the attachments: one tap attaches it (core/places.ts attachSuggestions).
-->
<script lang="ts">
  import { saveWhileTyping } from '../../pendingSaves'
  import { giving } from '../../giving.svelte'
  import { finder } from '../../finderState.svelte'
  import { boards } from '../../boards.svelte'
  import type { Attachment } from '../../../core/boards'
  import { notes } from '../../notes.svelte'
  import { linkKey, noteTitle } from '../../../core/notes'
  import RailCard from '../../blocks/RailCard.svelte'
  import type { BoardCard } from '../../../core/boards'
  import { textIn, type StatsBlock } from '../../../core/model'
  import { attackDice, changeOpponent, copyOpponent } from '../../../core/opponents'
  import { overviewOf } from '../../../core/overview'
  import { steadings } from '../../steadings.svelte'
  import { rollValue } from '../../../core/steading'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import EntryCard from '../../blocks/EntryCard.svelte'
  import type { CharacterSession } from '../../characterSession.svelte'
  import { fight } from '../../fight.svelte'
  import OpponentCard from './OpponentCard.svelte'
  import PlayerCard from './PlayerCard.svelte'
  import { attachSuggestions, isTabled } from '../../../core/places'
  import MoreMenu, { type MoreAction } from '../../blocks/MoreMenu.svelte'

  let {
    card,
    boardId,
    sessions,
    free = true,
    onchange,
    onremove,
    ongrab,
    onresize,
    onchip,
    ondetach,
  }: {
    card: BoardCard
    /** The board it is on (notes link to a card on a board). */
    boardId: string
    sessions: CharacterSession[]
    /** On the free board (moved and resized), or in the phone's list. */
    free?: boolean
    onchange: (change: Partial<Omit<BoardCard, 'id' | 'kind'>>) => void
    onremove: () => void
    ongrab?: (event: PointerEvent) => void
    onresize?: (event: PointerEvent) => void
    /** A press on an attachment's chip (the free board drags it); without it a tap opens the entry. */
    onchip?: (event: PointerEvent, attachment: Attachment) => void
    ondetach: (attachment: Attachment) => void
  } = $props()

  const chips = $derived((card.attachments ?? []).map((a) => ({ attachment: a, entry: getEntry(a.entryId) })))
  const chipIcon = (kind: string | undefined) => ({ monster: '⚔', item: '⚒', arcanum: '✶', place: '⌂' })[kind ?? ''] ?? '📄'
  function attachHere() {
    finder.attachTo = { boardId, cardId: card.id, title }
    finder.open = true
  }

  const lang = $derived(bookLanguage())
  const entry = $derived(card.kind === 'entry' && card.ref ? getEntry(card.ref) : undefined)
  const opponent = $derived(card.kind === 'opponent' ? fight.opponents.find((o) => o.id === card.ref) : undefined)
  const session = $derived(card.kind === 'player' ? sessions.find((s) => s.character.id === card.ref) : undefined)
  const note = $derived(card.kind === 'note' ? notes.get(card.ref) : undefined)
  const gone = $derived((card.kind === 'entry' && !entry) || (card.kind === 'opponent' && !opponent) || (card.kind === 'player' && !session) || (card.kind === 'note' && !note))

  const title = $derived.by(() => {
    if (entry) return textIn(entry.name, lang)
    if (opponent) return `${textIn(opponent.name, lang)}${opponent.number ? ` ${opponent.number}` : ''}`
    if (session) return session.character.name || t('character.unnamed')
    if (note) return noteTitle(note)
    if (card.kind === 'text') return card.title || t('boards.untitled')
    return t('boards.gone')
  })
  const cardActions: MoreAction[] = $derived([
    ...(!gone ? [{ icon: '📎', label: t('boards.attach'), onclick: attachHere }] : []),
    ...(entry ? [{ icon: '⇩', label: t('give.button'), onclick: () => entry && giving.give(entry) }] : []),
    { icon: '✕', label: t('boards.unpinShort'), onclick: onremove, danger: true },
  ])
  const icon = $derived({ entry: '📌', text: '✎', opponent: '⚔', player: '♥', note: '🗒' }[card.kind])

  /** A monster's key numbers for the folded card: HP, armor, damage. */
  const numbers = $derived.by(() => {
    const stats = entry?.blocks.find((b): b is StatsBlock => b.type === 'stats')
    if (!entry || !stats) return entry ? t(`finder.entry.${entry.kind}`) : ''
    const parts = [stats.baseHp !== undefined ? `HP ${stats.baseHp}` : '', stats.armor !== undefined ? `${t('sheet.armor')} ${stats.armor}` : '', ...(stats.damage ?? []).map((d) => `${d.label ? `${textIn(d.label, lang)} ` : ''}${attackDice(d)}`)]
    return parts.filter(Boolean).join(' · ')
  })
  const sized = $derived(free && card.height !== undefined && !card.collapsed)
  /** What a pinned place mentions and isn't attached yet (shown while the card is open). */
  /** Many mentions (the Steplands name 17): the first six, then "+11 more". */
  let allSuggested = $state(false)
  const suggested = $derived(entry && !card.collapsed ? attachSuggestions(entry, (card.attachments ?? []).map((a) => a.entryId), (id) => !!getEntry(id)).map((id) => getEntry(id)!) : [])
</script>

<div class="card" class:gone class:sized class:capped={free && !card.collapsed && card.height === undefined} style:height={sized ? `${card.height}px` : undefined}>
  <div class="bar" class:grab={free} onpointerdown={(event) => free && ongrab?.(event)} role="presentation">
    <span class="icon" aria-hidden="true">{icon}</span>
    <span class="title">{title}</span>
    <button type="button" class="tool" aria-expanded={!card.collapsed} aria-label={card.collapsed ? t('boards.open') : t('boards.fold')} title={card.collapsed ? t('boards.open') : t('boards.fold')} onpointerdown={(event) => event.stopPropagation()} onclick={() => onchange({ collapsed: !card.collapsed })}>{card.collapsed ? '▸' : '▾'}</button>
    <!-- 📎 ⇩ ✕ behind ⋯ (step 10.4, decided 2026-12-09): ▾, the title and the note strip stay. -->
    <span class="more" onpointerdown={(event) => event.stopPropagation()} role="presentation"><MoreMenu compact label={t('boards.cardActions', { name: title })} actions={cardActions} /></span>
  </div>

  <div class="body">
    <RailCard noteKey={linkKey({ kind: 'card', boardId, cardId: card.id })} also={entry ? [entry.id] : opponent?.entryId ? [opponent.entryId] : session ? [linkKey({ kind: 'character', id: session.character.id })] : []} report={entry}>
    {#if gone}
      <p class="muted">{t('boards.gone')}</p>
    {:else if card.kind === 'text'}
      {#if card.collapsed}
        {#if card.text}<p class="muted one">{card.text}</p>{/if}
      {:else}
        <input class="text-title" type="text" value={card.title ?? ''} placeholder={t('boards.textTitle')} aria-label={t('boards.textTitle')} use:saveWhileTyping={(title) => onchange({ title })} />
        <textarea rows="4" value={card.text ?? ''} placeholder={t('boards.textBody')} aria-label={t('boards.textBody')} use:saveWhileTyping={(text) => onchange({ text })}></textarea>
      {/if}
    {:else if entry}
      {#if card.collapsed}
        <p class="muted">{numbers}</p>
      {:else}
        <EntryCard {entry} picks={isTabled(entry) ? (card.picks ?? {}) : undefined} onpicks={isTabled(entry) ? (picks) => onchange({ picks }) : undefined} />
      {/if}
    {:else if opponent}
      {#if card.collapsed}
        <p class="muted">HP {opponent.hp}{opponent.maximumHp !== undefined ? `/${opponent.maximumHp}` : ''} · {t('sheet.armor')} {opponent.armor}</p>
      {:else}
        <OpponentCard
          {opponent}
          onchange={(change) => fight.set(changeOpponent(fight.opponents, opponent.id, change))}
          onremove={() => fight.set(fight.opponents.filter((o) => o.id !== opponent.id))}
          oncopy={() => fight.set(copyOpponent(fight.opponents, opponent.id))}
          onsetup={(next) => fight.set(fight.opponents.map((o) => (o.id === next.id ? next : o)))}
        />
      {/if}
    {:else if note}
      {#if card.collapsed}
        {#if note.text.trim()}<p class="muted one">{note.text.trim().split('\n')[0]}</p>{/if}
      {:else}
        <p class="note-date muted">{note.sessionDate}</p>
        <p class="note-text">{note.text}</p>
      {/if}
    {:else if session}
      {#if card.collapsed}
        {@const kept = steadings.current[session.character.campaignId]}
        {@const view = overviewOf(session.character, getEntry, undefined, kept ? rollValue(kept, 'Prosperity').value : undefined)}
        <p class="muted">{view.playbook ? textIn(view.playbook.name, lang) : ''}{view.hp ? ` · HP ${view.hp.value}${view.hp.maximum ? `/${view.hp.maximum}` : ''}` : ''}{view.armor !== undefined ? ` · ${t('sheet.armor')} ${view.armor}` : ''}</p>
      {:else}
        <PlayerCard {session} />
      {/if}
    {/if}
    </RailCard>
  </div>
  {#if chips.length}
    <div class="chips">
      {#each chips as { attachment, entry: attached } (attachment.id)}
        {@const name = attached ? textIn(attached.name, lang) : t('boards.gone')}
        <span class="chip" class:gone={!attached}>
          <button
            type="button"
            class="open"
            title={t('boards.chipHint')}
            onpointerdown={(event) => { if (onchip) { event.stopPropagation(); onchip(event, attachment) } }}
            onclick={() => { if (!onchip && attached) boards.opened = attached.id }}
            onkeydown={(event) => { if (event.key === 'Enter' && attached) boards.opened = attached.id }}><span aria-hidden="true">{chipIcon(attached?.kind)}</span> {name}</button
          >
          <button type="button" class="x" aria-label={t('boards.detach', { name })} title={t('boards.detach', { name })} onpointerdown={(event) => event.stopPropagation()} onclick={() => ondetach(attachment)}>×</button>
        </span>
      {/each}
    </div>
  {/if}
  {#if suggested.length}
    <div class="chips suggestions" aria-label={t('boards.suggestions')}>
      <span class="muted">{t('boards.suggestions')}</span>
      {#each allSuggested ? suggested : suggested.slice(0, 6) as mention (mention.id)}
        {@const name = textIn(mention.name, lang)}
        <span class="chip suggest">
          <button type="button" class="open" title={t('boards.suggestAttach', { name })} onpointerdown={(event) => event.stopPropagation()} onclick={() => boards.attach(boardId, card.id, mention.id)}>+ <span aria-hidden="true">{chipIcon(mention.kind)}</span> {name}</button>
        </span>
      {/each}
      {#if !allSuggested && suggested.length > 6}<button type="button" class="more" onpointerdown={(event) => event.stopPropagation()} onclick={() => (allSuggested = true)}>{t('boards.suggestMore', { count: suggested.length - 6 })}</button>{/if}
    </div>
  {/if}
  {#if sized || (free && !card.collapsed)}
    <span class="resize" onpointerdown={(event) => onresize?.(event)} role="presentation" title={t('boards.resize')}></span>
  {/if}
</div>

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    padding: var(--space-1) var(--space-2);
    border-top: 1px dashed var(--color-line);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    border: 1px solid var(--color-accent);
    border-radius: 999px;
    background: var(--color-paper);
    font-size: var(--font-size-small);
    max-width: 100%;
  }
  .chip.gone {
    opacity: 0.6;
  }
  .suggestions {
    align-items: center;
  }
  .chip.suggest {
    border-style: dashed;
    border-color: var(--color-line);
    opacity: 0.8;
  }
  .chip.suggest .open {
    padding-right: var(--space-2);
  }
  .more {
    font: inherit;
    font-size: var(--font-size-small);
    border: none;
    background: none;
    color: var(--color-accent);
    text-decoration: underline;
    cursor: pointer;
  }
  .chip button {
    font: inherit;
    border: none;
    background: none;
    color: var(--color-ink);
    cursor: pointer;
    padding: 1px var(--space-1);
  }
  .chip .open {
    padding-left: var(--space-2);
    touch-action: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chip .x {
    color: var(--color-muted);
    padding-right: var(--space-2);
  }
  .card {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    box-shadow: 0 2px 6px rgb(0 0 0 / 0.25);
    display: flex;
    flex-direction: column;
    position: relative;
    min-height: 2.5rem;
  }
  .note-text {
    white-space: pre-wrap;
    margin: 0;
  }
  .note-date {
    margin: 0 0 var(--space-1);
    font-size: var(--font-size-small);
  }
  .card.gone {
    opacity: 0.6;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-1) var(--space-2);
    border-bottom: 1px solid var(--color-line);
    background: var(--color-paper);
    border-radius: var(--radius) var(--radius) 0 0;
    touch-action: none;
    user-select: none;
  }
  .bar.grab {
    cursor: grab;
  }
  .title {
    flex: 1;
    font-weight: 700;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .icon {
    font-size: var(--font-size-small);
  }
  .tool {
    border: none;
    background: none;
    font: inherit;
    color: var(--color-muted);
    cursor: pointer;
    padding: 0 var(--space-1);
  }
  .body {
    padding: var(--space-2);
    min-height: 0;
  }
  /* An open card on the free board scrolls past this height until resized (decided 2026-12-06). */
  .capped {
    max-height: 26rem;
  }
  .capped .body,
  .sized .body {
    overflow: auto;
    flex: 1;
  }
  .muted {
    margin: 0;
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .one {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .text-title,
  textarea {
    font: inherit;
    width: 100%;
    box-sizing: border-box;
    padding: var(--space-1) var(--space-2);
    color: var(--color-ink);
    background: var(--color-paper);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
  }
  .text-title {
    font-weight: 700;
    margin-bottom: var(--space-1);
  }
  textarea {
    resize: vertical;
  }
  .resize {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 14px;
    height: 14px;
    cursor: nwse-resize;
    touch-action: none;
    background: linear-gradient(135deg, transparent 50%, var(--color-muted) 50%, var(--color-muted) 60%, transparent 60%, transparent 75%, var(--color-muted) 75%, var(--color-muted) 85%, transparent 85%);
    border-radius: 0 0 var(--radius) 0;
  }
</style>
