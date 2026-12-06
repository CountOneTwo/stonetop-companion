<!--
  Rolling damage (decided 2026-12-06, after the user found the first version fiddly): a card on the
  Sheet tab with one big button for the damage die (advantage is asked when it's tapped, like every
  roll: damage advantage is granted apart from a move roll's, Book I p. 230), and the extra
  damage this character can add, each named after where it comes from (Clash's strike hard, a move
  taken, the playbook, a weapon's "+1 damage"; core/damage.ts). Tap the ones that apply to this
  attack, then roll (they stay picked until untapped); the sentence saying when each applies is shown under it once picked. "Other"
  covers what the app can't know (the GM's call, an arcanum).
  Layout (decided 2026-12-06, the user, from a sketch): the big roll button on the left half, the extra
  damage as a stack of buttons on the right, "Other" under them; on a phone shorter names.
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
    <div class="grid">
      <button type="button" class="roll" aria-label={`${t('damage.roll')} ${summary}`} onclick={() => dice.damage(die)}>
        <span class="icon" aria-hidden="true">🎲</span>
        <span class="what">{t('damage.roll')}</span>
        <strong class="dice-text">{die}</strong>
        {#if dice.bonuses.length}<span class="extra">{dice.bonuses.map(amount).join(' ')}</span>{/if}
      </button>
      <div class="side">
        <div class="bonuses" role="group" aria-label={t('damage.addLead')}>
          {#each found as bonus (bonus.key)}
            <button type="button" class="bonus" class:chosen={dice.isPicked(bonus)} aria-pressed={dice.isPicked(bonus)} title={bonus.when ? textIn(bonus.when, bookLanguage()) : ''} onclick={() => dice.toggleBonus(bonus)}>
              <span class="amount">{amount(bonus)}</span>
              <span class="long">{textIn(bonus.name, bookLanguage())}</span>
              <span class="short">{textIn(bonus.short ?? bonus.name, bookLanguage())}</span>
            </button>
          {/each}
        </div>
        <div class="other" role="group" aria-label={t('damage.other')}>
          <span class="other-label">{t('damage.otherShort')}</span>
          {#each other as bonus (bonus.key)}
            <button type="button" class="small" class:chosen={dice.isPicked(bonus)} aria-pressed={dice.isPicked(bonus)} onclick={() => dice.toggleBonus(bonus)}>{textIn(bonus.name, bookLanguage())}</button>
          {/each}
        </div>
      </div>
    </div>
    {#each dice.bonuses.filter((b) => b.when) as bonus (bonus.key)}
      <p class="when"><strong>{textIn(bonus.short ?? bonus.name, bookLanguage())}:</strong> {textIn(bonus.when!, bookLanguage())}</p>
    {/each}
  </section>
{/if}

<style>
  .damage {
    container-type: inline-size;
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
  /* The big button on the left half, the extra damage on the right (decided 2026-12-06, the user). */
  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--space-2);
    align-items: stretch;
  }
  .roll {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-height: 9rem;
    padding: var(--space-3) var(--space-2);
    border: 2px solid var(--color-accent);
    border-radius: var(--radius);
    background: var(--color-accent);
    color: var(--color-card);
    text-align: center;
  }
  .roll:active {
    transform: scale(0.98);
  }
  .icon {
    font-size: 1.6rem;
    line-height: 1;
  }
  .what {
    font-size: var(--font-size-small);
  }
  .dice-text {
    font-size: 2rem;
    line-height: 1.1;
  }
  .extra {
    font-weight: 700;
    font-size: 1.1rem;
  }
  .side {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    min-width: 0;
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
    min-height: 2.5rem;
    text-align: left;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-paper);
    color: var(--color-ink);
  }
  .amount {
    font-weight: 700;
    min-width: 2.6rem;
    color: var(--color-accent);
  }
  .short {
    display: none;
  }
  .other {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .other-label {
    width: 100%;
  }
  .small {
    font-size: var(--font-size-small);
    min-width: 2.6rem;
    min-height: 2rem;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    padding: 1px var(--space-2);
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
    margin: var(--space-2) 0 0;
    font-size: var(--font-size-small);
    border-left: 3px solid var(--color-accent);
    padding-left: var(--space-2);
  }
  /* Narrow (a phone): a little less room for the button, shorter names. */
  @container (max-width: 26rem) {
    .grid {
      grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
    }
    .long {
      display: none;
    }
    .short {
      display: inline;
    }
    .dice-text {
      font-size: 1.7rem;
    }
  }
</style>
