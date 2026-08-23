import { createHash, randomUUID } from 'node:crypto'
import { backup, DatabaseSync } from 'node:sqlite'
import { cp, mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { dirname, join, normalize, relative, resolve, sep } from 'node:path'
import { BRAND_OS_SEED } from '../src/main/brand-os-seed'
import { migrateBrandOsManifestToV023 } from '../src/main/brand-os-migrations'

function sha(content: string | Buffer): string {
  return createHash('sha256').update(content).digest('hex')
}

function inside(root: string, path: string): string {
  const target = normalize(resolve(root, ...path.split('/')))
  const rel = relative(normalize(resolve(root)), target)
  if (rel.startsWith('..') || rel === '') throw new Error(`目标路径越界：${path}`)
  return target
}

async function atomicWrite(path: string, content: string, expectedHash?: string): Promise<void> {
  if (expectedHash && sha(await readFile(path)) !== expectedHash) throw new Error(`文件在迁移期间发生变化：${path}`)
  await mkdir(dirname(path), { recursive: true })
  const partial = `${path}.${randomUUID()}.partial`
  await writeFile(partial, content.replace(/\r\n/g, '\n'), 'utf8')
  await rename(partial, path)
}

async function main(): Promise<void> {
  const appData = process.env.APPDATA
  if (!appData) throw new Error('APPDATA 未定义。')
  const userData = resolve(process.argv[2] ?? join(appData, 'jingciyuan-character-creator'))
  const expectedParent = normalize(resolve(appData)) + sep
  if (!normalize(userData).startsWith(expectedParent)) throw new Error(`userData 不在 APPDATA 内：${userData}`)
  const knowledgeRoot = join(userData, 'yuguangli-brand-os')
  const databasePath = join(userData, 'jingciyuan.sqlite')
  await stat(knowledgeRoot)
  await stat(databasePath)

  const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14)
  const id = `BKP-${stamp}-${randomUUID().slice(0, 8)}`
  const storageRoot = join(userData, 'yuguangli-content-hub', 'storage')
  const backupsRoot = join(storageRoot, 'backups')
  const manifestsRoot = join(storageRoot, 'manifests')
  await Promise.all([mkdir(backupsRoot, { recursive: true }), mkdir(manifestsRoot, { recursive: true })])
  const backupDatabasePath = join(backupsRoot, `${id}.sqlite`)
  const backupKnowledgePath = join(backupsRoot, `${id}-brand-os`)

  const live = new DatabaseSync(databasePath)
  await backup(live, backupDatabasePath)
  const backupDb = new DatabaseSync(backupDatabasePath, { readOnly: true })
  const integrity = String((backupDb.prepare('PRAGMA integrity_check').get() as { integrity_check: string }).integrity_check)
  backupDb.close()
  if (integrity !== 'ok') throw new Error(`SQLite 备份完整性失败：${integrity}`)
  await cp(knowledgeRoot, backupKnowledgePath, { recursive: true, errorOnExist: true })
  const info = await stat(backupDatabasePath)
  const manifestPath = join(manifestsRoot, `${id}.json`)
  await writeFile(manifestPath, JSON.stringify({
    id, databasePath: backupDatabasePath, manifestPath, createdAt: new Date().toISOString(), byteSize: info.size,
    integrity, knowledgePath: backupKnowledgePath, purpose: 'Brand Compass V0.2.3 Visual & Expression Layer migration'
  }, null, 2), 'utf8')

  const additions = Object.entries(BRAND_OS_SEED).filter(([path]) =>
    path.startsWith('00_BRAND_CORE/visual_expression/') || path === '03_CAMPAIGNS/active/profiles/idea-余光里-课间-企划-campaign-visual-profile-v1.md'
  )
  const written: string[] = []
  for (const [path, content] of additions) {
    const target = inside(knowledgeRoot, path)
    try {
      await stat(target)
    } catch {
      await atomicWrite(target, content)
      written.push(path)
    }
  }

  const manifestTarget = inside(knowledgeRoot, 'AI/context_manifest.json')
  const manifestContent = await readFile(manifestTarget, 'utf8')
  const migrated = migrateBrandOsManifestToV023(JSON.parse(manifestContent), new Date().toISOString().slice(0, 10))
  await atomicWrite(manifestTarget, `${JSON.stringify(migrated, null, 2)}\n`, sha(manifestContent))

  const readmeTarget = inside(knowledgeRoot, 'README.md')
  const readme = await readFile(readmeTarget, 'utf8')
  let updated = readme.replace(/^> 版本：v[^\r\n]+/m, '> 版本：v0.2.3')
  if (!updated.includes('## V0.2.3 视觉与表达层')) updated += '\n\n## V0.2.3 视觉与表达层\n\nBrand Compass 按 Brand Core、Brand Identity、Campaign System 分层组织品牌语言、Logo、字体、品牌色与企划视觉框架。具体 Campaign Profile 保持在 P3 Campaign Layer，不写入 P1 Brand Core。\n'
  if (updated !== readme) await atomicWrite(readmeTarget, updated, sha(readme))

  live.close()
  const verify = new DatabaseSync(databasePath, { readOnly: true })
  const liveIntegrity = String((verify.prepare('PRAGMA integrity_check').get() as { integrity_check: string }).integrity_check)
  verify.close()
  console.log(JSON.stringify({ backupId: id, backupDatabasePath, backupKnowledgePath, written, manifestVersion: migrated.system_version, liveIntegrity }, null, 2))
}

await main()
