// The app's registration with Google (made 2026-12-09 under the user's own Google account, decided in
// SYNC_CONCEPT.md "Decided"). Both values are public by design: a browser app can't keep a secret, and
// Google ties them to the app's own addresses (https://countonetwo.github.io, http://localhost:5173).

/** OAuth client ID (Web application). */
export const googleClientId = '703283111494-t7oqug35pqco29bt1q4ol65g5gua7nl5.apps.googleusercontent.com'

/** The Google Cloud project number: the Picker's app id (it's the client ID's first part). */
export const googleAppId = googleClientId.split('-')[0]

/** API key for the Picker (made 2026-12-10), restricted to the app's addresses and to the Picker and Drive APIs; public by design. Empty: not set up. */
export const googleApiKey: string = 'AIzaSyDcKHH8G8wf0JT0IoDuFnnUaEc5hKo5vVU'

/**
 * Exactly the scopes on the consent screen (else Google shows its "unverified app" screen): files this
 * app created or that were opened with it, and a hidden app folder. Both are non-sensitive.
 */
export const googleScopes = ['https://www.googleapis.com/auth/drive.file', 'https://www.googleapis.com/auth/drive.appdata']
