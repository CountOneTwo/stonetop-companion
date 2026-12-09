<!--
  The bar at the top of every screen: back button, title, room for the screen's own buttons, and on
  the right: 🔍 the finder (also Ctrl+K, step 3.2b), the language button (always there: EN · DE, the current one bold; a tap switches the
  whole app, interface and game text) and ⚙ settings.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { languages, languageState, nextLanguage, setLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import { go } from '../router.svelte'
  import SettingsDialog from './SettingsDialog.svelte'
  import FinderDialog from './FinderDialog.svelte'
  import { finder } from '../finderState.svelte'

  /** `subtitle`: a second small line under the title (a character's playbook, step 10.3). */
  /** `onhistory`: on a character, the roll history button (📜, next to the finder; decided 2026-12-06). */
  let { title, subtitle, back = false, children, onhistory }: { title: string; subtitle?: string; back?: boolean; children?: Snippet; onhistory?: (event: MouseEvent) => void } = $props()
  let settingsOpen = $state(false)
  function onkeydown(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      finder.open = true
    }
  }
</script>

<svelte:window {onkeydown} />
<header class="topbar">
  {#if back}
    <button type="button" class="back" aria-label={t('common.back')} onclick={() => (history.length > 1 ? history.back() : go({ screen: 'start' }))}>‹</button>
  {/if}
  {#if subtitle}
    <h1 class="two"><span class="main">{title}</span><span class="sub">{subtitle}</span></h1>
  {:else}
    <h1>{title}</h1>
  {/if}
  <div class="right">
    {@render children?.()}
    {#if onhistory}<button type="button" class="settings" title={t('dice.history')} aria-label={t('dice.history')} onclick={onhistory}>📜</button>{/if}
    <button type="button" class="settings" title={t('finder.button')} aria-label={t('finder.button')} onclick={() => (finder.open = true)}>🔍</button>
    <button
      type="button"
      class="language compact"
      title={t('settings.languageSwitch')}
      aria-label={t('settings.languageSwitch')}
      onclick={() => setLanguage(nextLanguage())}
    >
      {#each languages as language, index (language.code)}
        {#if index > 0}<span class="dot">·</span>{/if}<span class:current={language.code === languageState.code}>{language.short}</span>
      {/each}
    </button>
    <button type="button" class="settings" title={t('settings.title')} aria-label={t('settings.title')} onclick={() => (settingsOpen = true)}>⚙</button>
  </div>
</header>
<SettingsDialog bind:open={settingsOpen} />
<FinderDialog bind:open={finder.open} />

<style>
  .topbar {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    padding-top: max(var(--space-2), env(safe-area-inset-top));
    background: var(--color-card);
    border-bottom: 1px solid var(--color-line);
    min-height: 3.25rem;
  }
  h1 {
    margin: 0;
    font-size: var(--font-size-title);
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* Two small lines: the name, the playbook under it. */
  h1.two {
    display: flex;
    flex-direction: column;
    line-height: 1.2;
  }
  h1.two span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  h1.two .main {
    font-size: 1rem;
  }
  h1.two .sub {
    font-size: var(--font-size-small);
    font-weight: normal;
    color: var(--color-muted);
  }
  .back {
    font-size: 1.75rem;
    line-height: 1;
    width: 2.5rem;
    height: 2.5rem;
    border: none;
    background: none;
    color: var(--color-accent);
    cursor: pointer;
  }
  .right {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }
  .settings {
    width: 2.5rem;
    height: 2.5rem;
    border: none;
    background: none;
    font-size: 1.3rem;
    color: var(--color-muted);
    cursor: pointer;
  }
  @media (pointer: coarse) {
    .language {
      min-height: 2.5rem;
    }
  }
  .language {
    font: inherit;
    font-size: var(--font-size-small);
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: 999px;
    background: var(--color-paper);
    color: var(--color-muted);
    cursor: pointer;
    white-space: nowrap;
  }
  .language .current {
    font-weight: 700;
    color: var(--color-accent);
  }
  .dot {
    margin: 0 0.2em;
  }
</style>
