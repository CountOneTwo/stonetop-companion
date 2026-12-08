// Starts the app: loads the look (theme) and puts the main component on the page.
import { mount } from 'svelte'
import './theme/theme.css'
import './theme/fonts.css'
import App from './App.svelte'
import { languageState } from './texts/language.svelte'
import { theme } from './ui/theme.svelte'
import { fontMode } from './ui/fontMode.svelte'
import { loadCustomLibrary } from './ui/customLibrary.svelte'

// The page's language, for screen readers and hyphenation.
document.documentElement.lang = languageState.code
// Light or dark, before anything is drawn.
theme.start()
// The font mode (Book, System or Readable), before anything is drawn.
fontMode.start()

// Your library's custom entries first, so every screen can find them (step 5.4).
loadCustomLibrary().then(() => mount(App, { target: document.getElementById('app')! }))
