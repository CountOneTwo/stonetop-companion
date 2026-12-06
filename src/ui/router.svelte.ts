// Which screen is open, kept in the address after "#" so the phone's back button and reloading work.
// "#/" start screen, "#/playbook/<id>" a playbook to look at, "#/character/<id>" a character.

export type Route =
  | { screen: 'start' }
  | { screen: 'playbook'; playbookId: string }
  | { screen: 'character'; characterId: string }

/** Reads the screen from the address. */
function parse(hash: string): Route {
  const [, screen, ...rest] = hash.replace(/^#/, '').split('/')
  const id = decodeURIComponent(rest.join('/'))
  if (screen === 'playbook' && id) return { screen: 'playbook', playbookId: id }
  if (screen === 'character' && id) return { screen: 'character', characterId: id }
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
  else location.hash = `#/character/${encodeURIComponent(route.characterId)}`
}
