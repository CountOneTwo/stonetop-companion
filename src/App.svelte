<!--
  The app's outer frame: shows the screen the address names (ui/router.svelte.ts).
-->
<script lang="ts">
  import { router } from './ui/router.svelte'
  import PlaybookScreen from './ui/screens/PlaybookScreen.svelte'
  import StartScreen from './ui/screens/StartScreen.svelte'
</script>

{#if router.route.screen === 'playbook'}
  {#key router.route.playbookId}<PlaybookScreen playbookId={router.route.playbookId} />{/key}
{:else}
  <StartScreen />
{/if}
