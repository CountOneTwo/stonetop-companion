<!--
  Sources and license (step 7.1, attribution page; FEATURES.md N5, CONTENT.md): who made Stonetop and
  under which license its text is used, which books it comes from, what the app changed or added, that
  the app is a fan-made companion, and where its code lives. Reached from ⚙ Settings and from the
  small link at the bottom of the start screen (#/about). The credits follow the books' own legal page
  (Book I p. 4, Book II p. 2, second printing).
-->
<script lang="ts">
  import { t } from '../../texts/texts'
  import TopBar from './TopBar.svelte'
  import { languageState } from '../../texts/language.svelte'

  const license = 'https://creativecommons.org/licenses/by-sa/4.0/'
  const generator = 'https://github.com/Bryan-Legend/stonetop-generator'
  const repository = 'https://github.com/CountOneTwo/stonetop-companion'
  const ofl = 'https://openfontlicense.org/'
  const changes = ['about.change.data', 'about.change.german', 'about.change.own', 'about.change.extra', 'about.change.fixes']
</script>

<TopBar title={t('about.title')} back />
<main class="page">
  <section>
    <h2>Stonetop</h2>
    <p>{t('about.game')}</p>
    <ul class="books">
      <li><cite>Book I: Stonetop</cite></li>
      <li><cite>Book II: The Wider World and Other Wonders</cite></li>
    </ul>
    <p>{t('about.printing')}</p>
    <p>{t('about.license')} <a href={license} target="_blank" rel="noreferrer">{t('about.licenseName')}</a>.</p>
    <p class="muted">{t('about.dungeonWorld')}</p>
    <p class="muted">{t('about.art')}</p>
  </section>

  <section>
    <h2>{t('about.sourceTitle')}</h2>
    <p>{t('about.source')} <a href={generator} target="_blank" rel="noreferrer">stonetop-generator</a>{t('about.sourceEnd')}</p>
  </section>

  <section>
    <h2>{t('about.changesTitle')}</h2>
    <ul>
      {#each changes as key (key)}<li>{t(key)}</li>{/each}
    </ul>
    <p>{t('about.changesLicense')} <a href={license} target="_blank" rel="noreferrer">CC BY-SA 4.0</a>{t('about.changesLicenseEnd')}</p>
  </section>

  <section>
    <h2>{t('about.fanTitle')}</h2>
    <p>{t('about.fan')}</p>
    <p><a href="https://www.lampblackandbrimstone.com/" target="_blank" rel="noopener noreferrer">{t('about.publisherLink')}</a></p>
  </section>

  <section>
    <h2>{t('about.appTitle')}</h2>
    <p class="link"><a href={repository} target="_blank" rel="noreferrer">{t('about.repository')}</a></p>
    <p class="link"><a href="{import.meta.env.BASE_URL}privacy.html{languageState.code === 'de' ? '#de' : ''}" target="_blank" rel="noreferrer">{t('about.privacy')}</a></p>
    <p class="muted">{t('about.fonts')} <a href={ofl} target="_blank" rel="noreferrer">SIL Open Font License 1.1</a>{t('about.fontsEnd')}</p>
    <p class="muted">{t('about.version', { version: __APP_VERSION__ })}</p>
  </section>
</main>

<style>
  .page {
    max-width: 48rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--space-6);
  }
  section + section {
    margin-top: var(--space-6);
  }
  h2 {
    margin: 0 0 var(--space-2);
    font-size: var(--font-size-large);
  }
  p,
  li {
    margin: var(--space-1) 0;
  }
  ul {
    padding-left: var(--space-6);
    margin: var(--space-1) 0;
  }
  .books {
    list-style: none;
    padding-left: 0;
  }
  .books cite {
    font-weight: 700;
  }
  .muted {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  a {
    color: var(--color-accent);
  }
  /* A link on its own line: a 44px target on touch screens (step 7.1). */
  @media (pointer: coarse) {
    .link a {
      display: inline-block;
      min-height: var(--tap-size);
      line-height: var(--tap-size);
    }
  }
</style>
