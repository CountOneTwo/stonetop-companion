<!--
  A gentle reminder to export a backup (INTERFACE.md A1, TECHNICAL.md 5): shown when something
  changed and nothing was exported for 14 days. "Later" hides it for 3 days.
-->
<script lang="ts">
  import { backupDue } from '../../../core/characterFile'
  import type { Character } from '../../../core/model'
  import { t } from '../../../texts/texts'
  import { backupSnoozePref, lastBackupPref } from '../../characterFiles'
  import { loadPref, savePref } from '../../devicePrefs'

  let { characters, onbackup }: { characters: Character[]; onbackup: () => void } = $props()
  let snoozedUntil = $state(loadPref<string | undefined>(backupSnoozePref, undefined))
  const due = $derived(
    backupDue(
      {
        lastBackupAt: loadPref<string | undefined>(lastBackupPref, undefined),
        firstChangeAt: characters.map((c) => c.createdAt).sort()[0],
        lastChangeAt: characters.map((c) => c.updatedAt).sort().at(-1),
        snoozedUntil,
      },
      new Date(),
    ),
  )

  function later() {
    snoozedUntil = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
    savePref(backupSnoozePref, snoozedUntil)
  }
</script>

{#if due}
  <div class="reminder" role="status">
    <p>{t('backup.reminder')}</p>
    <div class="actions">
      <button type="button" class="primary" onclick={onbackup}>{t('backup.now')}</button>
      <button type="button" onclick={later}>{t('backup.later')}</button>
    </div>
  </div>
{/if}

<style>
  .reminder {
    background: var(--color-card);
    border: 1px solid var(--color-warning);
    border-left-width: 4px;
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
    margin-bottom: var(--space-3);
  }
  p {
    margin: 0 0 var(--space-2);
  }
  .actions {
    display: flex;
    gap: var(--space-2);
  }
  button {
    font: inherit;
    padding: var(--space-1) var(--space-3);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    cursor: pointer;
  }
  .primary {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
</style>
