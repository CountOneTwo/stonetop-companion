<!--
  The load card (GEAR.md 2): what the character carries and the load it adds up to, worked out from
  what is marked, with uses, ammo and hours to tick off, and what the Prosperity ticked on the
  Inventory does to the gear (crude, or x in "x piercing"; decided 2026-12-06). The same card on the Sheet tab (what you
  have during play) and on top of the Gear tab (where things are picked), decided 2026-12-06.
  ⓘ next to the total (step 10.6, decided 2026-12-09): how it adds up (each ◇ thing) and the limits.
  The load limits follow the Ranger's Pack Horse (light up to 4 ◇ …; 2026-12-09, core/moveEffects.ts), named under the level.
-->
<script lang="ts">
  import { arcanaCarried } from '../../../core/arcana'
  import type { Character } from '../../../core/model'
  import { carriedThings, loadLevelWithin, prosperityOf, totalLoad } from '../../../core/load'
  import { holderOf, loadLimits } from '../../../core/moveEffects'
  import { textIn } from '../../../core/model'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { getEntry, inventoryInsertId } from '../../../content/library'
  import { t } from '../../../texts/texts'
  import BookText from '../../blocks/BookText.svelte'
  import CarriedList from '../../blocks/CarriedList.svelte'
  import { useSheet } from '../../blocks/sheetContext'

  let { character }: { character: Character } = $props()
  const sheet = useSheet()
  const playbook = $derived(getEntry(character.playbookId))
  const inserts = $derived(character.insertIds.map(getEntry).filter((e) => e !== undefined))
  const inventory = getEntry(inventoryInsertId)
  const loadChoice = inventory?.blocks.find((b) => b.type === 'choice' && b.id === 'load')

  const carried = $derived([...carriedThings([playbook, ...inserts, inventory].filter((e) => e !== undefined), sheet.values, getEntry), ...arcanaCarried(character.inventory, getEntry)])
  const total = $derived(totalLoad(carried))
  const limits = $derived(loadLimits(holderOf(character, getEntry, sheet.values)))
  const level = $derived(loadLevelWithin(total, limits.limits))
  const limitsNote = $derived(limits.source ? t('effects.loadLimits', { source: textIn(limits.source, bookLanguage()), light: String(limits.limits[0]), normal: String(limits.limits[1]), heavy: String(limits.limits[2]) }) : '')
  const prosperity = $derived(prosperityOf(sheet.values))
  // In plain words, not the book's shorthand "+2 x=2 piercing" (asked by the user, 2026-12-06).
  const prosperityText = $derived(
    prosperity === undefined
      ? undefined
      : prosperity < 0
        ? t('gear.prosperityCrude', { value: String(prosperity) })
        : prosperity === 0
          ? t('gear.prosperityNone')
          : t('gear.prosperityPiercing', { value: `+${prosperity}`, x: String(prosperity) }),
  )
  /** The breakdown behind ⓘ: "3 ◇ = Supplies 1 + Rope 1 + Torch 1". */
  let why = $state(false)
  const whyLine = $derived(
    carried
      .filter((thing) => thing.load > 0)
      .map((thing) => `${thing.written !== undefined ? thing.written || t('gear.blankLine') : textIn(thing.name, bookLanguage()).replace(/<[^>]+>/g, '')} ${thing.load}`)
      .join(' + '),
  )
  const levelLabel = $derived(loadChoice?.type === 'choice' ? loadChoice.options[level]?.label : undefined)
</script>

<section class="load-card" class:over={level === 3}>
  <h3>
    {t('gear.load')}: <span class="total">{total} ◇</span>
    <button type="button" class="why compact" aria-expanded={why} aria-label={t('gear.loadWhyLabel')} title={t('gear.loadWhyLabel')} onclick={() => (why = !why)}>ⓘ</button>
  </h3>
  {#if why}
    <div class="why-panel" role="note">
      <p><strong>{whyLine ? t('gear.loadWhy', { total: String(total), line: whyLine }) : t('gear.loadWhyNone')}</strong></p>
      <p>{t('gear.loadLevels', { light: String(limits.limits[0]), normal: String(limits.limits[1]), heavy: String(limits.limits[2]) })}</p>
      <p class="hint">{t('gear.loadWhyHint')}</p>
    </div>
  {/if}
  <p class="level">
    {#if level < 3 && levelLabel}<BookText text={levelLabel} />{:else}{t('gear.overLoad')}{/if}
  </p>
  {#if limitsNote}<p class="note limits"><span aria-hidden="true">ⓘ</span> {limitsNote}</p>{/if}
  <p class="prosperity" class:bad={prosperity !== undefined && prosperity < 0}>
    {t('gear.prosperity')}:
    {#if prosperityText}{prosperityText}{:else}<span class="muted">{t('gear.noProsperity')}</span>{/if}
  </p>
  <h4>{t('gear.carried')}</h4>
  {#if carried.length}<CarriedList things={carried} {prosperity} />{:else}<p class="muted">{t('gear.nothingCarried')}</p>{/if}
  <p class="note">{t('gear.loadNote')}</p>
</section>

<style>
  .load-card {
    background: var(--card-bg, var(--color-card));
    border: var(--card-border, 1px solid var(--color-line));
    border-radius: var(--radius);
    padding: var(--card-pad, var(--space-2) var(--space-3));
    margin: var(--card-margin, var(--space-3) 0);
  }
  .load-card.over {
    border-color: var(--color-bad, #b3261e);
  }
  /* Headings in ink; brown is for things to tap (step 10.6). */
  h3 {
    margin: 0;
    color: var(--color-ink);
  }
  .total {
    color: var(--color-ink);
  }
  /* ⓘ and its panel: the look of the HP / Armor breakdown (TrackView). */
  .why {
    font: inherit;
    font-size: var(--font-size-normal);
    font-weight: normal;
    border: none;
    background: none;
    color: var(--color-accent);
    cursor: pointer;
    padding: 0 var(--space-1);
    min-height: 1.75rem;
  }
  .why-panel {
    border: 1px solid var(--color-line);
    border-left: 3px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-paper);
    padding: var(--space-1) var(--space-3);
    margin: var(--space-1) 0;
    font-size: var(--font-size-small);
  }
  .why-panel p {
    margin: var(--space-1) 0;
  }
  .why-panel .hint {
    color: var(--color-muted);
  }
  .level {
    margin: var(--space-1) 0 var(--space-2);
    font-weight: 600;
  }
  .over .level {
    color: var(--color-bad, #b3261e);
  }
  .prosperity {
    margin: 0 0 var(--space-2);
  }
  .prosperity.bad {
    color: var(--color-bad, #b3261e);
  }
  h4 {
    margin: var(--space-2) 0 0;
    font-size: var(--font-size-small);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-muted);
  }
  .muted,
  .note {
    color: var(--color-muted);
  }
  .note {
    font-size: var(--font-size-small);
    margin-bottom: 0;
  }
  .note.limits {
    margin: 0 0 var(--space-2);
  }
</style>
