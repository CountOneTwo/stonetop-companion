<!--
  Making a monster step by step (step 6.5, decided 2026-12-06, the user; Book I p. 392–403): the book's
  11 steps, one per screen, with numbered step buttons and Back / Next (Finish on the last), like
  character creation. HP, armor and damage are worked out from the book's tables and the answers: the
  reasoning is shown, the number can be changed by hand (↺ puts the worked-out one back). Quick mode
  (a switch on the first step) does only Concept + HP, armor, damage. The Concept step offers Book II's
  per-type tables (core/monsterTypes.ts): pick a type, then pick or 🎲 roll; a pick fills in tags,
  numbers, the instinct, qualities or moves. The monster is a library entry, saved as you go; below the
  steps it shows as it will be printed. Opened from the GM screen, Finish offers to add it to the fight.
-->
<script lang="ts">
  import { onDestroy, untrack } from 'svelte'
  import {
    armorBases, armorOf, attackExtras, attackNatures, buildMonster, chooseType, damageOf, damageText, hpExtras, hpOf, natures, newAnswers, newAttack,
    notables, organizations, ranges, sizes, stepsOf, suggestedRange, togglePick, type AttackAnswers, type MonsterAnswers, type Part,
  } from '../../../core/monsterMaking'
  import { monsterTypes, rollMakingTable, type MakingTable } from '../../../core/monsterTypes'
  import { addOpponents } from '../../../core/opponents'
  import { germanTag } from '../../../core/customItems'
  import { updateCampaign } from '../../../core/campaigns'
  import { textIn, type DamageRoll, type Entry, type LocalizedText } from '../../../core/model'
  import { getEntry } from '../../../content/library'
  import { loadCampaign, saveCampaign } from '../../../storage/campaignStore'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import BookText from '../../blocks/BookText.svelte'
  import Dialog from '../../blocks/Dialog.svelte'
  import EntryCard from '../../blocks/EntryCard.svelte'
  import { provideSheet } from '../../blocks/sheetContext'
  import { deleteCustom, saveCustom } from '../../customLibrary.svelte'
  import { database } from '../../database'
  import { go } from '../../router.svelte'
  import TopBar from '../TopBar.svelte'

  let { entryId, campaignId }: { entryId: string; campaignId?: string } = $props()
  const original = untrack(() => getEntry(entryId))
  const editable = original?.kind === 'monster' && original.source.type === 'custom'
  const plain = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
  let a: MonsterAnswers = $state(original?.making ? { ...newAnswers(), ...plain(original.making) } : { ...newAnswers(), name: original ? original.name.en : '' })

  provideSheet({ values: {}, readonly: true, set: () => {}, entry: getEntry })

  const lang = $derived(bookLanguage())
  const types = monsterTypes(getEntry)
  const type = $derived(types.find((x) => x.id === a.typeId))
  const steps = $derived(stepsOf(a))
  const at = $derived(Math.min(Math.max(a.step, 0), steps.length - 1))
  // On a phone the step buttons scroll sideways: keep the current one in view (step 7.1).
  let stepRow: HTMLOListElement | undefined = $state()
  $effect(() => {
    void at
    stepRow?.querySelector('[aria-current="step"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })
  const step = $derived(steps[at])
  const hp = $derived(hpOf(a))
  const armor = $derived(armorOf(a))

  /** What was picked from the type's tables, for the concept line. */
  const pickSummary = $derived(
    type ? { type: type.name, picks: type.tables.flatMap((table) => table.options.filter((o) => a.picks[table.id]?.includes(o.id)).map((o) => o.text)) } : undefined,
  )
  const preview: Entry = $derived(buildMonster(plain(a), entryId, pickSummary ? plain(pickSummary) : undefined))

  // The id kept: on leaving, the props are already gone when onDestroy runs.
  const startedId = untrack(() => entryId)
  let saving: Promise<void> = Promise.resolve()
  function save(): Promise<void> {
    if (!editable) return Promise.resolve()
    const entry = buildMonster(plain(a), startedId, pickSummary ? plain(pickSummary) : undefined)
    saving = saving.then(() => saveCustom(entry)).catch(() => {})
    return saving
  }
  // A monster left untouched (as "+ Monster" made it) is deleted on leaving, not kept as an empty
  // "New monster" (decided 2026-12-07, the user).
  const untouched = (x: MonsterAnswers) => JSON.stringify({ ...plain(x), step: 0 })
  const fresh = untouched({ ...newAnswers(), name: t('monster.newName') })
  const startedFresh = untrack(() => untouched(a)) === fresh
  let finished = false
  onDestroy(() => {
    if (editable && startedFresh && !finished && untouched(a) === fresh) void saving.then(() => deleteCustom(startedId))
    else void save()
  })

  function goTo(n: number) {
    a.step = n
    void save()
    window.scrollTo(0, 0)
  }

  // Concept: types and their tables.
  function setType(id: string) {
    a = chooseType(plain(a), types.find((x) => x.id === id), type ? plain(type) : undefined)
  }
  function toggle(table: MakingTable, optionId: string) {
    const option = table.options.find((o) => o.id === optionId)
    if (!option) return
    const now = a.picks[table.id] ?? []
    let next = plain(a)
    if (!now.includes(optionId) && now.length >= table.pick) {
      // Over the limit: the oldest pick makes room.
      const oldest = table.options.find((o) => o.id === now[0])
      if (oldest) next = togglePick(next, table.id, oldest, false)
    }
    a = togglePick(next, table.id, option, !now.includes(optionId))
  }
  function roll(table: MakingTable) {
    let next = plain(a)
    for (const id of next.picks[table.id] ?? []) {
      const option = table.options.find((o) => o.id === id)
      if (option) next = togglePick(next, table.id, option, false)
    }
    for (const id of rollMakingTable(table)) {
      const option = table.options.find((o) => o.id === id)
      if (option) next = togglePick(next, table.id, option, true)
    }
    a = next
  }

  const toggleIn = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])
  const partText = (part: Part, scope: string) => `${t(`monster.${scope}.${part.key}`)}${part.amount ? `: ${part.amount}` : ''}`

  // Lines (qualities, moves): one text for both languages once changed.
  const lineText = (text: LocalizedText) => textIn(text, lang)
  function setLine(list: 'qualities' | 'moves', i: number, value: string) {
    a[list][i] = { en: value }
  }

  // Damage changed by hand.
  function editDamage(attack: AttackAnswers, worked: DamageRoll) {
    attack.edited = plain({ ...worked, label: undefined })
  }
  const tagList = (roll: DamageRoll) => roll.tags.join(', ')
  function setTags(attack: AttackAnswers, value: string) {
    if (attack.edited) attack.edited.tags = value.split(',').map((s) => s.trim()).filter(Boolean)
  }

  // Finish; from the GM screen, the fight.
  let fightOpen = $state(false)
  let count = $state(1)
  async function finish() {
    finished = true
    a.step = 0
    await save()
    if (campaignId) fightOpen = true
    else go({ screen: 'library' })
  }
  async function addToFight() {
    const campaign = campaignId ? await loadCampaign(database, campaignId) : undefined
    const entry = getEntry(entryId)
    if (campaign && entry) await saveCampaign(database, updateCampaign(campaign, { opponents: addOpponents(campaign.opponents ?? [], entry, Math.max(1, Math.min(20, Math.round(count) || 1))) }))
    if (campaignId) go({ screen: 'campaign', campaignId })
  }
  function skipFight() {
    if (campaignId) go({ screen: 'campaign', campaignId })
  }
</script>

<TopBar title={t('monster.title')} back />
<main class="page">
  {#if !editable}
    <p>{t('common.notFound')}</p>
  {:else}
    <ol class="steps" bind:this={stepRow} aria-label={t('monster.steps')}>
      {#each steps as s, n (s)}
        <li><button type="button" class:current={n === at} aria-current={n === at ? 'step' : undefined} title={t(`monster.step.${s}`)} onclick={() => goTo(n)}>{n + 1}</button></li>
      {/each}
    </ol>
    <h2>{t('creation.stepOf', { n: at + 1, total: steps.length })}: {t(`monster.step.${step}`)}</h2>
    <p class="hint">{t(`monster.hint.${step}`)}</p>

    <div class="step">
      {#if step === 'concept'}
        <label class="switch"><input type="checkbox" checked={a.quick} onchange={(e) => { a.quick = e.currentTarget.checked; a.step = 0 }} /> {t('monster.quick')}</label>
        {#if a.quick}
          <label class="field">{t('monster.name')} <input type="text" bind:value={a.name} /></label>
        {/if}
        <label class="field">{t('monster.concept')} <textarea rows="3" bind:value={a.concept}></textarea></label>
        <label class="field">{t('monster.type')}
          <select value={a.typeId ?? ''} onchange={(e) => setType(e.currentTarget.value)}>
            <option value="">{t('monster.noType')}</option>
            {#each types as x (x.id)}<option value={x.id}>{textIn(x.name, lang)} ({t('source.bookPage', { book: 'II', page: x.page })})</option>{/each}
          </select>
        </label>
        {#if type}
          <p class="type-hint"><BookText text={type.hint} /></p>
          {#each type.tables as table (table.id)}
            <fieldset class="table">
              <legend>
                <BookText text={table.heading} /> <span class="muted">({`1d${table.die}`}{table.pick > 1 ? ` · ${t('fight.pickUpTo', { count: table.pick })}` : ''})</span>
                <button type="button" class="roll" title={t('fight.rollTable')} aria-label={t('fight.rollTable')} onclick={() => roll(table)}>🎲</button>
              </legend>
              <div class="options">
                {#each table.options as option (option.id)}
                  {@const on = (a.picks[table.id] ?? []).includes(option.id)}
                  {#if option.rollTwice}
                    <span class="chip twice"><span class="roll-no">{option.roll}</span> <BookText text={option.text} /> ({t('monster.rolledOnly')})</span>
                  {:else}
                    <button type="button" class="chip" class:on aria-pressed={on} onclick={() => toggle(table, option.id)}><span class="roll-no">{option.roll}</span> <BookText text={option.text} /></button>
                  {/if}
                {/each}
              </div>
            </fieldset>
          {/each}
        {/if}
      {:else if step === 'name'}
        <label class="field">{t('monster.name')} <input type="text" bind:value={a.name} /></label>
      {:else if step === 'tags'}
        <fieldset class="group"><legend>{t('monster.q.organization')}</legend>
          {#each organizations as o (o)}<label class="pick"><input type="radio" name="org" checked={a.organization === o} onchange={() => (a.organization = o)} /> {t(`monster.org.${o}`)}</label>{/each}
        </fieldset>
        <fieldset class="group"><legend>{t('monster.q.size')}</legend>
          {#each sizes as s (s)}<label class="pick"><input type="radio" name="size" checked={a.size === s} onchange={() => (a.size = s)} /> {t(`monster.size.${s}`)}</label>{/each}
        </fieldset>
        <fieldset class="group"><legend>{t('monster.q.nature')}</legend>
          {#each natures as n (n)}<label class="pick"><input type="checkbox" checked={a.nature.includes(n)} onchange={() => (a.nature = toggleIn(a.nature, n))} /> {t(`monster.nature.${n}`)}</label>{/each}
        </fieldset>
        <fieldset class="group"><legend>{t('monster.q.notable')}</legend>
          {#each notables as n (n)}<label class="pick"><input type="checkbox" checked={a.notable.includes(n)} onchange={() => (a.notable = toggleIn(a.notable, n))} /> {t(`monster.notable.${n}`)}</label>{/each}
        </fieldset>
        <label class="field">{t('monster.ownTags')} <input type="text" bind:value={a.ownTags} placeholder={t('monster.ownTagsPlaceholder')} /></label>
      {:else if step === 'hp'}
        <fieldset class="group"><legend>{t('monster.q.organization')}</legend>
          {#each organizations as o (o)}<label class="pick"><input type="radio" name="org" checked={a.organization === o} onchange={() => (a.organization = o)} /> {t(`monster.org.${o}`)}</label>{/each}
        </fieldset>
        <fieldset class="group"><legend>{t('monster.q.size')}</legend>
          {#each sizes as s (s)}<label class="pick"><input type="radio" name="size" checked={a.size === s} onchange={() => (a.size = s)} /> {t(`monster.size.${s}`)}</label>{/each}
        </fieldset>
        <fieldset class="group"><legend>{t('monster.q.else')}</legend>
          {#each hpExtras as x (x)}<label class="pick"><input type="checkbox" checked={a.hpExtras.includes(x)} onchange={() => (a.hpExtras = toggleIn(a.hpExtras, x))} /> {t(`monster.hp.${x}`)}</label>{/each}
        </fieldset>
        <div class="result">
          <ul class="parts">{#each hp.parts as part (part.key)}<li>{partText(part, 'part')}</li>{/each}</ul>
          <label class="number">HP <input type="number" min="1" value={hp.value} oninput={(e) => (a.hp = Math.max(1, Math.round(Number(e.currentTarget.value)) || 1))} /></label>
          {#if a.hp !== undefined && a.hp !== hp.worked}<button type="button" class="quiet" onclick={() => (a.hp = undefined)}>↺ {t('monster.workedOut', { value: hp.worked })}</button>{/if}
        </div>
      {:else if step === 'armor'}
        <fieldset class="group"><legend>{t('monster.q.armor')}</legend>
          {#each armorBases as n (n)}<label class="pick"><input type="radio" name="armor" checked={a.armorBase === n} onchange={() => (a.armorBase = n)} /> {t(`monster.part.armor.${n}`)} ({n})</label>{/each}
        </fieldset>
        <fieldset class="group"><legend>{t('monster.q.else')}</legend>
          <label class="pick"><input type="checkbox" checked={a.size === 'tiny'} disabled /> {t('monster.part.armor.tiny')} (+1)</label>
          <label class="pick"><input type="checkbox" checked={a.armorExtras.includes('shield')} onchange={() => (a.armorExtras = toggleIn(a.armorExtras, 'shield'))} /> {t('monster.part.armor.shield')} (+1)</label>
          <label class="pick"><input type="checkbox" checked={a.armorExtras.includes('skilled')} onchange={() => (a.armorExtras = toggleIn(a.armorExtras, 'skilled'))} /> {t('monster.part.armor.skilled')} (+1)</label>
          <label class="pick"><input type="checkbox" checked={a.hpExtras.includes('noVitals')} onchange={() => (a.hpExtras = toggleIn(a.hpExtras, 'noVitals'))} /> {t('monster.part.armor.noVitals')} (+1)</label>
        </fieldset>
        <label class="field">{t('monster.armorNote')} <input type="text" value={lineText(a.armorNote)} oninput={(e) => (a.armorNote = { en: e.currentTarget.value })} placeholder={t('monster.armorNotePlaceholder')} /></label>
        <div class="result">
          <ul class="parts">{#each armor.parts as part (part.key)}<li>{partText(part, 'part')}</li>{/each}</ul>
          <label class="number">{t('sheet.armor')} <input type="number" min="0" value={armor.value} oninput={(e) => (a.armor = Math.max(0, Math.round(Number(e.currentTarget.value)) || 0))} /></label>
          {#if a.armor !== undefined && a.armor !== armor.worked}<button type="button" class="quiet" onclick={() => (a.armor = undefined)}>↺ {t('monster.workedOut', { value: armor.worked })}</button>{/if}
        </div>
      {:else if step === 'damage'}
        {#if a.quick}
          <fieldset class="group"><legend>{t('monster.q.organization')}</legend>
            {#each organizations as o (o)}<label class="pick"><input type="radio" name="org" checked={a.organization === o} onchange={() => (a.organization = o)} /> {t(`monster.org.${o}`)}</label>{/each}
          </fieldset>
        {/if}
        {#each a.attacks as attack, i (i)}
          {@const damage = damageOf(a, attack)}
          <section class="attack">
            <label class="field">{t('monster.attackName')} <input type="text" value={lineText(attack.name)} oninput={(e) => (attack.name = { en: e.currentTarget.value })} placeholder={t('monster.attackPlaceholder')} /></label>
            <fieldset class="group"><legend>{t('monster.q.range')}</legend>
              {#each ranges as r (r)}<label class="pick"><input type="checkbox" checked={attack.ranges.includes(r)} onchange={() => (attack.ranges = toggleIn(attack.ranges, r))} /> {t(`monster.range.${r}`)}</label>{/each}
              {#if suggestedRange(a, attack)}
                {@const suggested = suggestedRange(a, attack) ?? []}
                <p class="suggest">{t(`monster.rangeHint.${a.size}`)} <button type="button" class="quiet" onclick={() => { attack.ranges = suggested; attack.rangeFor = a.size }}>{t('monster.rangeApply', { ranges: suggested.map((r) => (lang === 'de' ? germanTag(r) : r)).join(', ') })}</button></p>
              {/if}
            </fieldset>
            <fieldset class="group"><legend>{t('monster.q.attack')}</legend>
              {#each attackNatures as n (n)}<label class="pick"><input type="checkbox" checked={attack.nature.includes(n)} onchange={() => (attack.nature = toggleIn(attack.nature, n))} /> {t(`monster.attack.${n}`)}</label>{/each}
            </fieldset>
            <fieldset class="group"><legend>{t('monster.q.else')}</legend>
              {#each attackExtras as x (x)}<label class="pick"><input type="checkbox" checked={attack.extras.includes(x)} onchange={() => (attack.extras = toggleIn(attack.extras, x))} /> {t(`monster.extra.${x}`)}</label>{/each}
            </fieldset>
            <div class="result">
              <ul class="parts">{#each damage.parts as part (part.key)}<li>{partText(part, 'part')}</li>{/each}</ul>
              <p class="line"><strong>{t('overview.damage')}:</strong> <BookText text={{ en: damageText(damage.value, false), de: damageText(damage.value, true) }} /></p>
              {#if attack.edited}
                <div class="edit">
                  <label class="field">{t('monster.dice')} <input type="text" bind:value={attack.edited.dice} /></label>
                  <label class="field">+ <input type="number" value={attack.edited.bonus ?? 0} oninput={(e) => attack.edited && (attack.edited.bonus = Math.round(Number(e.currentTarget.value)) || undefined)} /></label>
                  <label class="field">{t('monster.piercing')} <input type="number" min="0" value={attack.edited.piercing ?? 0} oninput={(e) => attack.edited && (attack.edited.piercing = Math.max(0, Math.round(Number(e.currentTarget.value)) || 0) || undefined)} /></label>
                  <label class="field">{t('monster.advantage')}
                    <select value={attack.edited.advantage ?? ''} onchange={(e) => attack.edited && (attack.edited.advantage = (e.currentTarget.value || undefined) as DamageRoll['advantage'])}>
                      <option value="">–</option><option value="advantage">{t('monster.withAdvantage')}</option><option value="disadvantage">{t('monster.withDisadvantage')}</option>
                    </select>
                  </label>
                  <label class="field wide">{t('monster.tags')} <input type="text" value={tagList(attack.edited)} onchange={(e) => setTags(attack, e.currentTarget.value)} /></label>
                </div>
                <button type="button" class="quiet" onclick={() => (attack.edited = undefined)}>↺ {t('monster.workedOut', { value: damageText(damage.worked, lang === 'de').replace(/<[^>]+>/g, '') })}</button>
              {:else}
                <button type="button" class="quiet" onclick={() => editDamage(attack, damage.worked)}>✎ {t('monster.byHand')}</button>
              {/if}
            </div>
            {#if a.attacks.length > 1}<button type="button" class="quiet" onclick={() => a.attacks.splice(i, 1)}>✕ {t('monster.removeAttack')}</button>{/if}
          </section>
        {/each}
        <button type="button" class="secondary" onclick={() => a.attacks.push(newAttack())}>+ {t('monster.addAttack')}</button>
      {:else if step === 'qualities' || step === 'moves'}
        {@const list = step === 'qualities' ? 'qualities' : 'moves'}
        <ul class="lines">
          {#each a[list] as line, i (i)}
            <li><input type="text" value={lineText(line)} oninput={(e) => setLine(list, i, e.currentTarget.value)} aria-label={t(`monster.step.${step}`)} /><button type="button" class="quiet" title={t('library.removeBlock')} onclick={() => a[list].splice(i, 1)}>✕</button></li>
          {/each}
        </ul>
        <button type="button" class="secondary" onclick={() => a[list].push({ en: '' })}>+ {t(step === 'qualities' ? 'monster.addQuality' : 'monster.addMove')}</button>
      {:else if step === 'instinct'}
        <label class="field">{t('monster.step.instinct')} <input type="text" value={lineText(a.instinct)} oninput={(e) => (a.instinct = { en: e.currentTarget.value })} placeholder={t('monster.instinctPlaceholder')} /></label>
      {:else if step === 'description'}
        <label class="field">{t('monster.step.description')} <textarea rows="6" bind:value={a.description}></textarea></label>
      {:else if step === 'optional'}
        <label class="field">{t('monster.interesting')} <textarea rows="3" bind:value={a.interesting}></textarea></label>
        <label class="field">{t('monster.useful')} <textarea rows="3" bind:value={a.useful}></textarea></label>
        <label class="field">{t('monster.lore')} <textarea rows="4" bind:value={a.lore}></textarea></label>
      {/if}
    </div>

    <div class="buttons">
      <button type="button" disabled={at === 0} onclick={() => goTo(at - 1)}>‹ {t('creation.back')}</button>
      {#if at < steps.length - 1}
        <button type="button" class="next" onclick={() => goTo(at + 1)}>{t('creation.next')} ›</button>
      {:else}
        <button type="button" class="next" onclick={finish}>{t('monster.finish')}</button>
      {/if}
    </div>
    <p class="later">{a.quick ? t('monster.quickLater') : t('creation.later')}</p>

    <h3>{t('monster.preview')}</h3>
    <EntryCard entry={preview} />
  {/if}
</main>

<Dialog title={t('monster.addToFight')} bind:open={fightOpen} confirmLabel={t('fight.add')} onconfirm={addToFight}>
  <p>{t('monster.addToFightText', { name: a.name })}</p>
  <label class="field">{t('fight.count')} <input type="number" min="1" max="20" bind:value={count} /></label>
  <button type="button" class="quiet" onclick={skipFight}>{t('monster.notNow')}</button>
</Dialog>

<style>
  .page {
    max-width: 44rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--space-6);
  }
  .steps {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    margin: 0 0 var(--space-2);
    padding: 0;
  }
  .steps button {
    width: 2rem;
    height: 2rem;
    border-radius: 50%;
    border: 1px solid var(--color-line);
    background: var(--color-card);
    color: var(--color-ink);
    font: inherit;
    font-size: var(--font-size-small);
    cursor: pointer;
  }
  /* Touch screens: round 44px step buttons in one row that scrolls sideways (step 7.1). */
  @media (pointer: coarse) {
    .steps {
      flex-wrap: nowrap;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .steps li {
      flex: none;
    }
    .steps button {
      width: var(--tap-size);
      height: var(--tap-size);
    }
  }
  .steps button.current {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  h2 {
    margin: 0 0 var(--space-1);
    font-size: var(--font-size-large);
  }
  h3 {
    margin: var(--space-5) 0 var(--space-2);
    color: var(--color-muted);
    font-size: var(--font-size-normal);
  }
  .hint,
  .later,
  .suggest,
  .type-hint {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .step {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .field input,
  .field textarea,
  .field select,
  .lines input {
    font: inherit;
    font-size: var(--font-size-normal);
    padding: var(--space-1) var(--space-2);
    color: var(--color-ink);
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
  }
  .switch {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }
  .group,
  .table {
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    margin: 0;
    padding: var(--space-1) var(--space-2) var(--space-2);
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
  }
  legend {
    font-weight: 700;
    padding: 0 var(--space-1);
  }
  .pick {
    display: flex;
    gap: var(--space-1);
    align-items: center;
    min-height: 2rem;
  }
  .muted {
    font-weight: normal;
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .roll {
    font: inherit;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    cursor: pointer;
    margin-left: var(--space-1);
  }
  .options {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    width: 100%;
  }
  .chip {
    font: inherit;
    font-size: var(--font-size-small);
    text-align: left;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
  }
  .chip.on {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  .chip.twice {
    cursor: default;
    color: var(--color-muted);
    border-style: dashed;
  }
  .roll-no {
    font-weight: 700;
    opacity: 0.7;
  }
  .result {
    background: var(--color-card);
    border-left: 4px solid var(--color-accent);
    border-radius: var(--radius-small);
    padding: var(--space-2) var(--space-3);
  }
  .parts {
    margin: 0 0 var(--space-2);
    padding-left: var(--space-4);
    font-size: var(--font-size-small);
  }
  .number {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    font-weight: 700;
  }
  .number input {
    font: inherit;
    width: 5rem;
    padding: var(--space-1);
  }
  .line {
    margin: 0 0 var(--space-1);
  }
  .edit {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
    gap: var(--space-2);
    margin-bottom: var(--space-1);
  }
  .edit .wide {
    grid-column: 1 / -1;
  }
  .edit input,
  .edit select {
    width: 100%;
    box-sizing: border-box;
  }
  .attack {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding-bottom: var(--space-3);
    border-bottom: 1px solid var(--color-line);
  }
  .lines {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .lines li {
    display: flex;
    gap: var(--space-2);
  }
  .lines input {
    flex: 1;
    min-width: 0;
  }
  .buttons {
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
    margin-top: var(--space-4);
  }
  .buttons button {
    font: inherit;
    white-space: nowrap;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-accent);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  .buttons button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .buttons .next {
    background: var(--color-accent);
    color: var(--color-on-accent);
  }
  .secondary {
    align-self: flex-start;
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-accent);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  .quiet {
    border: none;
    background: none;
    color: var(--color-muted);
    text-decoration: underline;
    cursor: pointer;
    padding: 0;
    font: inherit;
    font-size: var(--font-size-small);
  }
</style>
