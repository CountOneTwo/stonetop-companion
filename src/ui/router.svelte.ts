// Which screen is open, kept in the address after "#" so the phone's back button and reloading work.
// "#/" start screen, "#/playbook/<id>" a playbook to look at, "#/character/<id>" a character,
// "#/library" your library, "#/library/<id>" one of its entries in the editor (step 5.4),
// "#/campaign/<id>" a campaign you run, opening on its Players overview (step 6.1),
// "#/monster/<id>[/<campaign id>]" making a monster step by step (step 6.5; from a campaign: offers to add it to the fight),
// "#/steading/<id>" the steading of a campaign you play in (step 8.3),
// "#/about" sources and license (step 7.1),
// "#/join/<file id>[/<character id>]" joining a campaign through the GM's players' file (Phase 13).
// "#/drive-test[/<file id>]" the Google Drive test page (prototype, SYNC_CONCEPT.md 5.10 phase 3; not linked).

export type Route =
  | { screen: 'start' }
  | { screen: 'playbook'; playbookId: string }
  | { screen: 'character'; characterId: string }
  | { screen: 'library' }
  | { screen: 'entry'; entryId: string }
  | { screen: 'campaign'; campaignId: string }
  | { screen: 'steading'; campaignId: string }
  | { screen: 'monster'; entryId: string; campaignId?: string }
  | { screen: 'about' }
  /** The books, browsed by category (2026-12-12). */
  | { screen: 'books' }
  | { screen: 'drive-test'; fileId?: string }
  | { screen: 'join'; fileId: string; characterId?: string }

/** Reads the screen from the address. */
function parse(hash: string): Route {
  const [, screen, ...rest] = hash.replace(/^#/, '').split('/')
  if (screen === 'monster' && rest[0]) return { screen: 'monster', entryId: decodeURIComponent(rest[0]), ...(rest[1] ? { campaignId: decodeURIComponent(rest[1]) } : {}) }
  const id = decodeURIComponent(rest.join('/'))
  if (screen === 'playbook' && id) return { screen: 'playbook', playbookId: id }
  if (screen === 'character' && id) return { screen: 'character', characterId: id }
  if (screen === 'campaign' && id) return { screen: 'campaign', campaignId: id }
  if (screen === 'steading' && id) return { screen: 'steading', campaignId: id }
  if (screen === 'about') return { screen: 'about' }
  if (screen === 'books') return { screen: 'books' }
  if (screen === 'join' && id) return { screen: 'join', fileId: id, ...(rest[1] ? { characterId: decodeURIComponent(rest[1]) } : {}) }
  if (screen === 'drive-test') return id ? { screen: 'drive-test', fileId: id } : { screen: 'drive-test' }
  if (screen === 'library') return id ? { screen: 'entry', entryId: id } : { screen: 'library' }
  return { screen: 'start' }
}

/** The open screen. */
export const router = $state<{ route: Route }>({ route: parse(location.hash) })

window.addEventListener('hashchange', () => {
  router.route = parse(location.hash)
  window.scrollTo(0, 0)
})

/** The address of a screen. */
function hashOf(route: Route): string {
  if (route.screen === 'start') return '#/'
  if (route.screen === 'playbook') return `#/playbook/${encodeURIComponent(route.playbookId)}`
  if (route.screen === 'library') return '#/library'
  if (route.screen === 'about') return '#/about'
  if (route.screen === 'books') return '#/books'
  if (route.screen === 'join') return `#/join/${encodeURIComponent(route.fileId)}${route.characterId ? `/${encodeURIComponent(route.characterId)}` : ''}`
  if (route.screen === 'drive-test') return `#/drive-test${route.fileId ? `/${encodeURIComponent(route.fileId)}` : ''}`
  if (route.screen === 'entry') return `#/library/${encodeURIComponent(route.entryId)}`
  if (route.screen === 'monster') return `#/monster/${encodeURIComponent(route.entryId)}${route.campaignId ? `/${encodeURIComponent(route.campaignId)}` : ''}`
  if (route.screen === 'campaign') return `#/campaign/${encodeURIComponent(route.campaignId)}`
  if (route.screen === 'steading') return `#/steading/${encodeURIComponent(route.campaignId)}`
  return `#/character/${encodeURIComponent(route.characterId)}`
}

/** Opens a screen in place of this one (flipping through characters: Back still goes to where you came from). */
export function goInstead(route: Route): void {
  location.replace(hashOf(route))
}

/** Opens a screen (adds it to the browser's history). */
export function go(route: Route): void {
  location.hash = hashOf(route)
}
