<!--
  Rolling from a move (step 3.3, INTERFACE.md A3): under a move's text, one button per stat it can be
  rolled with ("🎲 +DEX +2"), drawn red when a debility hinders it, greyed out while the stat has no
  score. "No stat" where the move allows it. A roll with a steading's stat (Muster: +Fortunes) has a
  number to set, prefilled from the campaign's steading (step 8.3; Prosperity 1 lower while lacking). The result panel shows the band's text.
  Only on a character, never on a book page to look at; except a place's local moves (9.2), which can be
  rolled wherever a result panel is (the GM screen) with a bonus set by hand. A roll "+Favor" (the Thrall)
  uses the move's own track; "+Favor spent" asks how much (1–3) and takes it off the track.
-->
<script lang="ts">
  import { textIn, type RollBlock, type StatKey, type TrackBlock } from '../../core/model'
  import { trackValue, valueReference } from '../../core/sheet'
  import { bookLanguage } from '../../texts/language.svelte'
  import { characterStat, rollOptions } from '../../core/moveRolls'
  import { t } from '../../texts/texts'
  import { dice } from '../dice.svelte'
  import { useSheet } from './sheetContext'
  import { steadings } from '../steadings.svelte'
  import { rollValue } from '../../core/steading'
  import { isTabled, tabledId } from '../../core/places'

  let { block, entryId }: { block: RollBlock; entryId: string } = $props()
  const sheet = useSheet()
  const playbook = $derived(sheet.playbookId ? sheet.entry(sheet.playbookId) : undefined)
  const signed = (value: number) => (value >= 0 ? `+${value}` : `${value}`)
  const move = $derived({ entryId, rollId: block.id })
  /** The steading's number for this roll, if the campaign's steading is loaded; a number picked overrides it. */
  const prefill = $derived.by(() => {
    const kept = sheet.campaignId ? steadings.current[sheet.campaignId] : undefined
    return kept && block.steadingStat ? rollValue(kept, block.steadingStat) : undefined
  })
  let picked: number | undefined = $state()
  const steading = $derived(picked ?? prefill?.value ?? 0)

  function roll(stat: StatKey | undefined) {
    if (!stat) return dice.stat('', 0, false, move)
    const { score, debility } = characterStat(playbook, sheet.values, stat)
    if (score !== undefined) dice.stat(stat, score, debility, move)
  }

  // "+Favor" (9.2): the marks on the move's own track; "+Favor spent": how much is spent, taken off the track.
  const track = $derived.by(() => {
    const stat = block.trackStat
    const owner = stat ? sheet.entry(stat.entryId) : undefined
    return owner?.blocks.find((b): b is TrackBlock => b.type === 'track' && b.id === stat!.blockId)
  })
  const trackAt = $derived(block.trackStat ? valueReference(block.trackStat.entryId, block.trackStat.blockId) : '')
  const trackNow = $derived(track ? trackValue(sheet.values[trackAt], track) : 0)
  const trackLabel = $derived(block.trackStat ? textIn(block.trackStat.label, bookLanguage()) : '')
  let spend = $state(1)
  const spendRange = $derived(block.trackStat?.spend ? Array.from({ length: block.trackStat.spend.max - block.trackStat.spend.min + 1 }, (_, i) => block.trackStat!.spend!.min + i) : [])
  /** The amount shown and rolled: never more than the track holds. */
  const spending = $derived(Math.max(block.trackStat?.spend?.min ?? 1, Math.min(spend, trackNow)))
  function rollSpent() {
    const amount = Math.min(spending, trackNow)
    const at = trackAt
    const kept = track!
    dice.stat(t('roll.spent', { name: trackLabel }), amount, false, move, () => sheet.set(at, Math.max(0, trackValue(sheet.values[at], kept) - amount)))
  }

  // Outside a character (a place's local moves on the GM screen, 9.2): the bonus is set here, where a result panel shows the roll.
  const anyone = $derived(!playbook && (tabledId(entryId) || isTabled(sheet.entry(entryId))) && dice.panels > 0 && !sheet.noRolls)
  let bonus = $state(0)
</script>

{#if anyone}
  <div class="rolls">
    <label class="steading">
      {t('roll.bonus')}
      <select value={bonus} onchange={(event) => (bonus = Number(event.currentTarget.value))} aria-label={t('roll.bonus')}>
        {#each [-3, -2, -1, 0, 1, 2, 3] as n (n)}<option value={n}>{signed(n)}</option>{/each}
      </select>
    </label>
    {#each rollOptions(block) as stat (stat ?? 'none')}
      <button type="button" title={t('roll.bonusHint')} onclick={() => dice.stat(stat ?? '', bonus, false, move)}>🎲 {stat ? `+${stat}` : t('roll.noStat')}</button>
    {/each}
  </div>
{:else if !sheet.readonly && playbook && block.trackStat}
  <div class="rolls">
    {#if block.trackStat.spend}
      <label class="steading">
        {t('roll.spend', { name: trackLabel })}
        <select value={spending} onchange={(event) => (spend = Number(event.currentTarget.value))} aria-label={t('roll.spend', { name: trackLabel })}>
          {#each spendRange as n (n)}<option value={n} disabled={n > trackNow}>{n}</option>{/each}
        </select>
      </label>
      <button type="button" disabled={trackNow < block.trackStat.spend.min} title={trackNow < block.trackStat.spend.min ? t('roll.notEnough', { name: trackLabel, now: trackNow }) : t('roll.spendHint', { name: trackLabel, now: trackNow })} onclick={rollSpent}>
        🎲 +{spending} <span class="value">{t('roll.spentShort', { name: trackLabel })}</span>
      </button>
      <span class="lacking">{t('roll.trackNow', { name: trackLabel, now: trackNow })}</span>
    {:else}
      <button type="button" title={t('roll.trackHint', { name: trackLabel, now: trackNow })} onclick={() => dice.stat(trackLabel, trackNow, false, move)}>
        🎲 +{trackLabel}<span class="value">{signed(trackNow)}</span>
      </button>
    {/if}
  </div>
{:else if !sheet.readonly && playbook}
  <div class="rolls">
    {#if block.steadingStat}
      <label class="steading">
        {t('roll.steading', { stat: t(`roll.steadingStat.${block.steadingStat}`) })}
        <select value={steading} onchange={(event) => (picked = Number(event.currentTarget.value))} aria-label={t(`roll.steadingStat.${block.steadingStat}`)}>
          {#each [-3, -2, -1, 0, 1, 2, 3] as n (n)}<option value={n}>{signed(n)}</option>{/each}
        </select>
      </label>
      {#if prefill?.lacking && picked === undefined}<span class="lacking">{t('steading.lackingRoll')}</span>{/if}
      <button type="button" onclick={() => dice.stat(t(`roll.steadingStat.${block.steadingStat}`), steading, false, move)}>🎲 {t('roll.roll')}</button>
    {:else}
      {#each rollOptions(block) as stat (stat ?? 'none')}
        {@const value = stat ? characterStat(playbook, sheet.values, stat) : { score: 0, debility: false }}
        <button
          type="button"
          class:hindered={value.debility}
          disabled={value.score === undefined}
          title={value.score === undefined ? t('roll.noScore', { stat: stat ?? '' }) : value.debility ? t('roll.hindered') : t('dice.rollStat', { stat: stat ?? '2d6' })}
          onclick={() => roll(stat)}
        >
          🎲 {stat ? `+${stat}` : t('roll.noStat')}{#if stat && value.score !== undefined}<span class="value">{signed(value.score)}</span>{/if}
        </button>
      {/each}
    {/if}
  </div>
{/if}

<style>
  .lacking {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .rolls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
    margin: var(--space-1) 0 var(--space-2);
  }
  button {
    font: inherit;
    font-size: var(--font-size-small);
    font-weight: 600;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  button:hover:not(:disabled) {
    background: var(--color-accent);
    color: var(--color-on-accent);
  }
  button:disabled {
    border-color: var(--color-line);
    color: var(--color-muted);
    cursor: default;
  }
  button.hindered {
    border-color: var(--color-bad);
    color: var(--color-bad);
  }
  .value {
    margin-left: 0.35em;
    font-weight: 700;
  }
  .steading {
    font-size: var(--font-size-small);
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }
  select {
    font: inherit;
  }
</style>
