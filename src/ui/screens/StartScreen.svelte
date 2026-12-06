<!--
  Start screen (INTERFACE.md A1). Step 2.1: the playbooks to look at.
  Campaigns and characters come in step 2.2.
-->
<script lang="ts">
  import { textIn } from '../../core/model'
  import { playbooks } from '../../content/library'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import { go } from '../router.svelte'
  import TopBar from './TopBar.svelte'
</script>

<div class="screen">
  <TopBar title={t('app.title')} />

  <main class="content">
    <section>
      <h2>{t('start.playbooks')}</h2>
      <div class="playbooks">
        {#each playbooks as playbook (playbook.id)}
          <button type="button" class="playbook" onclick={() => go({ screen: 'playbook', playbookId: playbook.id })}>
            {textIn(playbook.name, bookLanguage())}
          </button>
        {/each}
      </div>
    </section>
  </main>

  <footer class="attribution">
    {t('attribution.text')}
    <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>
  </footer>
</div>

<style>
  .screen {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .content {
    flex: 1;
    width: 100%;
    max-width: 48rem;
    margin: 0 auto;
    padding: var(--space-4);
  }
  h2 {
    font-size: var(--font-size-large);
    color: var(--color-accent);
  }
  .playbooks {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
    gap: var(--space-2);
  }
  .playbook {
    font: inherit;
    text-align: left;
    padding: var(--space-3);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    background: var(--color-card);
    cursor: pointer;
  }
  .attribution {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    text-align: center;
    padding: var(--space-3) var(--space-4);
    padding-bottom: max(var(--space-3), env(safe-area-inset-bottom));
  }
  .attribution a {
    color: inherit;
  }
</style>
