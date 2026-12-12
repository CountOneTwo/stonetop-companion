<!--
  The app's outer frame: shows the screen the address names (ui/router.svelte.ts), and the
  "Report a problem" dialogs any screen can open (step 3.4).
-->
<script lang="ts">
  import { router } from './ui/router.svelte'
  import CharacterScreen from './ui/screens/CharacterScreen.svelte'
  import PlaybookScreen from './ui/screens/PlaybookScreen.svelte'
  import StartScreen from './ui/screens/StartScreen.svelte'
  import LibraryScreen from './ui/screens/LibraryScreen.svelte'
  import EntryEditor from './ui/screens/library/EntryEditor.svelte'
  import MonsterMaker from './ui/screens/library/MonsterMaker.svelte'
  import CampaignScreen from './ui/screens/CampaignScreen.svelte'
  import ReportDialogs from './ui/screens/ReportDialogs.svelte'
  import GiveDialog from './ui/screens/GiveDialog.svelte'
  import NotePopup from './ui/screens/notes/NotePopup.svelte'
  import AboutScreen from './ui/screens/AboutScreen.svelte'
  import BooksScreen from './ui/screens/BooksScreen.svelte'
  import DriveTestScreen from './ui/screens/DriveTestScreen.svelte'
  import JoinScreen from './ui/screens/JoinScreen.svelte'
  import SteadingScreen from './ui/screens/SteadingScreen.svelte'
  import SaveBanner from './ui/screens/SaveBanner.svelte'
  import ScreenError from './ui/screens/ScreenError.svelte'
</script>

<!-- A screen that fails to draw shows what went wrong and a way back, not a blank page (review 2026-12-09, finding 5). -->
{#key JSON.stringify(router.route)}
<svelte:boundary onerror={(error) => console.error(error)}>
{#if router.route.screen === 'playbook'}
  {#key router.route.playbookId}<PlaybookScreen playbookId={router.route.playbookId} />{/key}
{:else if router.route.screen === 'character'}
  {#key router.route.characterId}<CharacterScreen characterId={router.route.characterId} />{/key}
{:else if router.route.screen === 'about'}
  <AboutScreen />
{:else if router.route.screen === 'books'}
  <BooksScreen />
{:else if router.route.screen === 'join'}
  <JoinScreen fileId={router.route.fileId} characterId={router.route.characterId} />
{:else if router.route.screen === 'drive-test'}
  <DriveTestScreen fileId={router.route.fileId} />
{:else if router.route.screen === 'library'}
  <LibraryScreen />
{:else if router.route.screen === 'campaign'}
  {#key router.route.campaignId}<CampaignScreen campaignId={router.route.campaignId} />{/key}
{:else if router.route.screen === 'steading'}
  {#key router.route.campaignId}<SteadingScreen campaignId={router.route.campaignId} />{/key}
{:else if router.route.screen === 'monster'}
  {#key router.route.entryId}<MonsterMaker entryId={router.route.entryId} campaignId={router.route.campaignId} />{/key}
{:else if router.route.screen === 'entry'}
  {#key router.route.entryId}<EntryEditor entryId={router.route.entryId} />{/key}
{:else}
  <StartScreen />
{/if}
{#snippet failed(error, reset)}<ScreenError {error} {reset} />{/snippet}
</svelte:boundary>
{/key}
<ReportDialogs />
<GiveDialog />
<NotePopup />
<SaveBanner />
