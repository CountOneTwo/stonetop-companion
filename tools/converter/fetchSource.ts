// Downloads the source files listed in sourceFiles.ts into tools/converter/source/.
// Run with: npm run content:fetch   (only needed when the source version or file list changes)
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { sourceFiles, sourceFolder, sourceRepository, sourceVersion } from './sourceFiles'

/** Fetches one file from the pinned version of the source project. */
async function fetchFile(path: string): Promise<string> {
  const url = `https://raw.githubusercontent.com/${sourceRepository}/${sourceVersion}/extracted/${path}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Could not fetch ${url}: ${response.status}`)
  return response.text()
}

for (const path of sourceFiles) {
  const text = await fetchFile(path)
  const target = join(sourceFolder, path)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, text, 'utf8')
  console.log(`fetched ${path} (${text.split('\n').length} lines)`)
}
