import { readFile, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { buildBrandOsDocx } from '../src/main/brand-os-docx'

async function main(): Promise<void> {
  const [inputPath, outputPath, classification = 'QA Preview', versionText = '1'] = process.argv.slice(2)
  if (!inputPath || !outputPath) throw new Error('用法：qa-brand-os-docx <input.md> <output.docx> [classification] [version]')
  const raw = await readFile(inputPath, 'utf8')
  const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').trim()
  const title = body.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? basename(inputPath, '.md')
  const output = await buildBrandOsDocx({
    title,
    content: body,
    classification,
    version: Number.parseInt(versionText, 10) || 1,
    sourceLabel: /^Level 2\b/.test(classification) ? inputPath : undefined
  })
  await writeFile(outputPath, output)
}

void main()
