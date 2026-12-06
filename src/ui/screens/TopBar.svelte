<!--
  The bar at the top of every screen: back button, title, room for the screen's own buttons, and on
  the right: "EN" (in German: show the book text in its English original) and ⚙ settings.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { languageState } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import { go } from '../router.svelte'
  import SettingsDialog from './SettingsDialog.svelte'

  let { title, back = false, children }: { title: string; back?: boolean; children?: Snippet } = $props()
  let settingsOpen = $state(false)
</script>

<header class="topbar">
  {#if back}
    <button type="button" class="back" aria-label={t('common.back')} onclick={() => (history.length > 1 ? history.back() : go({ screen: 'start' }))}>‹</button>
  {/if}
  <h1>{title}</h1>
  <div class="right">
    {@render children?.()}
    {#if languageState.code !== 'en'}
      <button
        type="button"
        class="original"
        class:active={languageState.showOriginal}
        aria-pressed={languageState.showOriginal}
        title={t('settings.showOriginal')}
        onclick={() => (languageState.showOriginal = !languageState.showOriginal)}
      >EN</button>
    {/if}
    <button type="button" class="settings" title={t('settings.title')} aria-label={t('settings.title')} onclick={() => (settingsOpen = true)}>⚙</button>
  </div>
</header>
<SettingsDialog bind:open={settingsOpen} />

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
  .original {
    font: inherit;
    font-size: var(--font-size-small);
    font-weight: 700;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-paper);
    color: var(--color-muted);
    cursor: pointer;
  }
  .original.active {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-card);
  }
</style>
