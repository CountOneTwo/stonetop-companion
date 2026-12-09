<!--
  The steading (step 8.3, INTERFACE.md B5): Stonetop's own playbook (Book I p. 154–165), kept with the
  campaign on this device. Shown as a tab on the GM screen, a screen of its own for a campaign you play
  in, and a column on the character screen (`narrow`: one column of sections). Every part as in the
  book: size, the four stats and Surplus (with what each means), the debilities, resources and
  fortifications, places of interest, the improvements with their requirements to tick off (marking
  one done applies what it can: stats, a line on the lists), common assets and coins, residents and
  neighbors, the content lists and notes. ⇩ Export and Import share it by file.
  Changed in step 8.5b (decided 2026-12-07, the user): the sheet's own parts (StepTile, Tick); each stat
  says where its number comes from; removed lines come back from a list; improvements sorted by state,
  folded with their effect, the GM can hide some; the content lists are on the GM's Reference tab
  (players read them here). Every section has the strip of notes (RailCard, step 8.5c).
-->
<script lang="ts">
  import { onMount } from 'svelte'
  import {
    effectSummary,
    improvementState,
    linesToAdd,
    statBreakdown,
    groupMet,
    lineText,
    makeSteadingFile,
    markImprovementDone,
    newLineId,
    npcOccupation,
    readSteadingFile,
    requirementsMet,
    steadingData,
    tickKey,
    toggleTick,
    type Coins,
    type Improvement,
    type Steading,
    type SteadingLine,
    type SteadingNpc,
    type SteadingStatId,
    type ListName,
  } from '../../../core/steading'
  import StepTile from '../../blocks/StepTile.svelte'
  import { saveNumberWhileTyping } from '../../pendingSaves'
  import { mergeSteadingFile, steadingSync } from '../../syncFiles'
  import { summaryText } from '../../merging.svelte'
  import Tick from '../../blocks/Tick.svelte'
  import Dialog from '../../blocks/Dialog.svelte'
  import RailCard from '../../blocks/RailCard.svelte'
  import { textIn } from '../../../core/model'
  import { exportFileName } from '../../../core/characterFile'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import BookText from '../../blocks/BookText.svelte'
  import { download } from '../../characterFiles'
  import { steadings } from '../../steadings.svelte'
  import SeasonCard from './SeasonCard.svelte'

  let { campaignId, narrow = false, gm = false }: { campaignId: string; narrow?: boolean; gm?: boolean } = $props()
  onMount(() => {
    void steadings.load(campaignId)
  })
  const s = $derived(steadings.current[campaignId])
  const lang = $derived(bookLanguage())
  const tx = (text: { en: string; de?: string }) => textIn(text, lang)
  const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`)
  const [low, high] = steadingData.statRange

  /** Changes the steading; `soon` while typing. */
  function change(update: Partial<Steading>, soon = false) {
    if (s) steadings.change(campaignId, { ...s, ...update }, soon)
  }
  const setStat = (id: SteadingStatId, value: number) => change({ stats: { ...s!.stats, [id]: Math.max(low, Math.min(high, value)) } })
  /** Which stat's "where it comes from" is open (a tap; hovering shows it as a tooltip). */
  let why: SteadingStatId | 'surplus' | '' = $state('')
  const breakdownText = (id: SteadingStatId) => {
    const b = statBreakdown(s!, id)
    return [
      t(b.startReason === 'township' ? 'steading.startTownship' : 'steading.start', { value: signed(b.start) }),
      ...b.improvements.map((i) => `${tx(i.name)} ${signed(i.by)}`),
      ...(b.byHand ? [t('steading.byHand', { value: signed(b.byHand) })] : []),
      ...(b.roll !== undefined ? [t('steading.rollsAt', { value: signed(b.roll) })] : []),
    ]
  }
  const toggleDebility = (id: string) => change({ debilities: s!.debilities.includes(id) ? s!.debilities.filter((d) => d !== id) : [...s!.debilities, id] })

  // Lists of lines: resources, fortifications, places, assets.
  const bookLists = { resources: steadingData.resources, fortifications: steadingData.fortifications, places: steadingData.places, assets: steadingData.assets }
  const lineChange = (list: ListName, id: string, update: Partial<SteadingLine>, soon = false) => change({ [list]: s![list].map((l) => (l.id === id ? { ...l, ...update } : l)) }, soon)
  const lineRemove = (list: ListName, id: string) => change({ [list]: s![list].filter((l) => l.id !== id) })
  let adding: Record<ListName, string> = $state({ resources: '', fortifications: '', places: '', assets: '' })
  /** A line from the book (or of an improvement done) put back on its list. */
  function lineBack(list: ListName, id: string) {
    const line = linesToAdd(s!, list).find((l) => l.id === id)
    if (line) change({ [list]: [...s![list], line.key && s![list].some((l) => l.id === line.id) ? { ...line, id: newLineId() } : line] })
  }
  function lineAdd(list: ListName) {
    const text = adding[list].trim()
    if (!text) return
    change({ [list]: [...s![list], { id: newLineId(), text }] })
    adding[list] = ''
  }

  // Improvements.
  let openImprovement = $state('')
  const progressOf = (improvement: Improvement) => s?.improvements[improvement.id]
  const ticked = (improvement: Improvement, key: string) => progressOf(improvement)?.ticks.includes(key) ?? false
  const tickCount = (improvement: Improvement) => progressOf(improvement)?.ticks.length ?? 0
  const tick = (improvement: Improvement, key: string) => change({ improvements: { ...s!.improvements, [improvement.id]: toggleTick(progressOf(improvement), key) } })
  const setDone = (improvement: Improvement, done: boolean) => s && steadings.change(campaignId, markImprovementDone(s, improvement, done))
  const setHidden = (improvement: Improvement, hidden: boolean) =>
    change({ hiddenImprovements: hidden ? [...s!.hiddenImprovements, improvement.id] : s!.hiddenImprovements.filter((id) => id !== improvement.id) })
  const byState = (state: ReturnType<typeof improvementState>) => (s ? steadingData.improvements.filter((i) => improvementState(s, i) === state) : [])
  let customName = $state('')
  function addCustom() {
    if (!customName.trim()) return
    change({ customImprovements: [...s!.customImprovements, { id: newLineId(), name: customName.trim() }] })
    customName = ''
  }
  const customChange = (id: string, update: Record<string, unknown>, soon = false) => change({ customImprovements: s!.customImprovements.map((c) => (c.id === id ? { ...c, ...update } : c)) }, soon)

  // Coins.
  const coinParts: (keyof Coins)[] = ['purses', 'handfuls', 'coins']
  const setCoin = (metal: 'silver' | 'gold', part: keyof Coins, value: number) => change({ [metal]: { ...s![metal], [part]: Math.max(0, Math.round(value) || 0) } })

  // Residents and neighbors.
  type NpcList = 'residents' | 'neighbors'
  const npcChange = (list: NpcList, id: string, update: Partial<SteadingNpc>, soon = true) => change({ [list]: s![list].map((n) => (n.id === id ? { ...n, ...update } : n)) }, soon)
  const npcAdd = (list: NpcList) => change({ [list]: [...s![list], { id: newLineId(), name: '' }] })
  const npcRemove = (list: NpcList, npc: SteadingNpc) => {
    if (!npc.name.trim() || confirm(t('steading.removeNpc', { name: npc.name }))) change({ [list]: s![list].filter((n) => n.id !== npc.id) })
  }
  /** A name from the book's list (Stonetop's, or the neighbor's home), not given yet. */
  function rollName(list: NpcList, npc: SteadingNpc) {
    const home = (npc.home ?? '').toLowerCase()
    const listId = list === 'residents' ? 'stonetop' : (steadingData.nameLists.find((l) => home && (l.label.en.toLowerCase().includes(home) || (l.label.de ?? '').toLowerCase().includes(home)))?.id ?? 'stonetop')
    const used = new Set([...s!.residents, ...s!.neighbors].map((n) => n.name))
    const free = steadingData.names[listId].filter((name) => !used.has(name))
    if (free.length) npcChange(list, npc.id, { name: free[Math.floor(Math.random() * free.length)] }, false)
  }
  const homes = $derived(steadingData.nameLists.filter((l) => l.id !== 'stonetop').map((l) => tx(l.label)).concat([lang === 'de' ? 'Gordins Grube' : "Gordin's Delve", lang === 'de' ? 'Barrierepass' : 'Barrier Pass']))

  // The steading's own file.
  let fileInput: HTMLInputElement | undefined = $state()
  let message = $state('')
  async function exportFile() {
    if (!s) return
    const name = steadings.names[campaignId] ?? 'steading'
    // With the steading's stamps (Phase 11.2), so the other side's import merges.
    await steadings.flush(campaignId)
    const sync = await steadingSync(campaignId)
    download(exportFileName(name).replace(/\.stonetop\.json$/, '.steading.json'), makeSteadingFile(name, s, sync))
  }
  // Merged, not replaced (Phase 11.2): for each value the newer one stays. It asks first, in the app's
  // own window (decided 2026-12-09, never the browser's yes/no box).
  let steadingText = ''
  let steadingImportOpen = $state(false)
  async function importFile(file: File | undefined) {
    if (!file) return
    const text = await file.text()
    if (fileInput) fileInput.value = ''
    if (!readSteadingFile(text)) {
      message = t('steading.importError')
      return
    }
    steadingText = text
    steadingImportOpen = true
  }
  async function mergeImported() {
    try {
      const summary = await mergeSteadingFile(campaignId, steadingText)
      message = summary ? `${t('steading.imported')} ${summaryText(summary)}` : t('steading.importError')
    } catch (error) {
      message = `${t('steading.importError')} ${String(error)}`
    }
    steadingText = ''
  }
</script>

{#if s}
  <div class="steading" class:narrow>
    <!-- Size, stats, Surplus, debilities -->
    <section class="card stats-card">
      <RailCard noteKey={'steading:stats'}>
        <h2>{t('steading.title')}</h2>
        <label class="size">
          {t('steading.size')}
          <select value={s.size} onchange={(e) => change({ size: e.currentTarget.value })}>
            {#each steadingData.sizes as size (size.id)}<option value={size.id}>{tx(size.label)} ({size.people})</option>{/each}
          </select>
        </label>
        {#if steadingData.sizes.find((z) => z.id === s.size)?.effect}<p class="hint">{tx(steadingData.sizes.find((z) => z.id === s.size)!.effect!)}</p>{/if}
        <div class="tiles">
          {#each steadingData.stats as stat (stat.id)}
            {@const b = statBreakdown(s, stat.id)}
            <StepTile name={tx(stat.label)} value={s.stats[stat.id]} min={low} max={high} signed title={breakdownText(stat.id).join('\n')} onchange={(value) => setStat(stat.id, value)}>
              <button type="button" class="why" class:changed={b.value !== b.start} aria-expanded={why === stat.id} onclick={() => (why = why === stat.id ? '' : stat.id)}>
                {t('steading.startShort', { value: signed(b.start) })}{#if b.roll !== undefined} · {t('steading.rollsAt', { value: signed(b.roll) })}{/if} ⓘ
              </button>
            </StepTile>
          {/each}
          <StepTile name={t('steading.surplus')} value={s.surplus} onchange={(value) => change({ surplus: Math.max(0, value) })}>
            <button type="button" class="why" aria-expanded={why === 'surplus'} onclick={() => (why = why === 'surplus' ? '' : 'surplus')}>{t('steading.meaning')} ⓘ</button>
          </StepTile>
        </div>
        {#if why}
          {@const stat = steadingData.stats.find((x) => x.id === why)}
          <div class="why-panel" role="note">
            {#if stat}
              <p><strong>{tx(stat.label)} {signed(s.stats[stat.id])}</strong></p>
              <ul>{#each breakdownText(stat.id) as line (line)}<li>{line}</li>{/each}</ul>
              <p class="hint">{tx(stat.meaning)}</p>
            {:else}
              <p><strong>{t('steading.surplus')} {s.surplus}</strong></p>
              <p class="hint">{tx(steadingData.surplus.meaning)}</p>
            {/if}
          </div>
        {/if}
        <h3>{t('steading.debilities')}</h3>
        <ul class="debilities">
          {#each steadingData.debilities as debility (debility.id)}
            <li>
              <span class="tick-row">
                <Tick checked={s.debilities.includes(debility.id)} label={tx(debility.label)} onclick={() => toggleDebility(debility.id)} />
                <span><strong>{tx(debility.label)}</strong>, {tx(debility.cause)}</span>
              </span>
              <span class="hint">{tx(debility.effect)}</span>
            </li>
          {/each}
        </ul>
      </RailCard>
    </section>

    <!-- The season, Seasons Change and its reminders (9.8) -->
    <section class="card"><SeasonCard {campaignId} /></section>

    <!-- Resources, fortifications, places, assets -->
    {#snippet lines(list: ListName, heading: string, note?: string)}
      {@const back = linesToAdd(s, list)}
      <section class="card">
        <RailCard noteKey={`steading:${list}`}>
          <h3>{heading}</h3>
          {#if note}<p class="hint">{note}</p>{/if}
          <ul class="lines">
            {#each s[list] as line (line.id)}
              <li class:lost={line.lost}>
                {#if line.text !== undefined}
                  <input type="text" value={line.text} aria-label={heading} oninput={(e) => lineChange(list, line.id, { text: e.currentTarget.value }, true)} />
                {:else}
                  <span class="text"><BookText text={{ en: lineText(line, bookLists[list], 'en'), de: lineText(line, bookLists[list], 'de') }} /></span>
                {/if}
                {#if list === 'places'}
                  <input type="text" class="note" value={line.note ?? ''} placeholder={t('steading.placeNote')} aria-label={t('steading.placeNote')} oninput={(e) => lineChange(list, line.id, { note: e.currentTarget.value }, true)} />
                {:else}
                  <span class="lost-toggle" title={t('steading.lostHint')}><Tick checked={!!line.lost} label={t('steading.lost')} onclick={() => lineChange(list, line.id, { lost: !line.lost })} /> {t('steading.lost')}</span>
                {/if}
                <button type="button" class="quiet compact" aria-label={t('steading.removeLine')} title={t('steading.removeLine')} onclick={() => lineRemove(list, line.id)}>×</button>
              </li>
            {/each}
          </ul>
          {#if back.length}
            <select class="back" aria-label={t('steading.addBack')} value="" onchange={(e) => { lineBack(list, e.currentTarget.value); e.currentTarget.value = '' }}>
              <option value="">+ {t('steading.addBack')} ({back.length})</option>
              {#each back as line (line.id)}<option value={line.id}>{lineText(line, bookLists[list], lang)}</option>{/each}
            </select>
          {/if}
          <form class="add" onsubmit={(e) => (e.preventDefault(), lineAdd(list))}>
            <input type="text" bind:value={adding[list]} placeholder={t('steading.addLine')} aria-label={t('steading.addLine')} />
            <button type="submit" class="compact" disabled={!adding[list].trim()}>+</button>
          </form>
        </RailCard>
      </section>
    {/snippet}
    {@render lines('resources', t('steading.resources'))}
    {@render lines('fortifications', t('steading.fortifications'))}
    {@render lines('places', t('steading.places'), t('steading.placesHint'))}

    <!-- Improvements: done, in progress, then the rest folded; the GM's hidden ones last -->
    {#snippet improvementItem(improvement: Improvement)}
      {@const progress = progressOf(improvement)}
      {@const met = requirementsMet(improvement, progress)}
      {@const hidden = s.hiddenImprovements.includes(improvement.id)}
      <li class:done={progress?.done}>
        <button type="button" class="improvement-head" aria-expanded={openImprovement === improvement.id} onclick={() => (openImprovement = openImprovement === improvement.id ? '' : improvement.id)}>
          <span class="name">{openImprovement === improvement.id ? '▾' : '▸'} {tx(improvement.name)}</span>
          <span class="status">{progress?.done ? `✓ ${t('steading.done')}` : met ? t('steading.ready') : tickCount(improvement) ? t('steading.ticked', { count: tickCount(improvement) }) : ''}</span>
          {#if openImprovement !== improvement.id}<span class="short">{effectSummary(improvement, lang)}</span>{/if}
        </button>
        {#if openImprovement === improvement.id}
          <div class="improvement-body">
            <p class="summary"><em>{tx(improvement.summary)}</em></p>
            {#each improvement.requirements as group, g (g)}
              <div class="group" class:met={groupMet(group, g, progress?.ticks ?? [])}>
                {#if group.heading}<p class="group-head">{tx(group.heading)}</p>{/if}
                {#each group.items as item, i (i)}
                  <span class="tick-row req"><Tick checked={ticked(improvement, tickKey(g, i))} label={tx(item)} onclick={() => tick(improvement, tickKey(g, i))} /> <BookText text={item} /></span>
                {/each}
              </div>
            {/each}
            <p class="effect-head"><strong>{t('steading.effect')}</strong></p>
            {#each tx(improvement.effect).split('\n') as line, i (i)}<p class="effect">{line}</p>{/each}
            <p class="buttons">
              {#if progress?.done}
                <button type="button" class="quiet compact" onclick={() => setDone(improvement, false)}>{t('steading.undone')}</button>
              {:else}
                <button type="button" class="compact" class:primary={met} onclick={() => setDone(improvement, true)}>{t('steading.markDone')}</button>
                {#if gm}<button type="button" class="quiet compact" onclick={() => setHidden(improvement, !hidden)}>{hidden ? t('steading.unhide') : t('steading.hide')}</button>{/if}
              {/if}
            </p>
            {#if !progress?.done && (improvement.stats || improvement.resource || improvement.fortification)}<p class="hint">{t('steading.markDoneHint')}</p>{/if}
          </div>
        {/if}
      </li>
    {/snippet}
    <section class="card wide-card">
      <RailCard noteKey={'steading:improvements'}>
        <h3>{t('steading.improvements')}</h3>
        <p class="hint">{tx(steadingData.improvementsNote)}</p>
        <ul class="improvements">
          {#each [...byState('done'), ...byState('progress')] as improvement (improvement.id)}{@render improvementItem(improvement)}{/each}
          {#each s.customImprovements as custom (custom.id)}
            <li class:done={custom.done}>
              <div class="custom">
                <input type="text" class="custom-name" value={custom.name} aria-label={t('steading.customName')} oninput={(e) => customChange(custom.id, { name: e.currentTarget.value }, true)} />
                <span class="tick-row"><Tick checked={!!custom.done} label={t('steading.done')} onclick={() => customChange(custom.id, { done: !custom.done })} /> {t('steading.done')}</span>
                <button type="button" class="quiet compact" aria-label={t('steading.removeLine')} onclick={() => confirm(t('steading.removeImprovement', { name: custom.name })) && change({ customImprovements: s.customImprovements.filter((c) => c.id !== custom.id) })}>×</button>
                {#each ['summary', 'requirements', 'effects'] as field (field)}
                  <label class="field">{t(`steading.custom.${field}`)}<textarea rows="2" value={(custom as Record<string, unknown>)[field] as string ?? ''} oninput={(e) => customChange(custom.id, { [field]: e.currentTarget.value }, true)}></textarea></label>
                {/each}
              </div>
            </li>
          {/each}
        </ul>
        {#if byState('new').length}
          <details class="fold" open={!byState('done').length && !byState('progress').length}>
            <summary>{t('steading.notStarted', { count: byState('new').length })}</summary>
            <ul class="improvements">{#each byState('new') as improvement (improvement.id)}{@render improvementItem(improvement)}{/each}</ul>
          </details>
        {/if}
        {#if gm && byState('hidden').length}
          <details class="fold">
            <summary>{t('steading.hidden', { count: byState('hidden').length })}</summary>
            <ul class="improvements">{#each byState('hidden') as improvement (improvement.id)}{@render improvementItem(improvement)}{/each}</ul>
          </details>
        {/if}
        <form class="add" onsubmit={(e) => (e.preventDefault(), addCustom())}>
          <input type="text" bind:value={customName} placeholder={t('steading.addImprovement')} aria-label={t('steading.addImprovement')} />
          <button type="submit" class="compact" disabled={!customName.trim()}>+</button>
        </form>
      </RailCard>
    </section>

    {@render lines('assets', t('steading.assets'), tx(steadingData.assetsNote))}
    <section class="card">
      <RailCard noteKey={'steading:coins'}>
        <h3>{t('steading.coins')}</h3>
        {#each ['silver', 'gold'] as const as metal (metal)}
          <div class="coins">
            <span class="metal">{t(`steading.${metal}`)}</span>
            {#each coinParts as part (part)}
              <label>{t(`steading.coin.${part}`)} <input type="number" min="0" value={s[metal][part]} use:saveNumberWhileTyping={(typed) => setCoin(metal, part, typed)} /></label>
            {/each}
          </div>
        {/each}
      </RailCard>
    </section>

    <!-- Residents and neighbors -->
    {#snippet npcs(list: NpcList, heading: string, note: string)}
      <section class="card wide-card">
        <RailCard noteKey={`steading:${list}`}>
          <h3>{heading}</h3>
          <p class="hint">{note}</p>
          <ul class="npcs">
            {#each s[list] as npc (npc.id)}
              <li>
                <span class="name-row">
                  <input type="text" value={npc.name} placeholder={t('steading.npc.name')} aria-label={t('steading.npc.name')} list="steading-names" oninput={(e) => npcChange(list, npc.id, { name: e.currentTarget.value })} />
                  <button type="button" class="quiet compact" title={t('steading.rollName')} aria-label={t('steading.rollName')} onclick={() => rollName(list, npc)}>🎲</button>
                  <input type="text" class="pronouns" value={npc.pronouns ?? ''} placeholder={t('steading.npc.pronouns')} aria-label={t('steading.npc.pronouns')} oninput={(e) => npcChange(list, npc.id, { pronouns: e.currentTarget.value })} />
                  <button type="button" class="quiet compact" aria-label={t('steading.removeLine')} title={t('steading.removeLine')} onclick={() => npcRemove(list, npc)}>×</button>
                </span>
                {#if list === 'neighbors'}<input type="text" value={npc.home ?? ''} placeholder={t('steading.npc.home')} aria-label={t('steading.npc.home')} list="steading-homes" oninput={(e) => npcChange(list, npc.id, { home: e.currentTarget.value })} />{/if}
                <input type="text" value={npcOccupation(npc, lang)} placeholder={t('steading.npc.occupation')} aria-label={t('steading.npc.occupation')} oninput={(e) => npcChange(list, npc.id, { occupation: e.currentTarget.value })} />
                <input type="text" value={npc.traits ?? ''} placeholder={t('steading.npc.traits')} aria-label={t('steading.npc.traits')} list="steading-traits" oninput={(e) => npcChange(list, npc.id, { traits: e.currentTarget.value })} />
              </li>
            {/each}
          </ul>
          <button type="button" class="compact" onclick={() => npcAdd(list)}>+ {t(list === 'residents' ? 'steading.addResident' : 'steading.addNeighbor')}</button>
        </RailCard>
      </section>
    {/snippet}
    {@render npcs('residents', t('steading.residents'), tx(steadingData.residentsNote))}
    {@render npcs('neighbors', t('steading.neighbors'), tx(steadingData.neighborsNote))}
    <datalist id="steading-names">{#each steadingData.names.stonetop as name (name)}<option value={name}></option>{/each}</datalist>
    <datalist id="steading-traits">{#each steadingData.traits as trait (trait)}<option value={trait}></option>{/each}</datalist>
    <datalist id="steading-homes">{#each homes as home (home)}<option value={home}></option>{/each}</datalist>

    <!-- Content: the GM writes it on the Reference tab; players read it here (step 8.5b) -->
    {#if !gm && (s.content.excluded.trim() || s.content.veiled.trim() || s.content.special.trim())}
      <section class="card">
        <RailCard noteKey={'steading:content'}>
          <h3>{t('steading.content')}</h3>
          {#each ['excluded', 'veiled', 'special'] as const as field (field)}
            {#if s.content[field].trim()}<p class="content-line"><strong>{tx(steadingData.content[field])}</strong><br />{s.content[field]}</p>{/if}
          {/each}
        </RailCard>
      </section>
    {/if}
    <section class="card">
      <RailCard noteKey={'steading:notes'}>
        <h3>{t('steading.notes')}</h3>
        <textarea rows="6" value={s.notes} aria-label={t('steading.notes')} oninput={(e) => change({ notes: e.currentTarget.value }, true)}></textarea>
        <p class="file">
          <button type="button" class="secondary compact" onclick={exportFile}>⇩ {t('steading.export')}</button>
          <button type="button" class="secondary compact" onclick={() => fileInput?.click()}>{t('steading.import')}</button>
          <input bind:this={fileInput} type="file" accept=".json,application/json" hidden onchange={(e) => importFile(e.currentTarget.files?.[0])} />
        </p>
        <p class="hint">{t('steading.fileHint')}</p>
        {#if message}<p class="message" role="status">{message}</p>{/if}
      </RailCard>
    </section>
  </div>
{:else}
  <p class="hint">{t('common.loading')}</p>
{/if}

<Dialog title={t('steading.import')} bind:open={steadingImportOpen} confirmLabel={t('syncFile.confirm')} onconfirm={mergeImported}>
  <p>{t('steading.importConfirm')}</p>
</Dialog>

<style>
  .steading {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
    gap: var(--space-3);
    align-items: start;
  }
  .steading.narrow {
    grid-template-columns: minmax(0, 1fr);
  }
  /* Buttons and fields in the app's own look, not the browser's grey (the user, 2026-12-08): buttons outlined
     in the accent like "+ Monster" elsewhere, filled when they are the main action; fields like the editors'. */
  button.compact {
    font: inherit;
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-accent);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  button.compact.quiet {
    padding: var(--space-1) var(--space-2);
  }
  button.compact.primary {
    background: var(--color-accent);
    color: var(--color-on-accent);
  }
  button.compact:hover:not(:disabled) {
    background: var(--color-tile);
  }
  button.compact.primary:hover:not(:disabled) {
    background: var(--color-accent);
    filter: brightness(1.1);
  }
  button.compact:disabled {
    opacity: 0.45;
    cursor: default;
  }
  input[type='text'],
  input[type='number'],
  select,
  textarea {
    font: inherit;
    color: var(--color-ink);
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    padding: var(--space-1) var(--space-2);
  }
  input::placeholder,
  textarea::placeholder {
    color: var(--color-muted);
  }
  button.compact:focus-visible,
  input:focus-visible,
  select:focus-visible,
  textarea:focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: 1px;
  }
  .card {
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    background: var(--color-card);
    padding: var(--space-3);
    min-width: 0;
  }
  .wide-card,
  .stats-card {
    grid-column: 1 / -1;
  }
  h2,
  h3 {
    margin: 0 0 var(--space-2);
  }
  h3 {
    font-size: var(--font-size-base);
  }
  .hint {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    margin: 0 0 var(--space-2);
  }
  .size {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    margin-bottom: var(--space-2);
  }
  .tiles {
    container: tiles / inline-size;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
    gap: var(--space-2);
    margin-bottom: var(--space-2);
  }
  .why {
    font: inherit;
    border: none;
    background: none;
    color: var(--color-muted);
    cursor: pointer;
    padding: 0;
  }
  .why.changed {
    color: var(--color-accent);
  }
  .why-panel {
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-paper);
    padding: var(--space-2) var(--space-3);
    margin-bottom: var(--space-3);
  }
  .why-panel p,
  .why-panel ul {
    margin: 0 0 var(--space-1);
  }
  .why-panel ul {
    padding-left: 1.2rem;
  }
  .tick-row {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }
  .short {
    flex-basis: 100%;
    font-size: var(--font-size-small);
    color: var(--color-muted);
    font-weight: normal;
    padding-left: 1.1rem;
  }
  .fold {
    margin: 0 0 var(--space-2);
  }
  .fold > summary {
    cursor: pointer;
    color: var(--color-muted);
    margin-bottom: var(--space-2);
  }
  .back {
    font: inherit;
    width: 100%;
    margin-bottom: var(--space-2);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .content-line {
    white-space: pre-wrap;
    margin: 0 0 var(--space-2);
  }
  .debilities,
  .lines,
  .improvements,
  .npcs {
    list-style: none;
    margin: 0 0 var(--space-2);
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .debilities li {
    display: flex;
    flex-direction: column;
  }
  .debilities .hint {
    margin: 0 0 0 2rem;
  }
  .lines li {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }
  .lines li > input[type='text'],
  .lines .text {
    flex: 1 1 10rem;
    min-width: 0;
  }
  .lines .note {
    flex: 1 1 8rem;
  }
  .lines li.lost .text,
  .lines li.lost input[type='text'] {
    text-decoration: line-through;
    color: var(--color-muted);
  }
  .lost-toggle {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
  }
  .add {
    display: flex;
    gap: var(--space-2);
  }
  .add input {
    flex: 1;
    min-width: 0;
  }
  .improvements li {
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
  }
  .improvements li.done {
    border-color: var(--color-good, var(--color-accent));
  }
  .improvement-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-2);
    width: 100%;
    background: none;
    border: none;
    padding: var(--space-2);
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  .improvement-head .name {
    font-weight: bold;
  }
  .improvement-head .status {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    white-space: nowrap;
  }
  .improvement-body {
    padding: 0 var(--space-2) var(--space-2);
  }
  .improvement-body p {
    margin: 0 0 var(--space-1);
  }
  .group {
    border-left: 3px solid var(--color-line);
    padding-left: var(--space-2);
    margin-bottom: var(--space-2);
  }
  .group.met {
    border-left-color: var(--color-accent);
  }
  .group-head {
    font-size: var(--font-size-small);
  }
  .req {
    margin-bottom: var(--space-1);
  }
  .effect {
    font-size: var(--font-size-small);
  }
  .custom {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
    padding: var(--space-2);
  }
  .custom-name {
    flex: 1 1 12rem;
    font-weight: bold;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    width: 100%;
    font-size: var(--font-size-small);
    margin-bottom: var(--space-2);
  }
  textarea {
    width: 100%;
    box-sizing: border-box;
    font: inherit;
  }
  .coins {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
    margin-bottom: var(--space-2);
  }
  .coins .metal {
    min-width: 4rem;
    font-weight: bold;
  }
  .coins label {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    font-size: var(--font-size-small);
  }
  .coins input {
    width: 4rem;
  }
  .npcs li {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
    gap: var(--space-1) var(--space-2);
    border-bottom: 1px solid var(--color-line);
    padding-bottom: var(--space-2);
  }
  .name-row {
    display: flex;
    gap: var(--space-1);
    align-items: center;
    grid-column: 1 / -1;
  }
  .name-row input {
    flex: 2;
    min-width: 0;
  }
  .name-row .pronouns {
    flex: 1;
  }
  .file {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin: var(--space-2) 0;
  }
  .message {
    margin: 0;
  }
</style>
