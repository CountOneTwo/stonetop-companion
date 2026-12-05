<!--
  Start screen (INTERFACE.md A1). Step 0.1: only the frame, an empty-state message
  and the attribution. Campaigns and characters come in step 2.2.
-->
<script lang="ts">
  import { t } from '../../texts/texts'
</script>

<div class="screen">
  <header class="topbar">
    <h1>{t('app.title')}</h1>
  </header>

  <main class="content">
    <div class="empty">
      <img class="logo" src="{import.meta.env.BASE_URL}icon.svg" alt="" />
      <p class="empty-title">{t('start.emptyTitle')}</p>
      <p class="empty-text">{t('start.emptyText')}</p>
    </div>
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
  .topbar {
    display: flex;
    align-items: center;
    padding: var(--space-3) var(--space-4);
    padding-top: max(var(--space-3), env(safe-area-inset-top));
    background: var(--color-card);
    border-bottom: 1px solid var(--color-line);
  }
  h1 {
    margin: 0;
    font-size: var(--font-size-title);
  }
  .content {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-4);
  }
  .empty {
    text-align: center;
    max-width: 22rem;
  }
  .logo {
    width: 96px;
    height: 96px;
  }
  .empty-title {
    font-size: var(--font-size-large);
    font-weight: 600;
    margin: var(--space-3) 0 var(--space-1);
  }
  .empty-text {
    color: var(--color-muted);
    margin: 0;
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
