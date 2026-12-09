// Runs first when the app starts (main.ts): if Google's sign-in page just sent the app back with a
// token after "#", the token is put aside for the Drive test page (this tab only) and the address
// becomes the test page's, so the token never stays in the address or the history.
import { readRedirect, redirectTokenKey } from './redirectSignIn'

const result = readRedirect(location.hash)
if (result) {
  sessionStorage.setItem(redirectTokenKey, JSON.stringify(result))
  history.replaceState(null, '', `${location.pathname}#/drive-test`)
}
