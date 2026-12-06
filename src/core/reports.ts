// Report a problem (ACCURACY.md 4, step 3.4): a report about the book content, saved on the device,
// sent only by the user, copied as text (e.g. into a chat with whoever looks after the app).
// ~~Or as a pre-filled GitHub issue~~: dropped 2026-12-06 (the user: players have no GitHub account).
// It carries the entry and the part tapped, the language and the app and content versions, never
// character data.

export type ReportCategory = 'missing' | 'rule' | 'translation' | 'other'
export const reportCategories: ReportCategory[] = ['missing', 'rule', 'translation', 'other']

export type ContentReport = {
  id: string
  /** When it was written (ISO time). */
  at: string
  /** The entry it is about ("move/defy-danger"); none for a plain stat or damage roll. */
  entryId?: string
  /** The entry's English name, so the report reads well without the app. */
  entryName?: string
  /** The part tapped: "roll result: 7–9", a block id. */
  part?: string
  category: ReportCategory
  description: string
  language: string
  appVersion: string
  contentVersion: string
  status: 'open' | 'sent'
}

const categoryTitle: Record<ReportCategory, string> = {
  missing: 'Text missing or cut off',
  rule: 'Wrong rule',
  translation: 'Translation',
  other: 'Other',
}

/** "Content: Defy Danger (Wrong rule)". In English: the issues are read by the project. */
export function reportTitle(report: ContentReport): string {
  return `Content: ${report.entryName ?? 'dice'} (${categoryTitle[report.category]})`
}

/** The report as plain text (Markdown for GitHub). */
export function reportText(report: ContentReport): string {
  return [
    report.description.trim() || '(no description)',
    '',
    '---',
    `- Kind: ${categoryTitle[report.category]}`,
    report.entryId ? `- Entry: ${report.entryName ?? ''} (\`${report.entryId}\`)` : undefined,
    report.part ? `- Part: ${report.part}` : undefined,
    `- Language: ${report.language}`,
    `- App: ${report.appVersion}`,
    `- Content: ${report.contentVersion}`,
    `- Written: ${report.at.slice(0, 10)}`,
    '',
    '_Sent with "Report a problem" in Stonetop Companion._',
  ]
    .filter((line): line is string => line !== undefined)
    .join('\n')
}

