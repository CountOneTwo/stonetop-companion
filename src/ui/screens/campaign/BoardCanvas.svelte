<!--
  The free board (step 6.3, GM_SCREEN.md 3, decided 2026-12-05, the user): cards anywhere, moved by
  their bar, resized by their corner; lines between them. Connecting: drag from a dot on a card's
  edge (shown on hover) onto another card, or with ⤳ Connect tap one card, then the other. A tap on a
  line edits it (label, dashed, arrow, delete). Drag the empty board to pan; the wheel (or two
  fingers) zooms; "fit all" shows every card. Attachments (step 8.5): a tap on a chip opens the entry
  beside the board; dragged onto another card it moves there, onto the empty board it becomes a card.
-->
<script lang="ts" module>
  // Each board's pan and zoom, kept while the app is open.
  const views = new Map<string, { x: number; y: number; zoom: number }>()
</script>

<script lang="ts">
  import { saveWhileTyping } from '../../pendingSaves'
  import { onDestroy } from 'svelte'
  import { bounds, changeCard, detach, moveAttachment, changeLine, connect, edgePoint, fitView, removeCard, removeLine, toFront, zoomAt, type Attachment, type Board, type BoardCard } from '../../../core/boards'
  import { t } from '../../../texts/texts'
  import type { CharacterSession } from '../../characterSession.svelte'
  import { boards } from '../../boards.svelte'
  import BoardCardView from './BoardCardView.svelte'
  import { loadPref, savePref } from '../../devicePrefs'

  let { board, sessions, fill = false, connecting = $bindable(false) }: { board: Board; sessions: CharacterSession[]; fill?: boolean; connecting?: boolean } = $props()

  let viewport: HTMLDivElement | undefined = $state()
  let view = $state({ x: 0, y: 0, zoom: 1 })
  let heights: Record<string, number> = $state({})
  /** A card being moved or resized: drawn from here until let go. */
  let draft: { id: string; x?: number; y?: number; width?: number; height?: number } | undefined = $state()
  let connectFrom: string | undefined = $state()
  let rubber: { from: string; x: number; y: number } | undefined = $state()
  let selectedLine: string | undefined = $state()
  /** A chip being dragged off its card: drawn at the pointer (window coordinates in the viewport). */
  let ghost: { label: string; x: number; y: number } | undefined = $state()
  const markerId = `arrow-${Math.random().toString(36).slice(2)}`

  // A board opens where it was left (pan and zoom remembered per board on this device, step 10.4);
  // the first time, at full size when its cards fit the column, else fitted to it.
  let shownId = ''
  $effect(() => {
    if (board.id === shownId) return
    shownId = board.id
    selectedLine = undefined
    connectFrom = undefined
    const saved = views.get(board.id) ?? loadPref<{ x: number; y: number; zoom: number } | undefined>(`board-view/${board.id}`, undefined)
    if (saved) view = { ...saved }
    else requestAnimationFrame(() => fitIfNeeded())
  })
  let saveTimer: ReturnType<typeof setTimeout> | undefined
  $effect(() => {
    const now = { ...view }
    const id = board.id
    views.set(id, now)
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => savePref(`board-view/${id}`, now), 400)
  })
  onDestroy(() => clearTimeout(saveTimer))
  $effect(() => {
    if (!connecting) connectFrom = undefined
  })

  const save = (next: Board) => boards.update(next)
  const placed = (card: BoardCard): BoardCard => (draft?.id === card.id ? { ...card, ...draft } : card)
  const rectOf = (card: BoardCard) => {
    const c = placed(card)
    return { x: c.x, y: c.y, width: c.width, height: heights[c.id] ?? 60 }
  }

  /** A point of the window → a point on the board. */
  function toBoard(clientX: number, clientY: number) {
    const r = viewport!.getBoundingClientRect()
    return { x: (clientX - r.left - view.x) / view.zoom, y: (clientY - r.top - view.y) / view.zoom }
  }

  export function fit() {
    if (!viewport) return
    const box = bounds(board.cards.map(rectOf))
    view = box ? fitView(box, viewport.clientWidth, viewport.clientHeight) : { x: 0, y: 0, zoom: 1 }
  }
  /** At full size when every card fits the column, else fitted (step 10.4). */
  function fitIfNeeded() {
    if (!viewport) return
    const box = bounds(board.cards.map(rectOf))
    const margin = 24
    if (box && box.width + 2 * margin <= viewport.clientWidth && box.height + 2 * margin <= viewport.clientHeight) view = { x: margin - box.x, y: margin - box.y, zoom: 1 }
    else fit()
  }
  export function zoomBy(factor: number) {
    if (!viewport) return
    view = zoomAt(view, factor, { x: viewport.clientWidth / 2, y: viewport.clientHeight / 2 })
  }

  // New cards (pinned from the finder, added from the bar) go to the middle of what is in view.
  boards.dropAt = (target) => {
    if (target.id !== board.id || !viewport) return undefined
    const middle = toBoard(viewport.getBoundingClientRect().left + viewport.clientWidth / 2, viewport.getBoundingClientRect().top + viewport.clientHeight / 3)
    const step = (board.cards.length % 6) * 18
    return { x: middle.x - 140 + step, y: middle.y + step }
  }
  onDestroy(() => (boards.dropAt = undefined))

  type Gesture =
    | { kind: 'move'; id: string; start: { x: number; y: number }; from: { x: number; y: number }; moved: boolean }
    | { kind: 'resize'; id: string; start: { x: number; y: number }; from: { width: number; height: number } }
    | { kind: 'pan'; start: { x: number; y: number }; from: { x: number; y: number } }
    | { kind: 'connect'; from: string }
    | { kind: 'chip'; cardId: string; attachment: Attachment; start: { x: number; y: number }; moved: boolean; label: string }
  let gesture: Gesture | undefined
  // Fingers on the empty board, for pinching.
  const fingers = new Map<number, { x: number; y: number }>()
  let pinch: { distance: number; view: { x: number; y: number; zoom: number } } | undefined

  function grab(event: PointerEvent, card: BoardCard) {
    if (event.button > 0 || connecting) return
    event.preventDefault()
    save(toFront(board, card.id))
    gesture = { kind: 'move', id: card.id, start: { x: event.clientX, y: event.clientY }, from: { x: card.x, y: card.y }, moved: false }
  }
  function resize(event: PointerEvent, card: BoardCard) {
    if (event.button > 0) return
    event.preventDefault()
    event.stopPropagation()
    gesture = { kind: 'resize', id: card.id, start: { x: event.clientX, y: event.clientY }, from: { width: card.width, height: card.height ?? heights[card.id] ?? 200 } }
  }
  function startConnect(event: PointerEvent, card: BoardCard) {
    event.preventDefault()
    event.stopPropagation()
    gesture = { kind: 'connect', from: card.id }
    rubber = { from: card.id, ...toBoard(event.clientX, event.clientY) }
  }
  function grabChip(event: PointerEvent, card: BoardCard, attachment: Attachment) {
    if (event.button > 0 || connecting) return
    event.preventDefault()
    const label = (event.currentTarget as HTMLElement).textContent?.trim() ?? ''
    gesture = { kind: 'chip', cardId: card.id, attachment, start: { x: event.clientX, y: event.clientY }, moved: false, label }
  }
  function backgroundDown(event: PointerEvent) {
    if (event.target !== viewport && !(event.target as Element).classList?.contains('layer')) return
    selectedLine = undefined
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()]
      pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), view: { ...view } }
      gesture = undefined
      return
    }
    gesture = { kind: 'pan', start: { x: event.clientX, y: event.clientY }, from: { x: view.x, y: view.y } }
  }

  function onpointermove(event: PointerEvent) {
    if (fingers.has(event.pointerId)) fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pinch && fingers.size === 2 && viewport) {
      const [a, b] = [...fingers.values()]
      const r = viewport.getBoundingClientRect()
      view = zoomAt(pinch.view, Math.hypot(a.x - b.x, a.y - b.y) / pinch.distance, { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top })
      return
    }
    if (!gesture) return
    if (gesture.kind === 'pan') {
      view = { ...view, x: gesture.from.x + event.clientX - gesture.start.x, y: gesture.from.y + event.clientY - gesture.start.y }
    } else if (gesture.kind === 'move') {
      const dx = (event.clientX - gesture.start.x) / view.zoom
      const dy = (event.clientY - gesture.start.y) / view.zoom
      if (Math.abs(dx) + Math.abs(dy) > 3) gesture.moved = true
      if (gesture.moved) draft = { id: gesture.id, x: Math.round(gesture.from.x + dx), y: Math.round(gesture.from.y + dy) }
    } else if (gesture.kind === 'resize') {
      draft = {
        id: gesture.id,
        width: Math.max(200, Math.round(gesture.from.width + (event.clientX - gesture.start.x) / view.zoom)),
        height: Math.max(80, Math.round(gesture.from.height + (event.clientY - gesture.start.y) / view.zoom)),
      }
    } else if (gesture.kind === 'chip') {
      if (Math.abs(event.clientX - gesture.start.x) + Math.abs(event.clientY - gesture.start.y) > 5) gesture.moved = true
      if (gesture.moved && viewport) {
        const r = viewport.getBoundingClientRect()
        ghost = { label: gesture.label, x: event.clientX - r.left, y: event.clientY - r.top }
      }
    } else if (gesture.kind === 'connect' && rubber) {
      rubber = { ...rubber, ...toBoard(event.clientX, event.clientY) }
    }
  }
  function onpointerup(event: PointerEvent) {
    fingers.delete(event.pointerId)
    if (fingers.size < 2) pinch = undefined
    const done = gesture
    gesture = undefined
    if (done?.kind === 'chip') {
      ghost = undefined
      if (!done.moved) {
        boards.opened = done.attachment.entryId
        return
      }
      const under = document.elementFromPoint(event.clientX, event.clientY) as Element | null
      const target = under?.closest('[data-card]')?.getAttribute('data-card')
      if (target) save(moveAttachment(board, done.cardId, done.attachment.id, { cardId: target }))
      else if (viewport?.contains(under)) {
        const at = toBoard(event.clientX, event.clientY)
        save(moveAttachment(board, done.cardId, done.attachment.id, { x: at.x - 40, y: at.y - 16 }))
      }
    } else if (done?.kind === 'connect') {
      const target = (document.elementFromPoint(event.clientX, event.clientY) as Element | null)?.closest('[data-card]')?.getAttribute('data-card')
      rubber = undefined
      if (target) save(connect(board, done.from, target))
    } else if ((done?.kind === 'move' || done?.kind === 'resize') && draft) {
      const { id, ...change } = draft
      draft = undefined
      save(changeCard(board, id, change))
    }
  }

  // ⤳ Connect: tap one card, then the other.
  function tapToConnect(event: PointerEvent, card: BoardCard) {
    if (!connecting) return
    event.preventDefault()
    event.stopPropagation()
    if (!connectFrom) connectFrom = card.id
    else {
      save(connect(board, connectFrom, card.id))
      connectFrom = undefined
    }
  }

  // The wheel zooms around the cursor (inside a card that scrolls, only with Ctrl).
  $effect(() => {
    if (!viewport) return
    const element = viewport
    const wheel = (event: WheelEvent) => {
      const inCard = (event.target as Element).closest('.place')
      if (inCard && !event.ctrlKey) return
      event.preventDefault()
      const r = element.getBoundingClientRect()
      view = zoomAt(view, event.deltaY < 0 ? 1.1 : 1 / 1.1, { x: event.clientX - r.left, y: event.clientY - r.top })
    }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => element.removeEventListener('wheel', wheel)
  })

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return
    if (selectedLine) selectedLine = undefined
    else if (connecting) connecting = false
  }

  const lineEnds = (from: BoardCard, to: BoardCard) => {
    const a = rectOf(from)
    const b = rectOf(to)
    return { start: edgePoint(a, b), end: edgePoint(b, a) }
  }
  const selected = $derived(board.lines.find((l) => l.id === selectedLine))
  const editorAt = $derived.by(() => {
    if (!selected) return undefined
    const from = board.cards.find((c) => c.id === selected.from)
    const to = board.cards.find((c) => c.id === selected.to)
    if (!from || !to) return undefined
    const { start, end } = lineEnds(from, to)
    return { x: ((start.x + end.x) / 2) * view.zoom + view.x, y: ((start.y + end.y) / 2) * view.zoom + view.y }
  })
</script>

<svelte:window {onpointermove} {onpointerup} onpointercancel={onpointerup} {onkeydown} />

<div class="viewport" class:connecting class:fill bind:this={viewport} onpointerdown={backgroundDown} role="application" aria-label={board.name}>
  <div class="layer" style:transform={`translate(${view.x}px, ${view.y}px) scale(${view.zoom})`}>
    <svg class="lines" width="1" height="1" aria-hidden="true">
      <defs>
        <marker id={markerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-ink)" />
        </marker>
      </defs>
      {#each board.lines as line (line.id)}
        {@const from = board.cards.find((c) => c.id === line.from)}
        {@const to = board.cards.find((c) => c.id === line.to)}
        {#if from && to}
          {@const { start, end } = lineEnds(from, to)}
          <g class="line" class:on={line.id === selectedLine}>
            <line class="hit" x1={start.x} y1={start.y} x2={end.x} y2={end.y} onpointerdown={(event) => event.stopPropagation()} onclick={() => (selectedLine = line.id)} onkeydown={(event) => event.key === 'Enter' && (selectedLine = line.id)} role="button" tabindex="-1" aria-label={line.label || t('boards.line')} />
            <line class="seen" x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke-dasharray={line.dashed ? '8 6' : undefined} marker-end={line.arrow ? `url(#${markerId})` : undefined} />
            {#if line.label}<text x={(start.x + end.x) / 2} y={(start.y + end.y) / 2 - 6} text-anchor="middle">{line.label}</text>{/if}
          </g>
        {/if}
      {/each}
      {#if rubber}
        {@const band = rubber}
        {@const from = board.cards.find((c) => c.id === band.from)}
        {#if from}
          {@const r = rectOf(from)}
          <line class="rubber" x1={r.x + r.width / 2} y1={r.y + r.height / 2} x2={band.x} y2={band.y} />
        {/if}
      {/if}
    </svg>

    {#each board.cards as card (card.id)}
      {@const c = placed(card)}
      <div class="place" class:picked={connectFrom === card.id} data-card={card.id} style:left={`${c.x}px`} style:top={`${c.y}px`} style:width={`${c.width}px`} bind:offsetHeight={heights[card.id]} onpointerdowncapture={(event) => tapToConnect(event, card)} role="group">
        <BoardCardView
          card={c}
          boardId={board.id}
          {sessions}
          onchange={(change) => save(changeCard(board, card.id, change))}
          onremove={() => save(removeCard(board, card.id))}
          ongrab={(event) => grab(event, card)}
          onresize={(event) => resize(event, card)}
          onchip={(event, attachment) => grabChip(event, card, attachment)}
          ondetach={(attachment) => save(detach(board, card.id, attachment.id))}
        />
        {#if !connecting}
          {#each ['top', 'right', 'bottom', 'left'] as side (side)}
            <span class="dot {side}" onpointerdown={(event) => startConnect(event, card)} title={t('boards.dragToConnect')} role="presentation"></span>
          {/each}
        {/if}
      </div>
    {/each}
  </div>

  {#if ghost}<span class="ghost" style:left={`${ghost.x}px`} style:top={`${ghost.y}px`}>{ghost.label}</span>{/if}
  {#if !board.cards.length}<p class="empty">{t('boards.emptyBoard')}</p>{/if}
  {#if connecting}<p class="hint" role="status">{connectFrom ? t('boards.connectSecond') : t('boards.connectFirst')}</p>{/if}

  {#if selected && editorAt}
    <div class="line-editor" style:left={`${editorAt.x}px`} style:top={`${editorAt.y}px`} onpointerdown={(event) => event.stopPropagation()} role="dialog" tabindex="-1" aria-label={t('boards.line')}>
      <input type="text" value={selected.label ?? ''} placeholder={t('boards.lineLabel')} aria-label={t('boards.lineLabel')} use:saveWhileTyping={(label) => save(changeLine(board, selected.id, { label: label.trim() || undefined }))} />
      <label><input type="checkbox" checked={!!selected.dashed} onchange={(event) => save(changeLine(board, selected.id, { dashed: event.currentTarget.checked || undefined }))} /> {t('boards.dashed')}</label>
      <label><input type="checkbox" checked={!!selected.arrow} onchange={(event) => save(changeLine(board, selected.id, { arrow: event.currentTarget.checked || undefined }))} /> {t('boards.arrow')}</label>
      <button
        type="button"
        class="delete"
        onclick={() => {
          save(removeLine(board, selected.id))
          selectedLine = undefined
        }}>{t('boards.deleteLine')}</button
      >
      <button type="button" class="close" aria-label={t('dice.close')} onclick={() => (selectedLine = undefined)}>✕</button>
    </div>
  {/if}
</div>

<style>
  .viewport {
    position: relative;
    overflow: hidden;
    height: calc(100vh - 13rem);
    min-height: 26rem;
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    background-color: var(--color-paper);
    background-image: radial-gradient(var(--color-line) 1px, transparent 1px);
    background-size: 24px 24px;
    touch-action: none;
    cursor: grab;
  }
  .viewport.fill {
    height: 100%;
    min-height: 0;
  }
  .viewport.connecting {
    cursor: crosshair;
  }
  .layer {
    position: absolute;
    left: 0;
    top: 0;
    transform-origin: 0 0;
  }
  .lines {
    position: absolute;
    left: 0;
    top: 0;
    overflow: visible;
  }
  .line .hit {
    stroke: transparent;
    stroke-width: 20;
    cursor: pointer;
    pointer-events: stroke;
  }
  .line .seen {
    stroke: var(--color-ink);
    stroke-width: 2;
    pointer-events: none;
  }
  .line.on .seen {
    stroke: var(--color-accent);
    stroke-width: 3;
  }
  .line text {
    fill: var(--color-ink);
    font-size: 14px;
    paint-order: stroke;
    stroke: var(--color-paper);
    stroke-width: 4px;
    pointer-events: none;
  }
  .rubber {
    stroke: var(--color-accent);
    stroke-width: 2;
    stroke-dasharray: 4 4;
  }
  .place {
    position: absolute;
    cursor: default;
  }
  .place.picked :global(.card) {
    outline: 3px solid var(--color-accent);
  }
  .connecting .place :global(*) {
    cursor: crosshair;
  }
  .dot {
    position: absolute;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--color-accent);
    border: 2px solid var(--color-paper);
    opacity: 0;
    cursor: crosshair;
    touch-action: none;
    transition: opacity 0.1s;
  }
  .place:hover .dot {
    opacity: 1;
  }
  .dot.top {
    top: -7px;
    left: calc(50% - 7px);
  }
  .dot.bottom {
    bottom: -7px;
    left: calc(50% - 7px);
  }
  .dot.left {
    left: -7px;
    top: calc(50% - 7px);
  }
  .dot.right {
    right: -7px;
    top: calc(50% - 7px);
  }
  .ghost {
    position: absolute;
    transform: translate(-50%, -50%);
    padding: 1px var(--space-2);
    border: 1px solid var(--color-accent);
    border-radius: 999px;
    background: var(--color-card);
    font-size: var(--font-size-small);
    pointer-events: none;
    box-shadow: 0 2px 8px rgb(0 0 0 / 0.3);
    z-index: 6;
    white-space: nowrap;
  }
  .empty,
  .hint {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    margin: 0;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-muted);
    pointer-events: none;
    text-align: center;
  }
  .empty {
    top: 40%;
  }
  .hint {
    top: var(--space-2);
    color: var(--color-accent);
    font-weight: 600;
  }
  .line-editor {
    position: absolute;
    transform: translate(-50%, 8px);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2);
    background: var(--color-card);
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    box-shadow: 0 2px 8px rgb(0 0 0 / 0.3);
    z-index: 5;
    font-size: var(--font-size-small);
    cursor: default;
  }
  .line-editor input[type='text'] {
    font: inherit;
    padding: var(--space-1);
    width: 10rem;
  }
  .line-editor button {
    font: inherit;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
    padding: 2px var(--space-2);
  }
  .line-editor .delete {
    color: var(--color-bad);
    border-color: var(--color-bad);
  }
</style>
