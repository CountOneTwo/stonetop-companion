<!--
  Playbook tab (INTERFACE.md A2): the playbook as in the book. The attached inserts are on the
  Inserts tab (decided 2026-12-06: each tab shows one thing in full).
-->
<script lang="ts">
  import type { Character } from '../../../core/model'
  import { getEntry } from '../../../content/library'
  import EntryBook from '../../blocks/EntryBook.svelte'

  let { character, spread }: { character: Character; spread: boolean } = $props()
  const playbook = $derived(getEntry(character.playbookId))
</script>

{#if playbook}<EntryBook entry={playbook} {spread} />{/if}
