// Signing in on Google's own page instead of in a pop-up window (the fallback for phones and
// installed apps, where the pop-up can stay white): the whole app goes to Google, and Google sends
// it back to the app's address with the token after "#". Google only sends it back to an address
// registered as an "Authorized redirect URI" (the app's own address, e.g.
// https://countonetwo.github.io/stonetop-companion/). No secret is involved (implicit token flow).
import { googleClientId, googleScopes } from './googleConfig'

/** Marks a return as ours, and which screen to go back to. */
export const redirectState = 'drive-test'
/** Where the token waits for the test page after the return (this tab only, read once). */
export const redirectTokenKey = 'stonetop-drive-token'

/** The address Google sends the app back to: the app's own start address. */
export const redirectUri = (place: { origin: string; pathname: string } = location): string => `${place.origin}${place.pathname}`

/** Google's sign-in page for this app. */
export function signInPageUrl(place: { origin: string; pathname: string } = location, hint?: string): string {
  const query = new URLSearchParams({
    client_id: googleClientId,
    redirect_uri: redirectUri(place),
    response_type: 'token',
    scope: googleScopes.join(' '),
    include_granted_scopes: 'true',
    state: redirectState,
    prompt: hint ? 'consent' : 'select_account',
    ...(hint ? { login_hint: hint } : {}),
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${query}`
}

export type RedirectResult = { accessToken: string; expiresAt: number; scope: string } | { error: string }

/** Reads Google's answer from the address after "#" (undefined: not a return from Google's page). */
export function readRedirect(hash: string, now = Date.now()): RedirectResult | undefined {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  if (params.get('state') !== redirectState) return undefined
  const error = params.get('error')
  if (error) return { error }
  const accessToken = params.get('access_token')
  if (!accessToken) return { error: 'no-token' }
  return { accessToken, expiresAt: now + Number(params.get('expires_in') ?? 3600) * 1000, scope: params.get('scope') ?? '' }
}
