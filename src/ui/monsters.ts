// Starting monster creation (step 6.5): from your library ("+ New monster") or the GM screen
// ("Make a monster"). The monster is saved at once as a library entry (kind monster), so leaving
// halfway keeps it; the steps fill it in.
import { buildMonster, newAnswers } from '../core/monsterMaking'
import { t } from '../texts/texts'
import { saveCustom } from './customLibrary.svelte'
import { go } from './router.svelte'

export async function startMonster(campaignId?: string): Promise<void> {
  const entry = buildMonster({ ...newAnswers(), name: t('monster.newName') }, undefined)
  await saveCustom(entry)
  go({ screen: 'monster', entryId: entry.id, ...(campaignId ? { campaignId } : {}) })
}
