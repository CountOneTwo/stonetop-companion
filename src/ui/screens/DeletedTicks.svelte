<!--
  In an import window: what the file holds that was deleted on this device (decided 2026-12-09, the
  user: deleted stays deleted). Each stays deleted unless its tick "Bring back anyway" is on.
-->
<script lang="ts">
  import { t } from '../../texts/texts'
  import TickLine from '../blocks/TickLine.svelte'
  import type { DeletedInFile } from '../merging.svelte'

  let { deleted, ticked = $bindable([]) }: { deleted: DeletedInFile[]; ticked?: string[] } = $props()

  const toggle = (key: string, on: boolean) => (ticked = on ? [...ticked.filter((k) => k !== key), key] : ticked.filter((k) => k !== key))
</script>

{#if deleted.length}
  <div class="deleted">
    <p>{t('deleted.intro', { names: deleted.map((d) => d.label).join(', ') })}</p>
    {#each deleted as d (d.key)}
      <TickLine bind:checked={() => ticked.includes(d.key), (on) => toggle(d.key, on)} label={t('deleted.bringBack', { name: d.label })} hint={t('deleted.when', { date: d.at.slice(0, 10) })} />
    {/each}
  </div>
{/if}

<style>
  .deleted {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    border-left: 3px solid var(--color-line);
    padding-left: var(--space-2);
  }
  p {
    margin: 0;
  }
</style>
