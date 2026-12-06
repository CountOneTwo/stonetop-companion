<!--
  A character (INTERFACE.md A2). Step 2.2: the playbook in book form, fully clickable,
  saved on every change. The tabs come in step 2.2b.
-->
<script lang="ts">
  import { onMount } from 'svelte'
  import { getEntry } from '../../content/library'
  import { loadCharacter } from '../../storage/characterStore'
  import { t } from '../../texts/texts'
  import EntryBook from '../blocks/EntryBook.svelte'
  import { provideSheet } from '../blocks/sheetContext'
  import { CharacterSession } from '../characterSession.svelte'
  import { database } from '../database'
  import TopBar from './TopBar.svelte'

  let { characterId }: { characterId: string } = $props()
  let session: CharacterSession | undefined = $state()
  let missing = $state(false)

  // The blocks read the open character through this; it follows the session once loaded.
  provideSheet({
    get values() {
      return session?.values ?? {}
    },
    get readonly() {
      return !session
    },
    set: (reference, value) => session?.set(reference, value),
    entry: getEntry,
  })

  onMount(async () => {
    const character = await loadCharacter(database, characterId)
    if (character) session = new CharacterSession(character)
    else missing = true
  })

  const playbook = $derived(session ? getEntry(session.character.playbookId) : undefined)
</script>

<TopBar title={session?.character.name ?? ''} back />
<main class="page">
  {#if missing}
    <p>{t('common.notFound')}</p>
  {:else if session && playbook}
    {#if session.saveError}<p class="error">{t('character.saveError')} {session.saveError}</p>{/if}
    <EntryBook entry={playbook} spread />
    {#each session.character.insertIds as insertId (insertId)}
      {@const insert = getEntry(insertId)}
      {#if insert}<EntryBook entry={insert} />{/if}
    {/each}
  {/if}
</main>

<style>
  .page {
    max-width: 72rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--space-6);
  }
  .error {
    color: var(--color-bad);
  }
</style>
