<!--
  One follower on the Sheet tab, the same for the Animal Companion, the Initiates of Danu and the Crew
  (decided 2026-12-06, core/followers.ts): name, HP and Loyalty to change, armor, damage with its
  weapon and tags, their tags, their instinct, their cost (what to do to keep their Loyalty, with a
  short reminder of Strengthen Your Bond); for the Crew also their weapons, their own load and the
  individuals; for the Initiates their moves and the rites picked.
  The Crew's worked-out numbers explain themselves (step 10.6): ⓘ after armor and damage opens how max HP,
  armor, damage and load come about ("Max HP 8 = 6 + Veteran Crew 2"), like the HP / Armor breakdown.
-->
<script lang="ts">
  import RailCard from '../../blocks/RailCard.svelte'
  import { loadLevel } from '../../../core/load'
  import { textIn } from '../../../core/model'
  import type { FollowerCard, WhyPart } from '../../../core/followers'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import TrackView from '../../blocks/TrackView.svelte'
  import FollowerRollButton from '../../blocks/FollowerRollButton.svelte'
  import { useSheet } from '../../blocks/sheetContext'

  let { card }: { card: FollowerCard } = $props()
  const sheet = useSheet()
  const words = (list: { en: string; de?: string }[]) => list.map((text) => textIn(text, bookLanguage())).join(', ')
  let whyOpen = $state(false)
  /** "6 + Veteran Crew 2": the printed value bare, the rest named. */
  const line = (parts: WhyPart[]) => parts.map((part) => (part.name ? `${textIn(part.name, bookLanguage())} ${part.amount}` : String(part.amount))).join(' + ')
  const sum = (parts: WhyPart[]) => parts.reduce((total, part) => total + part.amount, 0)
</script>

<div class="follower">
  <RailCard noteKey={card.key === card.entryId ? card.entryId : `${card.entryId}#${card.key}`}>
  <h5>{textIn(card.name, bookLanguage())}</h5>
  <div class="tracks">
    {#if card.hp}<TrackView block={card.hp} entryId={card.entryId} prefix={card.prefix} />{/if}
    {#if card.loyalty}<TrackView block={card.loyalty} entryId={card.entryId} prefix={card.prefix} />{/if}
  </div>
  <p class="numbers">
    {#if card.armor !== undefined}<span><strong>{t('follower.armor')}</strong> {card.armor}</span>{/if}
    {#if card.damage}
      <span>
        <strong>{t('follower.damage')}</strong>
        {card.damage}{#if card.weapons.length && card.load === undefined}, {words(card.weapons)}{/if}
        {#if card.damageTags.length}<em>({words(card.damageTags)})</em>{/if}
      </span>
      {#if !sheet.readonly}<FollowerRollButton {card} />{/if}
    {/if}
    {#if card.why}<button type="button" class="why-button compact" aria-expanded={whyOpen} aria-label={t('follower.whyLabel')} title={t('follower.whyLabel')} onclick={() => (whyOpen = !whyOpen)}>ⓘ</button>{/if}
  </p>
  {#if card.why && whyOpen}
    {@const why = card.why}
    <div class="why-panel" role="note">
      {#if why.hp.length}<p>{t('follower.whyHp', { value: String(card.hp?.maximum ?? sum(why.hp)), line: line(why.hp) })}</p>{/if}
      {#if why.armor.length}<p>{t('follower.whyArmor', { value: String(sum(why.armor)), line: line(why.armor) })}</p>{/if}
      {#if card.damage && card.prefix}<p>{t('follower.whyDamagePicked', { value: card.damage })}</p>{:else if card.damage}<p>{why.damage.moves.length ? t('follower.whyDamage', { value: card.damage, printed: why.damage.printed ?? '–', moves: words(why.damage.moves) }) : t('follower.whyDamagePrinted', { value: card.damage })}</p>{/if}
      {#if why.load}<p>{why.load.length ? t('follower.whyLoad', { value: String(sum(why.load)), line: line(why.load) }) : t('follower.whyLoadNone')}</p>{/if}
    </div>
  {/if}
  {#if card.tags.length}<p class="tags"><strong>{t('follower.tags')}</strong> <em>{words(card.tags)}</em></p>{/if}
  {#if card.instinct}<p class="tags"><strong>{t('follower.instinct')}</strong> {textIn(card.instinct, bookLanguage())}</p>{/if}
  {#if card.moves.length}
    <p class="tags"><strong>{t('follower.moves')}</strong></p>
    <ul class="moves">
      {#each card.moves as move, n (n)}<li>{textIn(move, bookLanguage())}</li>{/each}
    </ul>
  {/if}
  {#if card.rites}<p class="tags"><strong>{t('follower.rites')}</strong> {textIn(card.rites, bookLanguage())}</p>{/if}
  {#if card.gear?.length}<p class="tags"><strong>{t('follower.gear')}</strong> {card.gear.map((thing) => textIn(thing, bookLanguage())).join('; ')}</p>{/if}
  {#if card.loyalty}
    <p class="tags">
      <strong>{t('follower.cost')}</strong>
      {card.cost ? textIn(card.cost, bookLanguage()) : t('follower.noCost')}
      <span class="why">{t('follower.costWhy')}</span>
    </p>
  {/if}
  {#if card.load !== undefined}
    <p class="tags"><strong>{t('follower.weapons')}</strong> {card.weapons.length ? words(card.weapons) : '–'}</p>
    <p class="tags">
      <strong>{t('follower.load')}</strong>
      {card.load} ◇ · {t(`follower.loadLevel.${loadLevel(card.load)}`)}
    </p>
  {/if}
  {#if card.individuals.length}<p class="tags"><strong>{t('follower.individuals')}</strong> {words(card.individuals)}</p>{/if}
  </RailCard>
</div>

<style>
  .follower + :global(.follower) {
    margin-top: var(--space-3);
  }
  h5 {
    margin: var(--space-2) 0 0;
    font-size: 1rem;
    border-bottom: 1px solid var(--color-line);
  }
  .tracks {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--space-4);
  }
  .numbers {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-4);
    margin: 0;
  }
  .tags {
    margin: var(--space-1) 0 0;
  }
  .why {
    display: block;
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .why-button {
    font: inherit;
    border: none;
    background: none;
    color: var(--color-accent);
    cursor: pointer;
    padding: 0 var(--space-1);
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
  .moves {
    margin: 0;
    padding-left: var(--space-5, 1.25rem);
  }
</style>
