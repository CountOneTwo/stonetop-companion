// Report a problem on screen (ACCURACY.md 4, step 3.4): the reports saved on this device, the form
// being filled in, and the one just saved (offered for sending right away). Nothing is sent by the
// app: the user opens a pre-filled GitHub issue and submits it there, or copies the text.
import type { Entry } from '../core/model'
import { newId, nowText } from '../core/ids'
import { issueLink, reportText, reportTitle, type ContentReport, type ReportCategory } from '../core/reports'
import { contentVersion } from '../content/library'
import { languageState } from '../texts/language.svelte'
import { loadPref, savePref } from './devicePrefs'

const key = 'content-reports'

class Reports {
  list: ContentReport[] = $state(loadPref<ContentReport[]>(key, []))
  /** What the open form is about. */
  about: { entry?: Entry; part?: string } = $state({})
  formOpen = $state(false)
  /** The report just saved, offered for sending. */
  saved: ContentReport | undefined = $state()
  savedOpen = $state(false)

  /** Opens the form for an entry (and the part tapped), or for a roll without one. */
  open(entry?: Entry, part?: string): void {
    this.about = { entry, part }
    this.formOpen = true
  }

  save(category: ReportCategory, description: string): void {
    const { entry, part } = this.about
    const report: ContentReport = {
      id: newId(),
      at: nowText(),
      ...(entry ? { entryId: entry.id, entryName: entry.name.en } : {}),
      ...(part ? { part } : {}),
      category,
      description,
      language: languageState.code,
      appVersion: __APP_VERSION__,
      contentVersion,
      status: 'open',
    }
    this.list = [report, ...this.list]
    this.store()
    this.saved = report
    this.savedOpen = true
  }

  /** Opens the pre-filled GitHub issue in a new tab and marks the report sent. */
  sendAsIssue(report: ContentReport): void {
    window.open(issueLink(report), '_blank', 'noopener')
    this.mark(report.id, 'sent')
  }

  async copy(report: ContentReport): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(`${reportTitle(report)}\n\n${reportText(report)}`)
      return true
    } catch {
      return false
    }
  }

  mark(id: string, status: ContentReport['status']): void {
    this.list = this.list.map((r) => (r.id === id ? { ...r, status } : r))
    this.store()
  }

  remove(id: string): void {
    this.list = this.list.filter((r) => r.id !== id)
    this.store()
  }

  private store(): void {
    savePref(key, this.list)
  }
}

export const reports = new Reports()
