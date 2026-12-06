// Report a problem (ACCURACY.md 4, step 3.4): a report about the book content, saved on the device,
// sent only by the user, as a pre-filled GitHub issue they check and submit, or copied as text.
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

/** Where the project's issues are filed. */
export const issuesUrl = 'https://github.com/CountOneTwo/stonetop-companion/issues/new'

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

/** The address of a new GitHub issue filled in with the report (the description shortened if long). */
export function issueLink(report: ContentReport, maxDescription = 4000): string {
  const short = report.description.length > maxDescription ? { ...report, description: `${report.description.slice(0, maxDescription)}…` } : report
  const query = new URLSearchParams({ title: reportTitle(short), body: reportText(short), labels: 'content report' })
  return `${issuesUrl}?${query.toString()}`
}
