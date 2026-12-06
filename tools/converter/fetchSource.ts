// Downloads the source files listed in sourceFiles.ts into tools/converter/source/, and their German
// translations into tools/converter/source/de/.
// Run with: npm run content:fetch   (only needed when the source version or file list changes)
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { germanFolder, sourceFiles, sourceFolder, sourceRepository, sourceVersion } from './sourceFiles'

/** Fetches one file from the pinned version of the source project (extracted/ or the German corpus). */
async function fetchFile(path: string, folder = 'extracted'): Promise<string> {
  const url = `https://raw.githubusercontent.com/${sourceRepository}/${sourceVersion}/${folder}/${path}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Could not fetch ${url}: ${response.status}`)
  return response.text()
}

async function save(target: string, text: string): Promise<void> {
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, text, 'utf8')
}

for (const path of sourceFiles) {
  const text = await fetchFile(path)
  await save(join(sourceFolder, path), text)
  // The German translation: the same file, line for line (machine-made by the source project, CC BY-SA 4.0).
  await save(join(germanFolder, path), await fetchFile(path, 'i18n/corpus/de'))
  console.log(`fetched ${path} (${text.split('\n').length} lines) and its German translation`)
}
