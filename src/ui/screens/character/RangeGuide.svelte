<!--
  The range tags explained (asked by the user, 2026-12-06): hand < close < reach < near < far
  (Book I p. 21) as bands growing away from the character, each with a short plain description
  (ours; the book gives only the order), an example from the Inventory, and the character's own
  carried weapons that reach it.
-->
<script lang="ts">
  import { arcanaCarried } from '../../../core/arcana'
  import type { Character } from '../../../core/model'
  import { carriedThings, ranges, rangesOf, type Range } from '../../../core/load'
  import { getEntry, inventoryInsertId } from '../../../content/library'
  import { t } from '../../../texts/texts'
  import BookText from '../../blocks/BookText.svelte'
  import { useSheet } from '../../blocks/sheetContext'

  let { character }: { character: Character } = $props()
  const sheet = useSheet()
  const playbook = $derived(getEntry(character.playbookId))
  const inserts = $derived(character.insertIds.map(getEntry).filter((e) => e !== undefined))
  const inventory = getEntry(inventoryInsertId)
  const weapons = $derived([...carriedThings([playbook, ...inserts, inventory].filter((e) => e !== undefined), sheet.values, getEntry), ...arcanaCarried(character.inventory, getEntry)].filter((thing) => thing.weapon))
  const weaponsAt = (range: Range) => weapons.filter((w) => rangesOf(w.name.en, w.details?.en).includes(range))
</script>

<details class="ranges" open>
  <summary>{t('range.title')}</summary>
  <div class="bands">
    <svg class="figure" viewBox="0 0 20 40" aria-hidden="true">
      <circle cx="10" cy="6" r="4.5" />
      <path d="M10 11 V26 M10 15 L3 21 M10 15 L17 21 M10 26 L4 38 M10 26 L16 38" />
    </svg>
    {#each ranges as range, index (range)}
      {@const own = weaponsAt(range)}
      <div class="band" style:--step={index}>
        <div class="bar"></div>
        <strong class="tag">{t(`range.${range}`)}</strong>
        <span class="what">{t(`range.${range}.what`)}</span>
        {#if own.length}
          <span class="own">
            {#each own as weapon (weapon.key)}<span>⚔ {#if weapon.written !== undefined}{weapon.written || t('gear.blankLine')}{:else}<BookText text={weapon.name} />{/if}</span>{/each}
          </span>
        {:else}
          <span class="example">{t(`range.${range}.example`)}</span>
        {/if}
      </div>
    {/each}
  </div>
  <p class="note">{t('range.note')}</p>
</details>

<style>
  .ranges {
    background: var(--card-bg, var(--color-card));
    border: var(--card-border, 1px solid var(--color-line));
    border-radius: var(--radius);
    padding: var(--card-pad, var(--space-2) var(--space-3));
    margin: var(--card-margin, var(--space-3) 0);
  }
  summary {
    font-weight: 700;
    color: var(--color-accent);
    cursor: pointer;
  }
  .bands {
    display: flex;
    align-items: flex-start;
    gap: 2px;
    margin-top: var(--space-2);
  }
  .figure {
    flex: 0 0 1.1rem;
    height: 2.2rem;
    margin-top: -0.6rem;
    fill: none;
    stroke: var(--color-ink);
    stroke-width: 2;
    stroke-linecap: round;
  }
  .figure circle {
    fill: var(--color-ink);
    stroke: none;
  }
  /* Each band wider than the one before, and lighter: the further, the paler. */
  .band {
    flex: calc(1 + var(--step) * 0.35) 1 0;
    min-width: 3.6rem;
    display: flex;
    flex-direction: column;
    gap: 1px;
    font-size: var(--font-size-small);
    overflow-wrap: break-word;
    hyphens: auto;
  }
  .bar {
    height: 0.6rem;
    background: var(--color-accent);
    opacity: calc(1 - var(--step) * 0.17);
    border-radius: 2px;
    margin-bottom: 2px;
  }
  .tag {
    font-style: italic;
  }
  .what {
    line-height: 1.2;
  }
  .example {
    color: var(--color-muted);
    line-height: 1.2;
  }
  .own {
    display: flex;
    flex-direction: column;
    color: var(--color-accent);
    font-weight: 600;
    line-height: 1.2;
  }
  .note {
    margin: var(--space-2) 0 0;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
</style>
