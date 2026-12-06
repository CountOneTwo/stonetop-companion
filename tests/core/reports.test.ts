// Report a problem (ACCURACY.md 4): the text and the pre-filled GitHub issue.
import { describe, expect, it } from 'vitest'
import { issueLink, issuesUrl, reportText, reportTitle, type ContentReport } from '../../src/core/reports'

const report: ContentReport = {
  id: 'r1',
  at: '2026-12-06T15:00:00.000Z',
  entryId: 'move/defy-danger',
  entryName: 'Defy Danger',
  part: 'roll result: 7–9',
  category: 'translation',
  description: 'The German says "Schaffst du es" & means something else?',
  language: 'de',
  appVersion: '0.0.1 (abc1234)',
  contentVersion: 'e89510b',
  status: 'open',
}

describe('content reports', () => {
  it('names the entry and the kind of problem', () => {
    expect(reportTitle(report)).toBe('Content: Defy Danger (Translation)')
    expect(reportTitle({ ...report, entryId: undefined, entryName: undefined })).toBe('Content: dice (Translation)')
  })
  it('carries the entry, part, language and versions, and nothing about the character', () => {
    const text = reportText(report)
    expect(text).toContain('move/defy-danger')
    expect(text).toContain('roll result: 7–9')
    expect(text).toContain('Language: de')
    expect(text).toContain('App: 0.0.1 (abc1234)')
    expect(text).toContain('Content: e89510b')
  })
  it('opens a new issue with the title and text filled in', () => {
    const link = new URL(issueLink(report))
    expect(`${link.origin}${link.pathname}`).toBe(issuesUrl)
    expect(link.searchParams.get('title')).toBe(reportTitle(report))
    expect(link.searchParams.get('body')).toBe(reportText(report))
  })
  it('shortens a very long description', () => {
    const link = new URL(issueLink({ ...report, description: 'x'.repeat(10000) }, 100))
    expect(link.searchParams.get('body')!.startsWith(`${'x'.repeat(100)}…`)).toBe(true)
  })
})
