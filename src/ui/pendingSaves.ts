// Saving what is typed (code review 2026-12-09, finding 2). A text field used to save only when it lost
// focus ("change"), and that never fires when the field disappears (the phone's back button) or the app
// is closed or put in the background. Now typing saves after a short pause, and whatever is still
// waiting is saved when the field goes away and when the page is hidden.

/** Saves that are waiting for a pause in typing: each one, called, saves now. */
const waiting = new Set<() => void>()

/** Saves everything that is waiting, now (the page is being hidden or closed). */
export function flushPendingSaves(): void {
  for (const flush of [...waiting]) flush()
}

/** Whether anything typed is still waiting to be saved. */
export function hasPendingSaves(): boolean {
  return waiting.size > 0
}

/** Keeps a save that is waiting so it isn't lost when the page goes away; call what it returns once it ran. */
export function holdPendingSave(flush: () => void): () => void {
  waiting.add(flush)
  return () => waiting.delete(flush)
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushPendingSaves)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushPendingSaves()
  })
}

/** How long a pause in typing is before it saves. */
export const typingPause = 400

/**
 * A Svelte action for a text field: `use:saveWhileTyping={(text) => …}` saves what is typed after a
 * pause, when the field loses focus, when it goes away and when the page is hidden. The field keeps
 * its `value={…}` from the saved data as before.
 */
export function saveWhileTyping(node: HTMLInputElement | HTMLTextAreaElement, save: (text: string) => void) {
  let current = save
  let timer: ReturnType<typeof setTimeout> | undefined
  let release: (() => void) | undefined
  let lastSaved = node.value
  const flush = () => {
    clearTimeout(timer)
    timer = undefined
    release?.()
    release = undefined
    if (node.value !== lastSaved) {
      lastSaved = node.value
      current(node.value)
    }
  }
  const typed = () => {
    clearTimeout(timer)
    timer = setTimeout(flush, typingPause)
    release ??= holdPendingSave(flush)
  }
  const focused = () => {
    lastSaved = node.value
  }
  node.addEventListener('input', typed)
  node.addEventListener('change', flush)
  node.addEventListener('blur', flush)
  node.addEventListener('focus', focused)
  return {
    update(next: (text: string) => void) {
      current = next
    },
    destroy() {
      flush()
      node.removeEventListener('input', typed)
      node.removeEventListener('change', flush)
      node.removeEventListener('blur', flush)
      node.removeEventListener('focus', focused)
    },
  }
}

/**
 * `saveWhileTyping` for a number field (HP, armor, coins): what is typed saves after a short pause, not
 * only when the field loses focus (which on a phone may be much later: the change didn't reach Drive
 * until the user switched tabs, Phase 12). An empty field (while retyping) saves nothing.
 */
export function saveNumberWhileTyping(node: HTMLInputElement, save: (value: number) => void) {
  const wrap = (next: (value: number) => void) => (text: string) => {
    if (text.trim() !== '' && Number.isFinite(Number(text))) next(Number(text))
  }
  const action = saveWhileTyping(node, wrap(save))
  return {
    update: (next: (value: number) => void) => action.update(wrap(next)),
    destroy: () => action.destroy(),
  }
}
