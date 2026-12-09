<!--
  The character file's import window (decided 2026-12-09, the user: the app's own window instead of the
  browser's yes/no box), on the start screen and the campaign screen:
  - which campaign (when there are several to choose from);
  - Merge / Keep both / Cancel for characters already on this device;
  - a tick to replace your versions of custom entries that differ;
  - what was deleted on this device, each with "Bring back anyway" (it stays deleted without).
-->
<script lang="ts">
  import type { Campaign } from '../../core/model'
  import { t } from '../../texts/texts'
  import Dialog from '../blocks/Dialog.svelte'
  import TickLine from '../blocks/TickLine.svelte'
  import DeletedTicks from './DeletedTicks.svelte'
  import type { CharacterImport } from '../characterFiles'
  import { entryNames } from '../libraryFiles'

  let {
    read,
    open = $bindable(false),
    campaigns = [],
    campaignId = $bindable(''),
    onfinish,
  }: {
    read: CharacterImport | undefined
    open?: boolean
    /** Campaigns to choose from; with one or none, no choice is shown. */
    campaigns?: Campaign[]
    campaignId?: string
    onfinish: (choice: { merge: boolean; replaceEntries: boolean; restore: string[] }) => void
  } = $props()

  let replaceEntries = $state(false)
  let restore: string[] = $state([])
  $effect(() => {
    if (open) {
      replaceEntries = false
      restore = []
    }
  })
  const asksMerge = $derived(!!read?.here.length)
</script>

<Dialog
  title={t('import.title')}
  bind:open
  confirmLabel={asksMerge ? t('import.merge') : t('import.confirm')}
  secondaryLabel={asksMerge ? t('import.keepBoth') : undefined}
  onsecondary={() => onfinish({ merge: false, replaceEntries, restore: $state.snapshot(restore) })}
  onconfirm={() => onfinish({ merge: true, replaceEntries, restore: $state.snapshot(restore) })}
>
  {#if read}
    <p>{t('import.intro', { names: read.content.characters.map((c) => c.name || t('character.unnamed')).join(', ') })}</p>
    {#if campaigns.length > 1}
      <label>
        {t('import.into')}
        <select bind:value={campaignId}>
          {#each campaigns as campaign (campaign.id)}<option value={campaign.id}>{campaign.name}</option>{/each}
        </select>
      </label>
    {/if}
    {#if read.here.length}
      <p>{t('import.alreadyHere', { names: read.here.map((h) => h.name).join(', ') })}</p>
      <p class="hint">{t('import.mergeOrKeep')}</p>
    {/if}
    <DeletedTicks deleted={read.deleted} bind:ticked={restore} />
    {#if read.changedEntries.length}<TickLine bind:checked={replaceEntries} label={t('library.replaceTick', { names: entryNames(read.changedEntries) })} hint={t('library.replaceHint')} />{/if}
  {/if}
</Dialog>

<style>
  p {
    margin: 0;
  }
  .hint {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
</style>
