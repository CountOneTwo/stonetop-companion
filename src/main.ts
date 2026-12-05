// Starts the app: loads the look (theme) and puts the main component on the page.
import { mount } from 'svelte'
import './theme/theme.css'
import App from './App.svelte'

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
