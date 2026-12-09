<!--
  Gives the cards inside it a fold state of their own (step 10.1): the Moves tab wraps each category in
  one, so Names only can be on for the basic moves and off for the playbook's.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { provideFold, type Fold } from './foldContext'

  let { fold, children }: { fold: Fold; children: Snippet } = $props()
  provideFold({
    on: () => fold.on(),
    open: (id) => fold.open(id),
    toggle: (id) => fold.toggle(id),
  })
</script>

{@render children()}
