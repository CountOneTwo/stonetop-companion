<!--
  Rule check warnings (RULE_CHECKS.md, step 4.1): a small ⚠ line per broken rule, with the reason
  ("Requires Battle Joy", "Requires level 6+, you are level 3"). Warnings only: nothing is blocked,
  the table may bend the rule after talking to the GM.
-->
<script lang="ts">
  import { textIn } from '../../core/model'
  import type { RuleWarning } from '../../core/ruleChecks'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import { useSheet } from './sheetContext'

  let { warnings }: { warnings: RuleWarning[] } = $props()
  const sheet = useSheet()
  const nameOf = (id: string) => {
    const entry = sheet.entry(id)
    return entry ? textIn(entry.name, bookLanguage()) : id
  }
  const signed = (value: number) => (value >= 0 ? `+${value}` : `${value}`)
  function text(warning: RuleWarning): string {
    const names = (warning.ids ?? []).map(nameOf)
    return t(warning.key, {
      names: names.join(warning.key === 'rules.requiresOneOf' ? t('rules.or') : ', '),
      level: warning.level ?? '',
      current: warning.current ?? '',
      stat: warning.stat ?? '',
      minimum: warning.minimum !== undefined ? signed(warning.minimum) : '',
      count: warning.count ?? 0,
      maximum: warning.maximum ?? '',
    })
  }
</script>

{#if warnings.length}
  <ul class="warnings" role="status">
    {#each warnings as warning, i (i)}
      <li title={t('rules.hint')}>⚠ {text(warning)}</li>
    {/each}
  </ul>
{/if}

<style>
  .warnings {
    list-style: none;
    margin: 0 0 var(--space-1);
    padding: 0;
    font-size: var(--font-size-small);
    color: var(--color-bad);
  }
</style>
