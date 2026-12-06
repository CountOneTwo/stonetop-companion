<!--
  An item's tags as chips, shared by the item editor on a write-in gear line (GEAR.md 3a) and the
  library's entry editor (GEAR.md 3, decided 2026-12-06, the user: "a list where I can choose a lot
  and maybe add my own"): range tags (one makes it a weapon), extra damage and piercing (one each),
  the other tags the books use, then own tags as free text, and uses or ammo to tick. A line at the
  bottom sums it up. `tags` holds them all, own ones included, in English as the book writes them.
  With `translating`, the own tags get a German field too (`ownDe`, in the same order).
-->
<script lang="ts">
  import { damageTags, germanTag, knownTags, piercingTags } from '../../core/customItems'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'

  let {
    tags = $bindable(),
    uses = $bindable(),
    translating = false,
    ownDe = $bindable([]),
  }: { tags: string[]; uses: string; translating?: boolean; ownDe?: string[] } = $props()

  const offered = [...knownTags.map((k) => k.en), ...damageTags, ...piercingTags]
  const lang = $derived(bookLanguage())

  // The own tags as typed (kept as text, so a comma being typed isn't lost).
  let own = $state(tags.filter((tag) => !offered.includes(tag)).join(', '))
  let ownGerman = $state(ownDe.join(', '))
  const split = (text: string) => text.split(',').map((x) => x.trim()).filter(Boolean)

  function setOwn(text: string) {
    own = text
    tags = [...tags.filter((tag) => offered.includes(tag)), ...split(text)]
  }
  function setOwnGerman(text: string) {
    ownGerman = text
    ownDe = split(text)
  }

  const label = (tag: string) => (lang === 'de' ? germanTag(tag) : tag)
  const has = (tag: string) => tags.includes(tag)
  const toggle = (tag: string) => (tags = has(tag) ? tags.filter((x) => x !== tag) : [...tags, tag])
  /** One of a group (extra damage, piercing): tapping it again takes it off. */
  const pickOne = (group: string[], tag: string) => (tags = [...tags.filter((x) => !group.includes(x)), ...(has(tag) ? [] : [tag])])

  const weapon = $derived(tags.some((tag) => knownTags.some((k) => k.en === tag && k.range)))
  const useChoices = ['', '1', '2', '3', '4', '5', '6', 'ammo', 'prosperity']
  const useLabel = (value: string) => (value === '' ? t('itemEditor.none') : value === 'ammo' ? t('itemEditor.ammo') : value === 'prosperity' ? t('itemEditor.prosperity') : '○'.repeat(Number(value)))
</script>

<div class="field">
  <span class="lab">{t('itemEditor.range')}</span>
  <div class="chips">
    {#each knownTags.filter((k) => k.range) as tag (tag.en)}
      <button type="button" class="chip" class:on={has(tag.en)} aria-pressed={has(tag.en)} onclick={() => toggle(tag.en)}>{label(tag.en)}</button>
    {/each}
  </div>
</div>
<div class="field">
  <span class="lab">{t('itemEditor.damage')}</span>
  <div class="chips">
    {#each damageTags as tag (tag)}
      <button type="button" class="chip" class:on={has(tag)} aria-pressed={has(tag)} onclick={() => pickOne(damageTags, tag)}>{label(tag)}</button>
    {/each}
  </div>
</div>
<div class="field">
  <span class="lab">{t('itemEditor.piercing')}</span>
  <div class="chips">
    {#each piercingTags as tag (tag)}
      <button type="button" class="chip" class:on={has(tag)} aria-pressed={has(tag)} onclick={() => pickOne(piercingTags, tag)}>{label(tag)}</button>
    {/each}
  </div>
</div>
<div class="field">
  <span class="lab">{t('itemEditor.other')}</span>
  <div class="chips">
    {#each knownTags.filter((k) => !k.range) as tag (tag.en)}
      <button type="button" class="chip" class:on={has(tag.en)} aria-pressed={has(tag.en)} onclick={() => toggle(tag.en)}>{label(tag.en)}</button>
    {/each}
  </div>
</div>
<label class="field">
  <span class="lab">{t('itemEditor.own')}</span>
  <input type="text" value={own} placeholder={t('itemEditor.ownPlaceholder')} oninput={(event) => setOwn(event.currentTarget.value)} />
</label>
{#if translating}
  <label class="field">
    <span class="lab">{t('itemEditor.ownDe')}</span>
    <input type="text" value={ownGerman} oninput={(event) => setOwnGerman(event.currentTarget.value)} />
  </label>
{/if}
<div class="field">
  <span class="lab">{t('itemEditor.uses')}</span>
  <div class="chips">
    {#each useChoices as value (value)}
      <button type="button" class="chip" class:on={uses === value} aria-pressed={uses === value} onclick={() => (uses = value)}>{useLabel(value)}</button>
    {/each}
  </div>
</div>
<p class="summary">
  {#if weapon}{t('itemEditor.weapon', { tags: tags.map(label).join(', ') })}{:else}{t('itemEditor.notWeapon')}{/if}
</p>

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .lab {
    font-size: var(--font-size-small);
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--color-muted);
  }
  input[type='text'] {
    font: inherit;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }
  .chips {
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
    color: var(--color-ink);
    cursor: pointer;
  }
  .chip.on {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  .summary {
    margin: 0;
    padding: var(--space-2);
    border-left: 3px solid var(--color-accent);
    background: var(--color-card);
    font-size: var(--font-size-small);
  }
</style>
