import { createHash, randomUUID } from 'node:crypto'
import { backup, DatabaseSync } from 'node:sqlite'
import { cp, mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { dirname, join, normalize, relative, resolve, sep } from 'node:path'
import {
  BRAND_OS_ARCHITECTURE_CONTRACT,
  BRAND_OS_ARCHITECTURE_MODEL_RULES_BLOCK,
  BRAND_OS_ARCHITECTURE_README_BLOCK,
  BRAND_OS_ARCHITECTURE_V1_FILES,
  BRAND_OS_ARCHITECTURE_VERSION
} from '../src/main/brand-os-architecture-v1'
import { migrateBrandOsManifestToV030 } from '../src/main/brand-os-migrations'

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

async function writeMissingOrVerify(root: string, path: string, content: string, written: string[]): Promise<void> {
  const target = inside(root, path)
  try {
    const current = await readFile(target, 'utf8')
    if (sha(current.replace(/\r\n/g, '\n')) !== sha(content.replace(/\r\n/g, '\n'))) {
      throw new Error(`目标文件已存在且内容不同，已阻止覆盖：${path}`)
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    await atomicWrite(target, content)
    written.push(path)
  }
}

function migratedReadme(readme: string): string {
  let updated = readme.replace(/^> 版本：v[^\r\n]+/m, '> 版本：v0.3.0').replace(/> 状态：[^\r\n]+/m, '> 状态：品牌中枢架构层')
  if (!/^> 架构版本：/m.test(updated)) updated = updated.replace(/^> 版本：v0\.3\.0$/m, `> 版本：v0.3.0\n> 架构版本：v${BRAND_OS_ARCHITECTURE_VERSION}`)
  if (!updated.includes('<!-- BOS_ARCHITECTURE_V1_START -->')) updated += `\n\n${BRAND_OS_ARCHITECTURE_README_BLOCK}\n`
  if (!updated.includes('## V0.3.0 Architecture V1')) updated += '\n\n## V0.3.0 Architecture V1\n\n增量建立 Brand Principle、Brand Identity、Visual System、Brand Language、Product System、World Building、Campaign System 与 Ecommerce System 入口；导入 Brand Language V0.3 与 Product Language V0.3，旧运行目录保留为事实、状态、资产与历史记录层。\n'
  return updated
}

function decisionContent(): string {
  const data = {
    title: 'Brand OS Architecture V1 品牌中枢架构迁移',
    decision: '增量建立八模块架构层、README 启动协议、机器架构合同与任务路由；正式导入 Brand Language V0.3 和 Product Language V0.3。',
    reason: '人员、AI、Codex 和内容工具需要共享稳定的启动顺序、事实源、权限边界与版本规则。',
    rejected: '不删除或批量搬移旧运行目录；不建立平行产品、Campaign、Character 或视觉资产事实；不允许 AI 自主改变核心、状态或人工决策。',
    relatedEntities: ['brand-os', 'brand-language-v0.3', 'product-language-v0.3'],
    decidedBy: '用户指令', decidedAt: '2026-08-13', reviewAt: '',
    type: 'architecture_decision', implementationStatus: 'implemented',
    evidenceRefs: ['README.md', 'AI/architecture_contract.json', 'AI/context_manifest.json']
  }
  const meta = {
    schema_version: '2.0', entity_type: 'decision', id: 'decision-20260813-brand-os-architecture-v1',
    title: data.title, decided_at: data.decidedAt, data
  }
  const frontmatter = Object.entries(meta).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n')
  return `---\n${frontmatter}\n---\n# ${data.title}\n\n## 决定\n${data.decision}\n\n## 原因\n${data.reason}\n\n## 拒绝方案\n${data.rejected}\n\n## 实施状态\nimplemented\n\n## 证据\n${data.evidenceRefs.map((item) => `- ${item}`).join('\n')}\n\n## 可重审日期\n未设定\n`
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
  const backupIntegrity = String((backupDb.prepare('PRAGMA integrity_check').get() as { integrity_check: string }).integrity_check)
  backupDb.close()
  if (backupIntegrity !== 'ok') throw new Error(`SQLite 备份完整性失败：${backupIntegrity}`)
  await cp(knowledgeRoot, backupKnowledgePath, { recursive: true, errorOnExist: true })
  const info = await stat(backupDatabasePath)
  const manifestPath = join(manifestsRoot, `${id}.json`)
  await writeFile(manifestPath, JSON.stringify({
    id, databasePath: backupDatabasePath, manifestPath, createdAt: new Date().toISOString(), byteSize: info.size,
    integrity: backupIntegrity, knowledgePath: backupKnowledgePath, purpose: 'Brand OS Architecture V1 / system 0.3.0 migration'
  }, null, 2), 'utf8')

  const written: string[] = []
  for (const [path, content] of Object.entries(BRAND_OS_ARCHITECTURE_V1_FILES)) {
    await writeMissingOrVerify(knowledgeRoot, path, content, written)
  }
  await writeMissingOrVerify(knowledgeRoot, 'AI/architecture_contract.json', `${BRAND_OS_ARCHITECTURE_CONTRACT}\n`, written)
  await writeMissingOrVerify(knowledgeRoot, '05_DECISIONS_AND_HISTORY/decisions/decision-20260813-brand-os-architecture-v1.md', decisionContent(), written)

  const manifestTarget = inside(knowledgeRoot, 'AI/context_manifest.json')
  const manifestContent = await readFile(manifestTarget, 'utf8')
  const parsedManifest = JSON.parse(manifestContent) as { system_version?: string; architecture_version?: string }
  const migrated = parsedManifest.system_version === '0.3.0'
    ? parsedManifest as ReturnType<typeof migrateBrandOsManifestToV030>
    : migrateBrandOsManifestToV030(parsedManifest, new Date().toISOString().slice(0, 10))
  if (migrated.architecture_version !== BRAND_OS_ARCHITECTURE_VERSION) throw new Error('已存在的 manifest 架构版本不兼容。')
  if (sha(`${JSON.stringify(migrated, null, 2)}\n`) !== sha(manifestContent.replace(/\r\n/g, '\n'))) {
    await atomicWrite(manifestTarget, `${JSON.stringify(migrated, null, 2)}\n`, sha(manifestContent))
  }

  const readmeTarget = inside(knowledgeRoot, 'README.md')
  const readme = await readFile(readmeTarget, 'utf8')
  const readmeUpdated = migratedReadme(readme)
  if (readmeUpdated !== readme) await atomicWrite(readmeTarget, readmeUpdated, sha(readme))

  const modelRulesTarget = inside(knowledgeRoot, 'AI/model_rules.md')
  const modelRules = await readFile(modelRulesTarget, 'utf8')
  if (!modelRules.includes('<!-- BOS_ARCHITECTURE_V1_MODEL_RULES_START -->')) {
    await atomicWrite(modelRulesTarget, `${modelRules.trimEnd()}\n\n${BRAND_OS_ARCHITECTURE_MODEL_RULES_BLOCK}\n`, sha(modelRules))
  }

  const contract = JSON.parse(await readFile(inside(knowledgeRoot, 'AI/architecture_contract.json'), 'utf8')) as { required_files: string[] }
  const manifestRoutes = migrated.routes ?? {}
  const required = [...new Set([...contract.required_files, ...(migrated.always_load ?? []), ...Object.values(manifestRoutes).flat()])]
  const missing: string[] = []
  for (const path of required) {
    try { await stat(inside(knowledgeRoot, path)) } catch { missing.push(path) }
  }
  if (missing.length) throw new Error(`迁移后缺少必需文件：${missing.join('、')}`)

  live.close()
  const verify = new DatabaseSync(databasePath, { readOnly: true })
  const liveIntegrity = String((verify.prepare('PRAGMA integrity_check').get() as { integrity_check: string }).integrity_check)
  verify.close()
  if (liveIntegrity !== 'ok') throw new Error(`生产 SQLite 完整性失败：${liveIntegrity}`)

  console.log(JSON.stringify({
    backupId: id, backupDatabasePath, backupKnowledgePath, written,
    manifestVersion: migrated.system_version, architectureVersion: migrated.architecture_version,
    requiredFiles: required.length, missingFiles: missing, liveIntegrity,
    brandLanguageSha256: sha(await readFile(inside(knowledgeRoot, '03_Brand_Language/Brand Language V0.3.md'))),
    productLanguageSha256: sha(await readFile(inside(knowledgeRoot, '04_Product_System/Product Language V0.3.md')))
  }, null, 2))
}

await main()
