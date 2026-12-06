// Which screen is open, kept in the address after "#" so the phone's back button and reloading work.
// "#/" start screen, "#/playbook/<id>" a playbook to look at, "#/character/<id>" a character,
// "#/library" your library, "#/library/<id>" one of its entries in the editor (step 5.4).

export type Route =
  | { screen: 'start' }
  | { screen: 'playbook'; playbookId: string }
  | { screen: 'character'; characterId: string }
  | { screen: 'library' }
  | { screen: 'entry'; entryId: string }

/** Reads the screen from the address. */
function parse(hash: string): Route {
  const [, screen, ...rest] = hash.replace(/^#/, '').split('/')
  const id = decodeURIComponent(rest.join('/'))
  if (screen === 'playbook' && id) return { screen: 'playbook', playbookId: id }
  if (screen === 'character' && id) return { screen: 'character', characterId: id }
  if (screen === 'library') return id ? { screen: 'entry', entryId: id } : { screen: 'library' }
  return { screen: 'start' }
}

/** The open screen. */
export const router = $state<{ route: Route }>({ route: parse(location.hash) })

window.addEventListener('hashchange', () => {
  router.route = parse(location.hash)
  window.scrollTo(0, 0)
})

/** Opens a screen (adds it to the browser's history). */
export function go(route: Route): void {
  if (route.screen === 'start') location.hash = '#/'
  else if (route.screen === 'playbook') location.hash = `#/playbook/${encodeURIComponent(route.playbookId)}`
  else if (route.screen === 'library') location.hash = '#/library'
  else if (route.screen === 'entry') location.hash = `#/library/${encodeURIComponent(route.entryId)}`
  else location.hash = `#/character/${encodeURIComponent(route.characterId)}`
}
