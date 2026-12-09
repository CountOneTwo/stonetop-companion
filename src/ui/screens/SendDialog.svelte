<!--
  "Send to GM" (a player) and "Send to players" (the GM), Phase 11.3: what goes into the file, which of
  it changed since the last send, and a tick to send only that. Send opens the phone's share sheet
  (messenger, mail, …); on a PC without one the file is downloaded.
-->
<script lang="ts">
  import { t } from '../../texts/texts'
  import Dialog from '../blocks/Dialog.svelte'
  import { planSend, send, type SendPlan } from '../syncFiles'

  let { campaignId, open = $bindable(false), onsent }: { campaignId: string; open?: boolean; onsent?: (message: string) => void } = $props()

  let plan: SendPlan | undefined = $state.raw()
  let onlyChanged = $state(true)
  let busy = $state(false)

  $effect(() => {
    if (!open) return
    plan = undefined
    void planSend(campaignId).then((p) => {
      plan = p
      // The first send holds everything; after that only what changed.
      onlyChanged = !!p?.lastSent
    })
  })

  const going = $derived(plan ? plan.items.filter((i) => !onlyChanged || i.changed) : [])

  async function confirm() {
    if (!plan || busy) return
    busy = true
    try {
      const how = await send(plan, onlyChanged)
      if (how !== 'cancelled') onsent?.(how === 'nothing' ? t('send.nothing') : t(how === 'shared' ? 'send.shared' : 'send.downloaded', { count: going.length }))
    } finally {
      busy = false
      open = false
    }
  }
</script>

<Dialog title={plan?.to === 'players' ? t('send.toPlayers') : t('send.toGm')} bind:open confirmLabel={t('send.confirm')} confirmDisabled={!plan || !going.length || busy} onconfirm={confirm}>
  {#if plan}
    <p>{plan.to === 'players' ? t('send.introPlayers') : t('send.introGm')}</p>
    <ul class="items">
      {#each plan.items as item (item.key)}
        <li class:left-out={onlyChanged && !item.changed}>
          <span>{item.label}</span>
          <span class="state">{item.changed ? t('send.changed') : t('send.unchanged')}</span>
        </li>
      {/each}
    </ul>
    {#if plan.lastSent}
      <label class="radio"><input type="checkbox" bind:checked={onlyChanged} /> {t('send.onlyChanged', { date: plan.lastSent.slice(0, 10) })}</label>
    {/if}
    <p class="hint">{plan.to === 'players' ? t('send.hintPlayers') : t('send.hintGm')}</p>
  {:else}
    <p class="hint">…</p>
  {/if}
</Dialog>

<style>
  .items {
    list-style: none;
    padding: 0;
    margin: 0 0 var(--space-2);
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .items li {
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    background: var(--color-card);
  }
  .items li.left-out {
    opacity: 0.55;
  }
  .state {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .hint {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
</style>
