// ⇩ Give to player on screen (step 6.6): which entry the dialog is about. The dialog itself is
// screens/GiveDialog.svelte, drawn once by the app; library entries, the finder (GM mode) and board
// cards open it.
import type { Entry } from '../core/model'

class Giving {
  entry: Entry | undefined = $state.raw()
  open = $state(false)

  give(entry: Entry): void {
    this.entry = JSON.parse(JSON.stringify(entry))
    this.open = true
  }
}

export const giving = new Giving()
