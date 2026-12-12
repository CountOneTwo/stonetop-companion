<!--
  🎲 a follower's damage (2026-12-12, the user): on the follower's card on the Sheet tab and on the GM's
  Players overview. Rolls like an opponent's attack: its own die and piercing, the advantage asked first,
  none of the character's own extra damage.
-->
<script lang="ts">
  import { followerAttack, type FollowerCard } from '../../core/followers'
  import { textIn } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import { dice } from '../dice.svelte'

  let { card, disabled = false }: { card: FollowerCard; disabled?: boolean } = $props()
  const attack = $derived(followerAttack(card))

  function roll(event: MouseEvent) {
    if (!attack) return
    const r = (event.currentTarget as HTMLElement).getBoundingClientRect()
    dice.anchor = { x: r.left + r.width / 2, y: r.bottom + 8, below: true }
    dice.attack(attack.die, attack.name, attack.piercing)
  }
</script>

{#if attack}
  <button type="button" class="attack" {disabled} title={t('follower.rollDamage', { name: textIn(attack.name, bookLanguage()) })} aria-label={t('follower.rollDamage', { name: textIn(attack.name, bookLanguage()) })} onclick={roll}>🎲 <strong>{attack.die}</strong></button>
{/if}

<style>
  .attack {
    font: inherit;
    padding: 0 var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: none;
    color: var(--color-ink);
    cursor: pointer;
    white-space: nowrap;
  }
  .attack:hover:not(:disabled) {
    border-color: var(--color-accent);
  }
  @media (pointer: coarse) {
    .attack {
      min-height: 2.25rem;
    }
  }
</style>
