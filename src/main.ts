// Starts the app: loads the look (theme) and puts the main component on the page.
import { mount } from 'svelte'
import './theme/theme.css'
import App from './App.svelte'
import { languageState } from './texts/language.svelte'

// The page's language, for screen readers and hyphenation.
document.documentElement.lang = languageState.code

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
