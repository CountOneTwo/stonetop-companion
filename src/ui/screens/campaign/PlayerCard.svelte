<!--
  One character on the GM's Players overview (step 6.1, decided 2026-12-06, the user): name, playbook,
  level; HP with − / + and the debilities to tick right here (damage in a fight); armor, XP, load,
  damage die; the weapons carried with their tags. The name opens the full sheet.
  `compact` (step 10.4, decided 2026-12-09): one row (name, HP − n/max +, armor, the debilities marked);
  ▸ unfolds it to the full card, ▾ folds it again.
-->
<script lang="ts">
  import RailCard from '../../blocks/RailCard.svelte'
  import { linkKey } from '../../../core/notes'
  import { hpAfter, overviewOf } from '../../../core/overview'
  import { steadings } from '../../steadings.svelte'
  import { rollValue } from '../../../core/steading'
  import { textIn } from '../../../core/model'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import BookText from '../../blocks/BookText.svelte'
  import DeathsDoorText from '../../blocks/DeathsDoorText.svelte'
  import type { CharacterSession } from '../../characterSession.svelte'
  import { go } from '../../router.svelte'
  import MoreMenu from '../../blocks/MoreMenu.svelte'
  import type { DriveInvite } from '../../../core/model'
  import { driveSync } from '../../driveSync.svelte'
  import { seatText } from '../../seatText'
  import { followersOf } from '../../../core/followers'
  import FollowerRollButton from '../../blocks/FollowerRollButton.svelte'

  // Phase 13.3: oninvite opens the Invite window for this character; invite: whom it is shared with.
  let { session, compact = false, invite, oninvite }: { session: CharacterSession; compact?: boolean; invite?: DriveInvite; oninvite?: () => void } = $props()
  const actions = $derived(oninvite ? [{ icon: '☁', label: invite ? t('drive.invite.menuInvited') : t('drive.invite.menu'), onclick: oninvite }] : [])
  /** A compact row unfolded to the full card. */
  let open = $state(false)
  const character = $derived(session.character)
  const seat = $derived(invite ? driveSync.seatOf(character.campaignId, character.id) : undefined)
  const steadingNow = $derived(steadings.current[character.campaignId])
  const view = $derived(overviewOf(character, getEntry, undefined, steadingNow ? rollValue(steadingNow, 'Prosperity').value : undefined))
  const down = $derived(view.hp ? view.hp.value === 0 : false)
  // At 0 HP the character is dying: Death's Door to unfold (decided 2026-12-06, the user).
  let door = $state(false)
  // The character's followers (2026-12-12, the user): name, HP to change, armor, 🎲 damage.
  const followers = $derived(followersOf(character.insertIds, character.values, getEntry, view.level))
</script>

{#snippet hpControl(hp: NonNullable<typeof view.hp>)}
    <div class="hp">
      <button type="button" class="step" aria-label={t('overview.hpDown')} title={t('overview.hpDown')} disabled={hp.value <= 0} onclick={() => session.set(hp.reference, hpAfter(hp, -1))}>−</button>
      <span class="value"><span class="lab">HP</span> <strong>{hp.value}</strong>{#if hp.maximum}<span class="of">/{hp.maximum}</span>{/if}</span>
      <button type="button" class="step" aria-label={t('overview.hpUp')} title={t('overview.hpUp')} disabled={hp.maximum !== undefined && hp.value >= hp.maximum} onclick={() => session.set(hp.reference, hpAfter(hp, 1))}>+</button>
    </div>
{/snippet}

{#snippet followerList()}
  <div class="followers" role="group" aria-label={t('overview.followers')}>
    {#each followers as { card, hp } (card.entryId + card.key)}
      <div class="follower">
        <span class="fname">↳ {textIn(card.name, bookLanguage())}</span>
        {#if hp}
          <span class="hp small">
            <button type="button" class="step" aria-label={t('overview.followerHpDown', { name: textIn(card.name, bookLanguage()) })} disabled={hp.value <= 0} onclick={() => session.set(hp.reference, hpAfter(hp, -1))}>−</button>
            <span class="value"><span class="lab">HP</span> <strong>{hp.value}</strong>{#if hp.maximum !== undefined}<span class="of">/{hp.maximum}</span>{/if}</span>
            <button type="button" class="step" aria-label={t('overview.followerHpUp', { name: textIn(card.name, bookLanguage()) })} disabled={hp.maximum !== undefined && hp.value >= hp.maximum} onclick={() => session.set(hp.reference, hpAfter(hp, 1))}>+</button>
          </span>
        {/if}
        {#if card.armor !== undefined}<span class="farmor"><span class="lab">{t('sheet.armor')}</span> {card.armor}</span>{/if}
        <FollowerRollButton {card} />
      </div>
    {/each}
  </div>
{/snippet}

<article class="card" class:down class:row={compact && !open}>
  <RailCard noteKey={linkKey({ kind: 'character', id: character.id })}>
  <div class="inner">
  {#if compact && !open}
    <div class="line">
      <button type="button" class="fold compact" aria-expanded="false" aria-label={t('overview.unfold')} title={t('overview.unfold')} onclick={() => (open = true)}><span class="chevron" aria-hidden="true"></span></button>
      <button type="button" class="name" onclick={() => go({ screen: 'character', characterId: character.id })}>{character.name || t('character.unnamed')}</button>
      {#if invite}<button type="button" class="invited" class:joined={seat?.joinedAt} title="{invite.email} · {seatText(seat)}" onclick={oninvite}>☁{seat?.joinedAt ? ' ✓' : ''}</button>{/if}
      {#if view.hp}{@render hpControl(view.hp)}{/if}
      {#if view.armor !== undefined}<span class="armor" title={t('sheet.armor')}><span class="lab">{t('sheet.armor')}</span> <strong>{view.armor}</strong></span>{/if}
      {#if down}<span class="skull" title={t('deathsDoor.title')}>☠</span>{/if}
    </div>
    {#if view.debilities.some((d) => d.marked)}
    <div class="marked">
      {#each view.debilities.filter((d) => d.marked) as debility (debility.id)}
        <button type="button" class="chip on" aria-pressed="true" onclick={() => session.set(debility.reference, false)}><BookText text={debility.label} /></button>
      {/each}
    </div>
    {/if}
    {#if followers.length}{@render followerList()}{/if}
  {:else}
  {#if compact}<button type="button" class="fold open compact" aria-expanded="true" aria-label={t('overview.fold')} title={t('overview.fold')} onclick={() => (open = false)}><span class="chevron" aria-hidden="true"></span></button>{/if}
  <header>
    <button type="button" class="name" onclick={() => go({ screen: 'character', characterId: character.id })}>{character.name || t('character.unnamed')}</button>
    <span class="sub">{view.playbook ? textIn(view.playbook.name, bookLanguage()) : ''} · {t('character.level')} {view.level}</span>
    {#if invite}<button type="button" class="invited" class:joined={seat?.joinedAt} title="{invite.email} · {seatText(seat)}" onclick={oninvite}>{seat?.joinedAt ? t('drive.invite.chipJoined') : t('drive.invite.chip')}</button>{/if}
    {#if actions.length}<span class="more-slot"><MoreMenu compact label={t('boards.cardActions', { name: character.name || t('character.unnamed') })} actions={actions} /></span>{/if}
  </header>

  {#if view.hp}{@render hpControl(view.hp)}{/if}

  {#if down && view.playbook}
    <button type="button" class="door" aria-expanded={door} onclick={() => (door = !door)}>☠ {t('deathsDoor.title')} {door ? '▾' : '▸'}</button>
    {#if door}<div class="door-text"><DeathsDoorText playbook={view.playbook} values={character.values} /></div>{/if}
  {/if}

  <dl class="numbers">
    {#if view.armor !== undefined}<div><dt>{t('sheet.armor')}</dt><dd>{view.armor}</dd></div>{/if}
    {#if view.xp}<div><dt>XP</dt><dd>{view.xp.value}/{view.xp.needed}</dd></div>{/if}
    <div><dt>{t('gear.load')}</dt><dd class:heavy={view.load.level >= 2}>{view.load.total} ◇ <span class="muted">{t(`overview.load.${view.load.level}`)}</span></dd></div>
    {#if view.damageDie}<div><dt>{t('overview.damage')}</dt><dd>{view.damageDie}</dd></div>{/if}
  </dl>

  {#if view.debilities.length}
    <div class="debilities" role="group" aria-label={t('overview.debilities')}>
      {#each view.debilities as debility (debility.id)}
        <button type="button" class="chip" class:on={debility.marked} aria-pressed={debility.marked} onclick={() => session.set(debility.reference, !debility.marked)}><BookText text={debility.label} /></button>
      {/each}
    </div>
  {/if}

  <div class="weapons">
    {#each view.weapons as weapon (weapon.key)}
      <p>⚔ <strong><BookText text={weapon.name} /></strong>{#if weapon.tags}{' '}<span class="muted"><BookText text={weapon.tags} /></span>{/if}</p>
    {:else}
      <p class="muted">{t('overview.noWeapons')}</p>
    {/each}
  </div>
  {#if followers.length}
    <p class="flabel">{t('overview.followers')}</p>
    {@render followerList()}
  {/if}
  {/if}
  {#if session.saveError}<p class="error" role="alert">{t('overview.saveError')}</p>{/if}
  </div>
  </RailCard>
</article>

<style>
  .followers {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .flabel {
    margin: 0;
    font-size: var(--font-size-small);
    color: var(--color-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .follower {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-3);
    font-size: var(--font-size-small);
  }
  .fname {
    font-weight: 600;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .farmor {
    white-space: nowrap;
  }
  /* A follower's HP: the same − n/max + as the character's, smaller. */
  .hp.small {
    display: inline-flex;
    gap: var(--space-1);
  }
  .hp.small .value {
    font-size: var(--font-size-small);
  }
  .hp.small .step {
    width: 2.25rem;
    min-height: 2rem;
    font-size: 1rem;
  }
  .invited {
    font: inherit;
    font-size: 0.8rem;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    background: var(--color-card);
    color: var(--color-accent);
    padding: 0 var(--space-2);
    cursor: pointer;
    white-space: nowrap;
  }
  .invited.joined {
    color: var(--color-good);
    border-color: var(--color-good);
  }
  .line .invited {
    border: none;
    padding: 0 2px;
    flex: none;
  }
  .more-slot {
    margin-left: auto;
  }
  .inner {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    min-width: 0;
  }
  .card {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-3);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    min-width: 0;
  }
  .card.down {
    border-color: var(--color-bad);
  }
  header {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    position: relative;
    padding-right: 2.2rem;
  }
  header .more-slot {
    position: absolute;
    top: 0;
    right: 0;
  }
  .name {
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    font-size: var(--font-size-large);
    font-weight: 700;
    color: var(--color-accent);
    text-align: left;
    cursor: pointer;
    text-decoration: underline;
    text-decoration-color: transparent;
  }
  .name:hover {
    text-decoration-color: currentColor;
  }
  .sub,
  .muted,
  .of {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .hp {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
  }
  .hp .value {
    font-size: var(--font-size-large);
  }
  .lab {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .step {
    font: inherit;
    font-size: var(--font-size-large);
    width: 3rem;
    min-height: 2.5rem;
    border: none;
    background: none;
    color: var(--color-ink);
    cursor: pointer;
  }
  .step:disabled {
    opacity: 0.3;
    cursor: default;
  }
  .door {
    font: inherit;
    font-weight: 700;
    text-align: left;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-bad);
    border-radius: var(--radius-small);
    background: none;
    color: var(--color-bad);
    cursor: pointer;
  }
  .door-text {
    font-size: var(--font-size-small);
  }
  .numbers {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-4);
    margin: 0;
  }
  .numbers div {
    display: flex;
    flex-direction: column;
  }
  dt {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  dd {
    margin: 0;
    font-weight: 600;
  }
  dd.heavy {
    color: var(--color-bad);
  }
  .debilities {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }
  .chip {
    font: inherit;
    font-size: var(--font-size-small);
    min-height: 2rem;
    padding: 2px var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: 1rem;
    background: var(--color-card);
    color: var(--color-muted);
    cursor: pointer;
  }
  .chip.on {
    background: var(--color-bad);
    border-color: var(--color-bad);
    color: var(--color-on-accent);
  }
  .weapons p {
    margin: 0 0 2px;
  }
  /* The compact row (step 10.4). */
  .card.row {
    padding: var(--space-1) var(--space-2);
  }
  .marked {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    padding-left: 2rem;
  }
  .line {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: var(--space-1);
  }
  .line .name {
    font-size: var(--font-size-normal);
    flex: 0 1 auto;
    /* Never squeezed away by the chips after it (the ☁ invite mark, 13.3). */
    min-width: 3.5rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .line .hp {
    border: none;
  }
  .line .hp .value {
    font-size: var(--font-size-normal);
  }
  .line .step {
    width: 2rem;
    min-height: 2rem;
  }
  .line .hp {
    margin-left: auto;
  }
  .line .hp,
  .armor {
    flex: none;
    white-space: nowrap;
  }
  .armor strong {
    font-weight: 600;
  }
  .skull {
    color: var(--color-bad);
  }
  .fold {
    flex: none;
    width: 2rem;
    height: 2rem;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: none;
    cursor: pointer;
  }
  .fold.open {
    align-self: flex-end;
    margin-bottom: calc(-1 * var(--space-4));
  }
  .chevron {
    width: 0.45rem;
    height: 0.45rem;
    border-right: 2px solid var(--color-accent);
    border-bottom: 2px solid var(--color-accent);
    transform: rotate(-45deg);
  }
  .fold.open .chevron {
    transform: rotate(45deg);
  }
  .error {
    color: var(--color-bad);
    font-size: var(--font-size-small);
    margin: 0;
  }
</style>
