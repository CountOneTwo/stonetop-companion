<!--
  Rolling damage (decided 2026-12-06, after the user found the first version fiddly): a card on the
  Sheet tab with one big button for the damage die (advantage is asked when it's tapped, like every
  roll: damage advantage is granted apart from a move roll's, Book I p. 230), and the extra
  damage this character can add, each named after where it comes from (Clash's strike hard, a move
  taken, the playbook, a weapon's "+1 damage"; core/damage.ts). Tap the ones that apply to this
  attack, then roll (they stay picked until untapped); the sentence saying when each applies is shown under it once picked. "Other"
  covers what the app can't know (the GM's call, an arcanum).
  `inline`: drawn inside a move's roll result (Clash, Let Fly … on a hit), to roll the damage right there.
-->
<script lang="ts">
  import { damageBonuses, type DamageBonus } from '../../../core/damage'
  import { carriedThings } from '../../../core/load'
  import { textIn, type Character, type StatsBlock } from '../../../core/model'
  import { getEntry, inventoryInsertId } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import { useSheet } from '../../blocks/sheetContext'
  import { dice } from '../../dice.svelte'

  let { character, inline = false }: { character: Character; inline?: boolean } = $props()
  const sheet = useSheet()
  const playbook = $derived(getEntry(character.playbookId))
  const inserts = $derived(character.insertIds.map(getEntry).filter((e) => e !== undefined))
  const die = $derived(playbook?.blocks.find((b): b is StatsBlock => b.type === 'stats')?.damageDie)
  const carried = $derived(carriedThings([playbook, ...inserts, getEntry(inventoryInsertId)].filter((e) => e !== undefined), sheet.values, getEntry))
  const found = $derived(damageBonuses(playbook, inserts, sheet.values, getEntry, carried))
  const other: DamageBonus[] = [
    { key: 'other/d4', name: { en: '+1d4', de: '+1d4' }, sides: 4 },
    { key: 'other/d6', name: { en: '+1d6', de: '+1d6' }, sides: 6 },
    { key: 'other/1', name: { en: '+1', de: '+1' }, flat: 1 },
    { key: 'other/2', name: { en: '+2', de: '+2' }, flat: 2 },
  ]
  const amount = (b: DamageBonus) => (b.sides ? `+1d${b.sides}` : `+${b.flat}`)
  const summary = $derived([die, ...dice.bonuses.map(amount)].join(' '))
</script>

{#if die && !sheet.readonly}
  <section class="damage" class:inline>
    <h4>{inline ? t('damage.followUp') : t('damage.title')}</h4>
    <button type="button" class="roll" onclick={() => dice.damage(die)}>
      🎲 {t('damage.roll')} <strong>{summary}</strong>
    </button>

    <p class="lead">{t('damage.addLead')}</p>
    <div class="bonuses">
      {#each found as bonus (bonus.key)}
        <button type="button" class="bonus" class:chosen={dice.isPicked(bonus)} aria-pressed={dice.isPicked(bonus)} title={bonus.when ? textIn(bonus.when, bookLanguage()) : ''} onclick={() => dice.toggleBonus(bonus)}>
          <span class="amount">{amount(bonus)}</span>
          <span>{textIn(bonus.name, bookLanguage())}</span>
        </button>
      {/each}
    </div>
    {#each dice.bonuses.filter((b) => b.when) as bonus (bonus.key)}
      <p class="when"><strong>{textIn(bonus.name, bookLanguage())}:</strong> {textIn(bonus.when!, bookLanguage())}</p>
    {/each}
    <div class="other">
      <span>{t('damage.other')}</span>
      {#each other as bonus (bonus.key)}
        <button type="button" class="small" class:chosen={dice.isPicked(bonus)} aria-pressed={dice.isPicked(bonus)} onclick={() => dice.toggleBonus(bonus)}>{textIn(bonus.name, bookLanguage())}</button>
      {/each}
    </div>
  </section>
{/if}

<style>
  .damage {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3) var(--space-3);
    margin: var(--space-3) 0;
  }
  .damage.inline {
    margin: var(--space-2) 0 0;
    padding: var(--space-2) 0 0;
    border: none;
    border-top: 1px solid var(--color-line);
    border-radius: 0;
    background: none;
  }
  h4 {
    margin: 0 0 var(--space-2);
    color: var(--color-accent);
  }
  button {
    font: inherit;
    cursor: pointer;
  }
  .roll {
    width: 100%;
    padding: var(--space-2) var(--space-3);
    font-size: var(--font-size-large);
    border: 2px solid var(--color-accent);
    border-radius: var(--radius);
    background: var(--color-accent);
    color: var(--color-card);
  }
  .other {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
    margin: var(--space-2) 0 0;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .small {
    font-size: var(--font-size-small);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    padding: 1px var(--space-2);
  }
  .lead {
    margin: var(--space-3) 0 var(--space-1);
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .bonuses {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .bonus {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    text-align: left;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-paper);
    color: var(--color-ink);
  }
  .amount {
    font-weight: 700;
    min-width: 3rem;
    color: var(--color-accent);
  }
  .small.chosen,
  .bonus.chosen {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-card);
  }
  .bonus.chosen .amount {
    color: var(--color-card);
  }
  .when {
    margin: var(--space-1) 0 0;
    font-size: var(--font-size-small);
    border-left: 3px solid var(--color-accent);
    padding-left: var(--space-2);
  }
</style>
