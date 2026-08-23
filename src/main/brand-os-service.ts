import { createHash, randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, readdir, realpath, rename, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, isAbsolute, join, normalize, relative, resolve, sep } from 'node:path'
import { shell } from 'electron'
import { z } from 'zod'
import type {
  BrandOsAiResult, BrandOsAiRun, BrandOsCampaign, BrandOsCampaignStatus, BrandOsContextPreview, BrandOsCoreProposal,
  BrandOsCoreSection, BrandOsDashboard, BrandOsDecision, BrandOsKnowledgeFile, BrandOsKnowledgeStatus, BrandOsProduct,
  BrandOsCampaignProgress, BrandOsInboxItem, BrandOsInboxStatus, BrandOsInboxPromotionTarget, BrandOsExternalBrief,
  BrandOsInternalCampaignReport,
  BrandOsBriefAudience,
  BrandOsProductStatus, BrandOsTaskType, CreateBrandOsCampaignInput, CreateBrandOsDecisionInput, CreateBrandOsProductInput,
  SaveBrandOsCampaignInput, SaveBrandOsProductInput, CreateBrandOsInboxInput, SaveBrandOsInboxInput
} from '../shared/brand-os-types'
import { BRAND_OS_SEED, BRAND_OS_SEED_VERSION } from './brand-os-seed'
import {
  BRAND_OS_ARCHITECTURE_MODEL_RULES_BLOCK,
  BRAND_OS_ARCHITECTURE_README_BLOCK,
  BRAND_OS_ARCHITECTURE_VERSION
} from './brand-os-architecture-v1'
import { BrandOsDatabase } from './brand-os-database'
import type { AppDatabase, StoredApiProfile } from './database'
import type { HubDatabase } from './hub-database'
import { decryptApiKey, OpenAiCompatibleAdapter, publicError } from './ai'
import {
  BRAND_OS_ARCHITECTURE_V1_DECISION_ID, BRAND_OS_V02_APPROVAL_DECISION_ID, BRAND_OS_V021_REFINEMENT_DECISION_ID,
  BRAND_OS_V022_INFORMATION_BOUNDARY_DECISION_ID, BRAND_OS_V022_CLASSIFICATION_AUTHORIZATION_DECISION_ID,
  migrateBrandOsManifestToV030, type BrandOsManifestV02
} from './brand-os-migrations'
import { buildBrandOsDocx } from './brand-os-docx'

type Manifest = BrandOsManifestV02 & { routes: Record<BrandOsTaskType, string[]> }
type ArchitectureContract = { architecture_version: string; required_files: string[] }

interface ParsedDocument { meta: Record<string, unknown>; body: string }

const aiResultSchema = z.object({
  title: z.string().max(300), summary: z.string().max(20000), suggestions: z.array(z.string().max(10000)).max(20),
  warnings: z.array(z.string().max(10000)).max(20), nextActions: z.array(z.string().max(10000)).max(20)
})

function now(): string { return new Date().toISOString() }
function sha(value: string | Buffer): string { return createHash('sha256').update(value).digest('hex') }
function slash(path: string): string { return path.split(sep).join('/') }
const architectureModulePrefixes = [
  '00_Brand_Principle/', '01_Brand_Identity/', '02_Visual_System/', '03_Brand_Language/',
  '04_Product_System/', '05_World_Building/', '06_Campaign_System/', '07_Ecommerce_System/'
]
function isArchitectureModulePath(path: string): boolean { return architectureModulePrefixes.some((prefix) => path.startsWith(prefix)) }
function isCoreKnowledgePath(path: string): boolean { return path.startsWith('00_BRAND_CORE/') || isArchitectureModulePath(path) }
function parseMaybeJson(value: string): unknown {
  try { return JSON.parse(value) } catch { return value.replace(/^['"]|['"]$/g, '') }
}
function parseDocument(content: string): ParsedDocument {
  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  if (!normalized.startsWith('---\n')) return { meta: {}, body: normalized }
  const end = normalized.indexOf('\n---\n', 4)
  if (end < 0) return { meta: {}, body: normalized }
  const meta: Record<string, unknown> = {}
  for (const line of normalized.slice(4, end).split('\n')) {
    const at = line.indexOf(':')
    if (at <= 0) continue
    meta[line.slice(0, at).trim()] = parseMaybeJson(line.slice(at + 1).trim())
  }
  return { meta, body: normalized.slice(end + 5) }
}
function frontmatter(meta: Record<string, unknown>): string {
  return `---\n${Object.entries(meta).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n')}\n---\n`
}
function firstHeading(content: string): string {
  return content.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? basename(content).replace(extname(content), '')
}
function headingSection(content: string, heading: string): string {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return content.match(new RegExp(`^##\\s+${escaped}\\s*$\\n([\\s\\S]*?)(?=^##\\s+|$)`, 'm'))?.[1]?.trim() ?? ''
}
function numberedItems(content: string): string[] {
  return content.split(/\r?\n/).map((line) => line.match(/^\s*\d+[.、]\s*(.+)$/)?.[1]?.trim()).filter((value): value is string => Boolean(value))
}
function safeId(value: string, prefix: string): string {
  const slug = value.trim().toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48)
  return `${prefix}-${slug || randomUUID().slice(0, 8)}`
}
function emptyLinks(): BrandOsProduct['links'] { return { campaignIds: [], characterIds: [], assetIds: [], skuRefs: [] } }
function emptyValidation(): BrandOsProduct['validation'] { return { sample: '', wearTest: '', optical: '', userFeedback: '' } }
function emptyCampaignExecution(): BrandOsCampaign['execution'] { return { owner: '', nextAction: '', blockers: '', deadline: '', milestones: [] } }
function emptyCampaignSelection(): BrandOsCampaign['selection'] { return { goal: '', keywords: [], preferredShapes: [], preferredMaterials: [], preferredColors: [], preferredWeight: '', preferredDimensions: '', excludedFeatures: [], priceDirection: '', skuTarget: '', genderDirection: '', faceFitDirection: '', usageDirection: '' } }
function emptyCampaignVisual(): BrandOsCampaign['visual'] { return { motifs: [], keywords: [], colorDirection: [], shapeLanguage: '', materialLanguage: '', stylingDirection: '', photographyDirection: '', graphicDirection: '' } }
function emptyCampaignContent(): BrandOsCampaign['content'] { return { coreMessage: '', copyDirection: '', tone: '', topics: [], scenes: [], formats: [], platformDirection: '', avoidExpression: '' } }
function emptyCampaignRelationships(): BrandOsCampaign['relationships'] { return { productIds: [], characterIds: [], visualAssetIds: [], contentAssetIds: [], referenceIds: [] } }
function normalizeProductSlot(slot: Partial<BrandOsCampaign['productSlots'][number]>): BrandOsCampaign['productSlots'][number] {
  return {
    id: slot.id ?? '', name: slot.name ?? '', role: slot.role ?? '', designDirection: slot.designDirection ?? '',
    targetUser: slot.targetUser ?? '', targetScene: slot.targetScene ?? '', selectionRequirement: slot.selectionRequirement ?? '',
    requiredFeatures: slot.requiredFeatures ?? [], excludedFeatures: slot.excludedFeatures ?? [], quantityTarget: slot.quantityTarget ?? '',
    status: slot.status ?? 'planned', linkedProductId: slot.linkedProductId ?? ''
  }
}
function emptyCampaignFields(): Omit<CreateBrandOsCampaignInput, 'title' | 'parentId' | 'status' | 'summary'> {
  return { alias: '', type: 'unclassified', positioning: '', reason: '', objective: '', commercialGoal: '', targetAudience: '', targetScenario: '', boundary: '', selection: emptyCampaignSelection(), productSlots: [], visual: emptyCampaignVisual(), content: emptyCampaignContent(), relationships: emptyCampaignRelationships(), execution: emptyCampaignExecution() }
}

export class BrandOsService {
  private lastStatus: BrandOsKnowledgeStatus | undefined
  constructor(
    readonly database: BrandOsDatabase,
    readonly root: string,
    private readonly appDatabase: AppDatabase,
    private readonly adapter: OpenAiCompatibleAdapter,
    private readonly hubDatabase?: HubDatabase
  ) {}

  async needsV02Migration(): Promise<boolean> {
    try {
      const raw = JSON.parse(await readFile(this.resolveInside('AI/context_manifest.json'), 'utf8')) as { system_version?: string }
      return raw.system_version !== BRAND_OS_SEED_VERSION
    } catch { return false }
  }

  async initialize(): Promise<void> {
    await mkdir(this.root, { recursive: true })
    await Promise.all([
      '02_PRODUCTS/products', '03_CAMPAIGNS/candidate', '03_CAMPAIGNS/archive',
      '05_DECISIONS_AND_HISTORY/decisions', '06_BRAND_INBOX/items', '07_EXTERNAL_BRIEFS', '08_INTERNAL_REPORTS',
      '00_Brand_Principle', '01_Brand_Identity', '02_Visual_System', '03_Brand_Language',
      '04_Product_System', '05_World_Building', '06_Campaign_System', '07_Ecommerce_System'
    ].map((path) => mkdir(this.resolveInside(path), { recursive: true })))
    for (const [path, content] of Object.entries(BRAND_OS_SEED)) {
      const target = this.resolveInside(path)
      await mkdir(dirname(target), { recursive: true })
      try { await stat(target) } catch { await this.atomicWrite(target, content) }
    }
    await this.migrateToCurrentVersion()
    this.database.setSetting('knowledge_root', this.root)
    this.database.setSetting('seed_version', BRAND_OS_SEED_VERSION)
    this.database.setSetting('knowledge_schema_version', BRAND_OS_SEED_VERSION)
    await this.refresh()
    if (!(await this.decisions()).some((item) => item.id === BRAND_OS_V02_APPROVAL_DECISION_ID)) {
      await this.createDecision({
        id: BRAND_OS_V02_APPROVAL_DECISION_ID,
        title: 'Brand OS V0.2 架构方向批准',
        decision: '在 V0.1 的品牌治理与资产基础上，以最小破坏方式增加 Brand Inbox、Campaign Center V2、Product Slot 和 External Brief，形成从原始思考、人工收敛、企划定义到外部协作输出的链路。',
        reason: '真实品牌运营需要把 GPT 与灵感产生的可能性收敛为人类确认的品牌需求，并把需求准确传递给供应商、设计师和内容协作者。',
        rejected: '不重写 V0.1；不删除现有数据；不允许 AI 自动改变状态、品牌事实或决策；External Brief 不自动发送。',
        relatedEntities: ['idea-余光里-课间-企划'], decidedBy: '用户确认', decidedAt: '2026-08-09', reviewAt: '',
        type: 'architecture_decision', implementationStatus: 'approved', evidenceRefs: ['Brand OS V0.2 Upgrade Plan']
      })
    }
    if (!(await this.decisions()).some((item) => item.id === BRAND_OS_V021_REFINEMENT_DECISION_ID)) {
      await this.createDecision({
        id: BRAND_OS_V021_REFINEMENT_DECISION_ID,
        title: 'Brand OS V0.2.1 阅读优先界面原则',
        decision: '采用“品牌事实不可隐藏 / Brand Facts Must Be Visible”作为 Brand OS 界面原则：当前模块明确高亮，动态列表优先阅读，长文本完整展示。',
        reason: 'Brand OS 的首要任务是帮助用户准确理解品牌状态，阅读理解与信息完整应优先于编辑效率和页面紧凑。',
        rejected: '不增加新的业务字段或状态；不改写 Campaign 工作流；不把未来 Brief、Product Slot 与 Content Slot 预留提前实现。',
        relatedEntities: ['brand_system_principles', 'idea-余光里-课间-企划'], decidedBy: '用户确认', decidedAt: '2026-08-10', reviewAt: '',
        type: 'architecture_decision', implementationStatus: 'approved', evidenceRefs: ['Brand OS V0.2.1 Refinement Upgrade']
      })
    }
    if (!(await this.decisions()).some((item) => item.id === BRAND_OS_V022_INFORMATION_BOUNDARY_DECISION_ID)) {
      await this.createDecision({
        id: BRAND_OS_V022_INFORMATION_BOUNDARY_DECISION_ID,
        title: 'Brand OS V0.2.2 Information Boundary Architecture',
        decision: '建立 Information Output Layer：同一 Campaign 可生成 Level 1 External Collaboration Brief 与 Level 2 Internal Campaign Report；外部输出采用最小必要字段白名单，内部报告保留完整运营上下文。',
        reason: '完整 Campaign 包含品牌战略、用户判断、内容策略、商业目标与决策过程。外部协作者只应获得完成当前任务所需的信息。',
        rejected: '不复制 Campaign、Product 或资产事实；不回写派生报告；不把 Level 0/3 分类预留误称为已实现的身份访问控制；不自动发送 External Brief。',
        relatedEntities: ['information_boundary_principles', 'idea-余光里-课间-企划'], decidedBy: '用户确认', decidedAt: '2026-08-10', reviewAt: '',
        type: 'system_evolution', implementationStatus: 'approved', evidenceRefs: ['Brand OS V0.2.2 Information Architecture Upgrade', 'Brand OS V0.2.2+ Information Boundary Architecture']
      })
    }
    if (!(await this.decisions()).some((item) => item.id === BRAND_OS_V022_CLASSIFICATION_AUTHORIZATION_DECISION_ID)) {
      await this.createDecision({
        id: BRAND_OS_V022_CLASSIFICATION_AUTHORIZATION_DECISION_ID,
        title: 'V0.2.2 架构边界修正：Classification is not Authorization',
        decision: 'V0.2.2 只建立信息输出边界规范：同一企划按用途生成不同字段视图。信息分级、字段白名单与模板选择不等于身份访问授权。',
        reason: '真正的 Permission System 需要身份认证、角色模型与运行时授权校验；当前代码不能保证不同身份只看到被授权的信息。',
        rejected: '不把 Information Classification System 宣称为企业级权限控制；不把 V0.3+ 能力提前计入 V0.2.2 验收。',
        relatedEntities: ['information_boundary_principles'], decidedBy: '用户确认', decidedAt: '2026-08-10', reviewAt: '',
        type: 'architecture_decision', implementationStatus: 'approved', evidenceRefs: ['Brand OS V0.2.2 Architecture Boundary Calibration']
      })
    }
    if (!(await this.decisions()).some((item) => item.id === BRAND_OS_ARCHITECTURE_V1_DECISION_ID)) {
      await this.createDecision({
        id: BRAND_OS_ARCHITECTURE_V1_DECISION_ID,
        title: 'Brand OS Architecture V1 品牌中枢架构迁移',
        decision: '在既有 Brand OS 事实、Visual OS、Campaign Center 与 Hub 存储之上增量建立八模块架构层、README 启动协议、机器架构合同与任务路由；正式导入 Brand Language V0.3 和 Product Language V0.3。',
        reason: '人员、AI、Codex 和内容工具需要共享稳定的启动顺序、事实源、权限边界与版本规则。',
        rejected: '不删除或批量搬移旧运行目录；不建立平行产品、Campaign、Character 或视觉资产事实；不允许 AI 自主改变核心、状态或人工决策。',
        relatedEntities: ['brand-os', 'brand-language-v0.3', 'product-language-v0.3'],
        decidedBy: '用户指令', decidedAt: '2026-08-13', reviewAt: '',
        type: 'architecture_decision', implementationStatus: 'implemented',
        evidenceRefs: ['README.md', 'AI/architecture_contract.json', 'AI/context_manifest.json']
      })
    }
  }

  private async migrateToCurrentVersion(): Promise<void> {
    const path = this.resolveInside('AI/context_manifest.json')
    const content = await readFile(path, 'utf8')
    const raw = JSON.parse(content) as { system_version?: string }
    if (raw.system_version !== BRAND_OS_SEED_VERSION) {
      const migrated = migrateBrandOsManifestToV030(raw, now().slice(0, 10))
      migrated.active_campaigns = (await this.campaigns()).filter((item) => item.status === 'active').map((item) => item.id)
      await this.writeWithHash(path, `${JSON.stringify(migrated, null, 2)}\n`, sha(content))
    }
    const readmePath = this.resolveInside('README.md')
    const readme = await readFile(readmePath, 'utf8')
    let updated = readme.replace(/^> 版本：v[^\r\n]+/m, '> 版本：v0.3.0').replace(/> 状态：[^\r\n]+/m, '> 状态：品牌中枢架构层')
    if (!/^> 架构版本：/m.test(updated)) updated = updated.replace(/^> 版本：v0\.3\.0$/m, `> 版本：v0.3.0\n> 架构版本：v${BRAND_OS_ARCHITECTURE_VERSION}`)
    if (!updated.includes('<!-- BOS_ARCHITECTURE_V1_START -->')) updated += `\n\n${BRAND_OS_ARCHITECTURE_README_BLOCK}\n`
    if (!updated.includes('## V0.2 兼容升级')) updated += '\n\n## V0.2 兼容升级\n\n在 V0.1 品牌治理基础上增加 Brand Inbox、Campaign Center V2、Product Slot 与 External Brief。旧 Campaign 按默认值兼容读取，只有用户保存时才升级单文件。\n'
    if (!updated.includes('## V0.2.1 阅读优先')) updated += '\n\n## V0.2.1 阅读优先\n\n加入“品牌事实不可隐藏”原则，优化当前模块识别、动态列表阅读与长文本完整展示；不改变 V0.2 数据模型与业务状态机。\n'
    if (!updated.includes('## V0.2.2 信息边界')) updated += '\n\n## V0.2.2 信息边界\n\n建立 Information Output Layer：Level 1 Partner Brief 只读取执行所需字段，Level 2 Internal Campaign Report 展示完整内部企划；两者均为带来源哈希的派生快照，不改变事实源。\n'
    if (!updated.includes('## V0.2.3 视觉与表达层')) updated += '\n\n## V0.2.3 视觉与表达层\n\nBrand Compass 按 Brand Core、Brand Identity、Campaign System 分层组织品牌语言、Logo、字体、品牌色与企划视觉框架。具体 Campaign Profile 保持在 P3 Campaign Layer，不写入 P1 Brand Core。\n'
    if (!updated.includes('## V0.3.0 Architecture V1')) updated += '\n\n## V0.3.0 Architecture V1\n\n增量建立 Brand Principle、Brand Identity、Visual System、Brand Language、Product System、World Building、Campaign System 与 Ecommerce System 入口；导入 Brand Language V0.3 与 Product Language V0.3，旧运行目录保留为事实、状态、资产与历史记录层。\n'
    if (updated !== readme) await this.writeWithHash(readmePath, updated, sha(readme))

    const modelRulesPath = this.resolveInside('AI/model_rules.md')
    const modelRules = await readFile(modelRulesPath, 'utf8')
    if (!modelRules.includes('<!-- BOS_ARCHITECTURE_V1_MODEL_RULES_START -->')) {
      await this.writeWithHash(modelRulesPath, `${modelRules.trimEnd()}\n\n${BRAND_OS_ARCHITECTURE_MODEL_RULES_BLOCK}\n`, sha(modelRules))
    }
  }

  private resolveInside(path: string): string {
    const target = normalize(resolve(this.root, ...slash(path).split('/')))
    const root = normalize(resolve(this.root))
    const rel = relative(root, target)
    if (!rel || rel === '.') return target
    if (rel.startsWith('..') || resolve(target) === resolve(root)) throw new Error('知识文件路径越界，已拒绝访问。')
    return target
  }

  private async atomicWrite(path: string, content: string): Promise<void> {
    await mkdir(dirname(path), { recursive: true })
    const partial = `${path}.${randomUUID()}.partial`
    await writeFile(partial, content.replace(/\r\n/g, '\n'), 'utf8')
    await rename(partial, path)
  }

  private async writeWithHash(path: string, content: string, expectedHash?: string): Promise<string> {
    if (expectedHash) {
      let current: string
      try { current = sha(await readFile(path)) } catch { throw new Error('原文件已经不存在，请刷新知识库后重试。') }
      if (current !== expectedHash) throw new Error('文件已被外部修改，已阻止覆盖。请刷新知识库并重新确认。')
    }
    await this.atomicWrite(path, content)
    return sha(content.replace(/\r\n/g, '\n'))
  }

  private async walk(path = this.root): Promise<string[]> {
    const result: string[] = []
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const target = join(path, entry.name)
      const info = await lstat(target)
      if (info.isSymbolicLink()) continue
      if (info.isDirectory()) result.push(...await this.walk(target))
      else if (info.isFile() && ['.md', '.json'].includes(extname(entry.name).toLowerCase())) result.push(target)
    }
    return result
  }

  private priorityFor(path: string): string {
    if (isCoreKnowledgePath(path)) return 'P1'
    if (path.startsWith('01_CURRENT_STATE/')) return 'P2'
    if (path.includes('/active/') || path.startsWith('02_PRODUCTS/products/')) return 'P3'
    if (path.startsWith('05_DECISIONS')) return 'P4'
    if (path.startsWith('07_EXTERNAL_BRIEFS/')) return 'P4'
    if (path.startsWith('08_INTERNAL_REPORTS/')) return 'P4'
    if (path.startsWith('06_BRAND_INBOX/')) return 'P5'
    if (path.includes('/idea_bank/')) return 'P5'
    if (path.toLowerCase().includes('archive')) return 'P6'
    return path === 'README.md' ? 'P1' : '—'
  }

  private kindFor(path: string): BrandOsKnowledgeFile['kind'] {
    if (path === 'README.md') return 'readme'
    if (path.startsWith('04_Product_System/')) return 'product'
    if (path.startsWith('06_Campaign_System/')) return 'campaign'
    if (isCoreKnowledgePath(path)) return 'core'
    if (path.startsWith('01_CURRENT_STATE/')) return 'state'
    if (path.startsWith('02_PRODUCTS/products/')) return 'product'
    if (path.startsWith('02_PRODUCTS/')) return 'product'
    if (path.includes('/idea_bank/')) return 'idea'
    if (path.startsWith('03_CAMPAIGNS/')) return 'campaign'
    if (path.startsWith('05_DECISIONS')) return 'decision'
    if (path.startsWith('04_BRAND_ASSETS/')) return 'asset'
    if (path.startsWith('AI/')) return 'ai'
    if (path.startsWith('06_BRAND_INBOX/')) return 'inbox'
    if (path.startsWith('07_EXTERNAL_BRIEFS/')) return 'brief'
    if (path.startsWith('08_INTERNAL_REPORTS/')) return 'report'
    return 'other'
  }

  private async manifest(): Promise<Manifest> {
    const raw = JSON.parse(await readFile(this.resolveInside('AI/context_manifest.json'), 'utf8')) as Manifest
    if (!raw || raw.system_version !== BRAND_OS_SEED_VERSION || raw.architecture_version !== BRAND_OS_ARCHITECTURE_VERSION || !Array.isArray(raw.always_load) || !raw.routes) throw new Error('context_manifest.json 结构或架构版本无效。')
    for (const path of [...raw.always_load, ...Object.values(raw.routes).flat()]) this.resolveInside(path)
    return raw
  }

  private async architectureContract(): Promise<ArchitectureContract> {
    const raw = JSON.parse(await readFile(this.resolveInside('AI/architecture_contract.json'), 'utf8')) as ArchitectureContract
    if (!raw || raw.architecture_version !== BRAND_OS_ARCHITECTURE_VERSION || !Array.isArray(raw.required_files)) {
      throw new Error('architecture_contract.json 结构或架构版本无效。')
    }
    for (const path of raw.required_files) this.resolveInside(path)
    return raw
  }

  async refresh(): Promise<BrandOsKnowledgeStatus> {
    const files: BrandOsKnowledgeFile[] = []
    const invalidFiles: string[] = []
    const ids = new Map<string, string>()
    const conflicts: string[] = []
    for (const absolute of await this.walk()) {
      const path = slash(relative(this.root, absolute))
      const bytes = await readFile(absolute)
      const content = bytes.toString('utf8')
      const warnings: string[] = []
      let valid = true
      if (extname(path).toLowerCase() === '.json') {
        try { JSON.parse(content) } catch { valid = false; warnings.push('JSON 无法解析。') }
      }
      const parsed = parseDocument(content)
      const entityId = typeof parsed.meta.id === 'string' ? parsed.meta.id : ''
      if (entityId) {
        const previous = ids.get(entityId)
        if (previous) conflicts.push(`实体 ID ${entityId} 同时出现在 ${previous} 与 ${path}。`)
        else ids.set(entityId, path)
      }
      if (!valid) invalidFiles.push(path)
      const info = await stat(absolute)
      files.push({ path, title: firstHeading(parsed.body || content), kind: this.kindFor(path), priority: this.priorityFor(path), hash: sha(bytes), byteSize: bytes.byteLength, readOnly: isCoreKnowledgePath(path), valid, updatedAt: info.mtime.toISOString(), warnings })
    }
    let missingFiles: string[] = []
    let systemVersion = BRAND_OS_SEED_VERSION
    try {
      const [manifest, contract] = await Promise.all([this.manifest(), this.architectureContract()]); systemVersion = manifest.system_version
      const known = new Set(files.map((file) => file.path))
      missingFiles = [...new Set([...manifest.always_load, ...Object.values(manifest.routes).flat(), ...contract.required_files])].filter((path) => !known.has(path))
    } catch (error) {
      invalidFiles.push('AI/context_manifest.json', 'AI/architecture_contract.json')
      conflicts.push(publicError(error))
    }
    files.sort((a, b) => a.path.localeCompare(b.path, 'zh-CN'))
    this.database.replaceDocuments(files)
    this.lastStatus = { root: this.root, systemVersion, initialized: true, totalFiles: files.length, indexedFiles: files.length, missingFiles, invalidFiles: [...new Set(invalidFiles)], conflicts, lastIndexedAt: now(), files }
    return this.lastStatus
  }

  async status(): Promise<BrandOsKnowledgeStatus> { return this.lastStatus ?? this.refresh() }
  async openRoot(): Promise<void> { const error = await shell.openPath(this.root); if (error) throw new Error(`无法打开 Brand OS 目录：${error}`) }

  async coreSections(): Promise<BrandOsCoreSection[]> {
    const sections: Array<{ path: string; breadcrumb: string[]; priority?: 'P1' | 'P3'; proposalAllowed?: boolean }> = [
      { path: '00_Brand_Principle/Brand Philosophy V1.0.md', breadcrumb: ['Brand OS Architecture V1', '00 Brand Principle'] },
      { path: '01_Brand_Identity/README.md', breadcrumb: ['Brand OS Architecture V1', '01 Brand Identity'] },
      { path: '02_Visual_System/README.md', breadcrumb: ['Brand OS Architecture V1', '02 Visual System'] },
      { path: '03_Brand_Language/README.md', breadcrumb: ['Brand OS Architecture V1', '03 Brand Language'] },
      { path: '03_Brand_Language/Brand Language V0.3.md', breadcrumb: ['Brand OS Architecture V1', '03 Brand Language'] },
      { path: '04_Product_System/README.md', breadcrumb: ['Brand OS Architecture V1', '04 Product System'] },
      { path: '04_Product_System/Product Language V0.3.md', breadcrumb: ['Brand OS Architecture V1', '04 Product System'] },
      { path: '05_World_Building/World Building Principle V1.0.md', breadcrumb: ['Brand OS Architecture V1', '05 World Building'] },
      { path: '05_World_Building/Reality Fantasy Balance V1.0.md', breadcrumb: ['Brand OS Architecture V1', '05 World Building'] },
      { path: '06_Campaign_System/README.md', breadcrumb: ['Brand OS Architecture V1', '06 Campaign System'] },
      { path: '07_Ecommerce_System/Language Architecture V1.0.md', breadcrumb: ['Brand OS Architecture V1', '07 Ecommerce System'] },
      { path: '07_Ecommerce_System/Shelf Language V1.0.md', breadcrumb: ['Brand OS Architecture V1', '07 Ecommerce System'] },
      { path: '07_Ecommerce_System/Conversion Language V1.0.md', breadcrumb: ['Brand OS Architecture V1', '07 Ecommerce System'] },
      { path: '07_Ecommerce_System/Evidence Layer V1.0.md', breadcrumb: ['Brand OS Architecture V1', '07 Ecommerce System'] },
      { path: '07_Ecommerce_System/Product Page Architecture V1.0.md', breadcrumb: ['Brand OS Architecture V1', '07 Ecommerce System'] },
      { path: '00_BRAND_CORE/brand_identity.md', breadcrumb: ['Brand Foundation & Governance', 'Brand Foundation'] },
      { path: '00_BRAND_CORE/brand_philosophy.md', breadcrumb: ['Brand Foundation & Governance', 'Brand Foundation'] },
      { path: '00_BRAND_CORE/product_principles.md', breadcrumb: ['Brand Foundation & Governance', 'Product Principles'] },
      { path: '00_BRAND_CORE/culture_language.md', breadcrumb: ['Brand Foundation & Governance', 'Culture Language'] },
      { path: '00_BRAND_CORE/brand_system_principles.md', breadcrumb: ['Brand Foundation & Governance', 'Governance'] },
      { path: '00_BRAND_CORE/information_boundary_principles.md', breadcrumb: ['Brand Foundation & Governance', 'Governance'] },
      { path: '00_BRAND_CORE/brand_redlines.md', breadcrumb: ['Brand Foundation & Governance', 'Governance'] },
      { path: '00_BRAND_CORE/visual_expression/01_brand_core/brand_language_system_v1.md', breadcrumb: ['Visual & Expression Layer', '01 Brand Core'] },
      { path: '00_BRAND_CORE/visual_expression/02_brand_identity/logo_system_v1.md', breadcrumb: ['Visual & Expression Layer', '02 Brand Identity'] },
      { path: '00_BRAND_CORE/visual_expression/02_brand_identity/typography_system_v1.md', breadcrumb: ['Visual & Expression Layer', '02 Brand Identity'] },
      { path: '00_BRAND_CORE/visual_expression/02_brand_identity/color_system_v1.md', breadcrumb: ['Visual & Expression Layer', '02 Brand Identity'] },
      { path: '00_BRAND_CORE/visual_expression/03_campaign_system/campaign_visual_system_v1.md', breadcrumb: ['Visual & Expression Layer', '03 Campaign System'] },
      { path: '03_CAMPAIGNS/active/profiles/idea-余光里-课间-企划-campaign-visual-profile-v1.md', breadcrumb: ['Visual & Expression Layer', '03 Campaign System', 'Campaign Profiles'], priority: 'P3', proposalAllowed: false }
    ]
    return Promise.all(sections.map(async ({ path, breadcrumb, priority = 'P1', proposalAllowed = true }) => {
      const content = await readFile(this.resolveInside(path), 'utf8')
      const relativeId = path.startsWith('00_BRAND_CORE/') ? path.slice('00_BRAND_CORE/'.length).replace(/\.md$/i, '') : path.replace(/\.md$/i, '')
      const id = relativeId.includes('/') ? relativeId.replaceAll('/', '__') : relativeId
      return { id, title: firstHeading(content), path, breadcrumb, priority, proposalAllowed, content, hash: sha(content), locked: true as const }
    }))
  }

  async coreAssetDataUrl(currentPath: string, source: string): Promise<string> {
    if (!source.trim() || /^[a-z][a-z0-9+.-]*:/i.test(source) || source.startsWith('//')) throw new Error('只允许读取 Brand OS 内的相对图片引用。')
    let decoded: string
    try { decoded = decodeURIComponent(source.split(/[?#]/, 1)[0]) } catch { throw new Error('图片引用编码无效。') }
    const target = this.resolveInside(join(dirname(currentPath), decoded))
    const assetRoot = this.resolveInside('04_BRAND_ASSETS/visual')
    const [assetRootReal, targetReal] = await Promise.all([realpath(assetRoot), realpath(target)])
    const assetRelative = relative(assetRootReal, targetReal)
    if (!assetRelative || assetRelative === '..' || assetRelative.startsWith(`..${sep}`) || isAbsolute(assetRelative)) throw new Error('只允许预览 Visual Brand Assets 中的图片。')
    const extension = extname(targetReal).toLowerCase()
    const mimeTypes: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' }
    const mimeType = mimeTypes[extension]
    if (!mimeType) throw new Error('不支持该图片格式。')
    const info = await stat(targetReal)
    if (!info.isFile() || info.size > 25 * 1024 * 1024) throw new Error('图片不是普通文件或超过 25 MB 预览限制。')
    return `data:${mimeType};base64,${(await readFile(targetReal)).toString('base64')}`
  }

  async proposeCore(input: { sectionId: string; originalHash: string; proposedContent: string; reason: string }): Promise<BrandOsCoreProposal> {
    const section = (await this.coreSections()).find((item) => item.id === input.sectionId)
    if (!section) throw new Error('找不到指定 Brand Core 文件。')
    if (!section.proposalAllowed) throw new Error('该条目是 P3 Campaign Profile，只能在 Campaign Layer 中维护，不能作为 P1 Core 修改提案。')
    if (section.hash !== input.originalHash) throw new Error('Brand Core 已被外部修改，请刷新后重新提出建议。')
    return this.database.createProposal({ sectionId: section.id, path: section.path, originalHash: section.hash, originalContent: section.content, proposedContent: input.proposedContent, reason: input.reason })
  }

  async decideCore(input: { id: string; approve: boolean; decidedBy: string }): Promise<BrandOsCoreProposal> {
    const proposal = this.database.proposal(input.id)
    if (proposal.status !== 'pending') throw new Error('该提案已经处理。')
    if (!input.approve) return this.database.decideProposal(input.id, 'rejected')
    await this.writeWithHash(this.resolveInside(proposal.path), proposal.proposedContent, proposal.originalHash)
    await this.createDecision({ title: `批准 Core 修改：${proposal.sectionId}`, decision: `批准对 ${proposal.path} 的修改。`, reason: proposal.reason, rejected: '', relatedEntities: [proposal.sectionId], decidedBy: input.decidedBy, decidedAt: now().slice(0, 10), reviewAt: '', type: 'core_change', implementationStatus: 'implemented', evidenceRefs: [proposal.path] })
    const decided = this.database.decideProposal(input.id, 'approved')
    await this.refresh()
    return decided
  }

  private productFrom(path: string, content: string): BrandOsProduct | undefined {
    const parsed = parseDocument(content); if (parsed.meta.entity_type !== 'product' || typeof parsed.meta.data !== 'object' || !parsed.meta.data) return undefined
    const data = parsed.meta.data as Partial<BrandOsProduct>
    return { id: String(parsed.meta.id), name: data.name ?? String(parsed.meta.title ?? ''), series: data.series ?? '', generation: data.generation ?? '', status: (data.status ?? parsed.meta.status ?? 'concept') as BrandOsProductStatus, reason: data.reason ?? '', coreUser: data.coreUser ?? '', coreScene: data.coreScene ?? '', userProblem: data.userProblem ?? '', primaryExperience: data.primaryExperience ?? '', secondaryExperience: data.secondaryExperience ?? '', nonGoals: data.nonGoals ?? '', performanceTargets: data.performanceTargets ?? '', framePlan: data.framePlan ?? '', lensPlan: data.lensPlan ?? '', individualConfig: data.individualConfig ?? '', versions: data.versions ?? '', price: data.price ?? '', cultureExpression: data.cultureExpression ?? '', validation: data.validation ?? emptyValidation(), contentTranslation: data.contentTranslation ?? '', nextGeneration: data.nextGeneration ?? '', links: data.links ?? emptyLinks(), sourcePath: path, hash: sha(content), createdAt: String(parsed.meta.created_at ?? ''), updatedAt: String(parsed.meta.updated_at ?? '') }
  }

  async products(): Promise<BrandOsProduct[]> {
    const result: BrandOsProduct[] = []
    for (const absolute of await this.walk(this.resolveInside('02_PRODUCTS/products'))) {
      const path = slash(relative(this.root, absolute)); const content = await readFile(absolute, 'utf8'); const product = this.productFrom(path, content); if (product) result.push(product)
    }
    return result.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }
  async product(id: string): Promise<BrandOsProduct> { const item = (await this.products()).find((product) => product.id === id); if (!item) throw new Error('找不到该产品定义。'); return item }
  private validateProduct(product: CreateBrandOsProductInput): void {
    if (!['approved', 'on_sale'].includes(product.status)) return
    const required = [product.reason, product.coreUser, product.coreScene, product.primaryExperience, product.framePlan, product.lensPlan, product.validation.sample, product.validation.wearTest, product.validation.optical, product.validation.userFeedback]
    if (required.some((value) => !value.trim())) throw new Error('产品进入已批准或在售前，必须完成存在理由、用户、场景、核心体验、镜架、镜片及四项验证证据。')
  }
  private renderProduct(product: CreateBrandOsProductInput & { id: string; createdAt: string; updatedAt: string }): string {
    const { id: _id, expectedHash: _expectedHash, createdAt: _createdAt, updatedAt: _updatedAt, ...data } = product
    return `${frontmatter({ schema_version: '1.0', entity_type: 'product', id: product.id, title: product.name, status: product.status, created_at: product.createdAt, updated_at: product.updatedAt, data })}# ${product.name}\n\n## 一句话存在理由\n${product.reason}\n\n## 用户与场景\n- 核心用户：${product.coreUser}\n- 核心场景：${product.coreScene}\n- 当前问题：${product.userProblem}\n\n## 核心体验\n${product.primaryExperience}\n\n## 产品验证\n- 样品：${product.validation.sample}\n- 佩戴测试：${product.validation.wearTest}\n- 光学验证：${product.validation.optical}\n- 用户反馈：${product.validation.userFeedback}\n`
  }
  async createProduct(input: CreateBrandOsProductInput): Promise<BrandOsProduct> {
    this.validateProduct(input); const id = input.id || safeId(input.name, 'product'); if ((await this.products()).some((item) => item.id === id)) throw new Error('产品 ID 已存在。')
    const stamp = now(); const path = this.resolveInside(`02_PRODUCTS/products/${id}.md`); await this.writeWithHash(path, this.renderProduct({ ...input, id, createdAt: stamp, updatedAt: stamp }))
    await this.refresh(); return this.product(id)
  }
  async saveProduct(input: SaveBrandOsProductInput): Promise<BrandOsProduct> {
    this.validateProduct(input); const existing = await this.product(input.id); const updatedAt = now(); await this.writeWithHash(this.resolveInside(existing.sourcePath), this.renderProduct({ ...input, id: input.id, createdAt: existing.createdAt, updatedAt }), input.expectedHash)
    await this.refresh(); return this.product(input.id)
  }

  private campaignFrom(path: string, content: string): BrandOsCampaign | undefined {
    const parsed = parseDocument(content); if (parsed.meta.entity_type !== 'campaign' || typeof parsed.meta.data !== 'object' || !parsed.meta.data) return undefined
    const data = parsed.meta.data as Partial<BrandOsCampaign>
    const legacy = data as Partial<BrandOsCampaign> & { commercialObjective?: string; targetScenes?: string; productIds?: string[]; characterIds?: string[]; assetIds?: string[]; contentRefs?: string[] }
    return { id: String(parsed.meta.id), title: data.title ?? String(parsed.meta.title ?? ''), alias: data.alias ?? '', parentId: data.parentId ?? String(parsed.meta.parent_id ?? ''), status: (data.status ?? parsed.meta.status ?? 'idea') as BrandOsCampaignStatus, type: data.type ?? 'unclassified', positioning: data.positioning ?? '', summary: data.summary ?? '', reason: data.reason ?? '', objective: data.objective ?? '', commercialGoal: data.commercialGoal ?? legacy.commercialObjective ?? '', targetAudience: data.targetAudience ?? '', targetScenario: data.targetScenario ?? legacy.targetScenes ?? '', boundary: data.boundary ?? '', selection: { ...emptyCampaignSelection(), ...(data.selection ?? {}) }, productSlots: (data.productSlots ?? []).map(normalizeProductSlot), visual: { ...emptyCampaignVisual(), ...(data.visual ?? {}) }, content: { ...emptyCampaignContent(), ...(data.content ?? {}) }, relationships: { ...emptyCampaignRelationships(), ...(data.relationships ?? {}), productIds: data.relationships?.productIds ?? legacy.productIds ?? [], characterIds: data.relationships?.characterIds ?? legacy.characterIds ?? [], visualAssetIds: data.relationships?.visualAssetIds ?? legacy.assetIds ?? [], contentAssetIds: data.relationships?.contentAssetIds ?? legacy.contentRefs ?? [] }, execution: { ...emptyCampaignExecution(), ...(data.execution ?? {}) }, sourcePath: path, hash: sha(content), createdAt: String(parsed.meta.created_at ?? ''), updatedAt: String(parsed.meta.updated_at ?? '') }
  }
  async campaigns(): Promise<BrandOsCampaign[]> {
    const result: BrandOsCampaign[] = []
    for (const absolute of await this.walk(this.resolveInside('03_CAMPAIGNS'))) {
      const path = slash(relative(this.root, absolute)); const content = await readFile(absolute, 'utf8'); const campaign = this.campaignFrom(path, content); if (campaign) result.push(campaign)
    }
    return result.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }
  async campaign(id: string): Promise<BrandOsCampaign> { const item = (await this.campaigns()).find((campaign) => campaign.id === id); if (!item) throw new Error('找不到该企划。'); return item }
  private campaignFolder(status: BrandOsCampaignStatus): string { return status === 'archive' ? 'archive' : status === 'idea' ? 'idea_bank' : status }
  private renderCampaign(campaign: CreateBrandOsCampaignInput & { id: string; createdAt: string; updatedAt: string }): string {
    const data = {
      title: campaign.title, alias: campaign.alias, parentId: campaign.parentId, status: campaign.status, type: campaign.type,
      positioning: campaign.positioning, summary: campaign.summary, reason: campaign.reason, objective: campaign.objective,
      commercialGoal: campaign.commercialGoal, targetAudience: campaign.targetAudience, targetScenario: campaign.targetScenario,
      boundary: campaign.boundary, selection: campaign.selection, productSlots: campaign.productSlots.map(normalizeProductSlot),
      visual: campaign.visual, content: campaign.content, relationships: campaign.relationships, execution: { ...emptyCampaignExecution(), ...campaign.execution }
    }
    return `${frontmatter({ schema_version: '2.0', entity_type: 'campaign', id: campaign.id, title: campaign.title, parent_id: campaign.parentId, status: campaign.status, created_at: campaign.createdAt, updated_at: campaign.updatedAt, data })}# ${campaign.title}\n\n${campaign.summary}\n\n## 企划定位\n${campaign.positioning}\n\n## 发起原因\n${campaign.reason}\n\n## 产品目标\n${campaign.objective}\n\n## 商业目标\n${campaign.commercialGoal}\n\n## 目标人群与场景\n- 目标人群：${campaign.targetAudience}\n- 核心场景：${campaign.targetScenario}\n\n## 视觉母题\n${campaign.visual.motifs.map((item) => `- ${item}`).join('\n')}\n\n## 选品方向\n${campaign.selection.goal}\n\n## 内容核心表达\n${campaign.content.coreMessage}\n\n## 边界\n${campaign.boundary}\n\n## 当前执行\n- 负责人：${campaign.execution.owner}\n- 下一动作：${campaign.execution.nextAction}\n- 阻塞项：${campaign.execution.blockers}\n`
  }
  async createCampaign(input: CreateBrandOsCampaignInput): Promise<BrandOsCampaign> {
    const id = input.id || safeId(input.title, input.status === 'idea' ? 'idea' : 'campaign'); if ((await this.campaigns()).some((item) => item.id === id)) throw new Error('企划 ID 已存在。')
    const stamp = now(); const path = this.resolveInside(`03_CAMPAIGNS/${this.campaignFolder(input.status)}/${id}.md`); await this.writeWithHash(path, this.renderCampaign({ ...input, id, createdAt: stamp, updatedAt: stamp }))
    await this.refresh(); return this.campaign(id)
  }
  async saveCampaign(input: SaveBrandOsCampaignInput): Promise<BrandOsCampaign> {
    const existing = await this.campaign(input.id); if (existing.status !== input.status) throw new Error('企划状态请使用明确的状态转换操作。')
    await this.writeWithHash(this.resolveInside(existing.sourcePath), this.renderCampaign({ ...input, id: input.id, createdAt: existing.createdAt, updatedAt: now() }), input.expectedHash)
    await this.refresh(); return this.campaign(input.id)
  }
  async transitionCampaign(input: { id: string; status: BrandOsCampaignStatus; expectedHash: string }): Promise<BrandOsCampaign> {
    const existing = await this.campaign(input.id); if (existing.hash !== input.expectedHash) throw new Error('企划文件已改变，请刷新后重试。')
    const target = this.resolveInside(`03_CAMPAIGNS/${this.campaignFolder(input.status)}/${existing.id}.md`)
    const rendered = this.renderCampaign({ ...existing, status: input.status, expectedHash: input.expectedHash, createdAt: existing.createdAt, updatedAt: now() })
    await this.writeWithHash(target, rendered)
    if (normalize(target) !== normalize(this.resolveInside(existing.sourcePath))) {
      const { unlink } = await import('node:fs/promises'); await unlink(this.resolveInside(existing.sourcePath))
    }
    await this.createDecision({ title: `企划状态变更：${existing.title}`, decision: `${existing.status} → ${input.status}`, reason: '用户在企划中心明确确认状态转换。', rejected: '', relatedEntities: [existing.id], decidedBy: '用户', decidedAt: now().slice(0, 10), reviewAt: '', type: 'status_change', implementationStatus: 'implemented', evidenceRefs: [target] })
    await this.refresh(); return this.campaign(input.id)
  }

  async campaignProgress(id: string): Promise<BrandOsCampaignProgress> {
    const campaign = await this.campaign(id)
    const filled = (values: Array<string | string[]>): number => values.filter((value) => Array.isArray(value) ? value.length > 0 : value.trim().length > 0).length
    const percent = (done: number, total: number): number => total ? Math.round(done / total * 100) : 0
    const overviewValues = [campaign.positioning, campaign.summary, campaign.reason, campaign.objective, campaign.commercialGoal, campaign.targetAudience, campaign.targetScenario, campaign.boundary]
    const selectionValues = [campaign.selection.goal, campaign.selection.keywords, campaign.selection.preferredShapes, campaign.selection.preferredMaterials, campaign.selection.preferredColors, campaign.selection.excludedFeatures, campaign.selection.priceDirection, campaign.selection.skuTarget, campaign.selection.usageDirection]
    const products = new Map((await this.products()).map((item) => [item.id, item]))
    const productWeights: Record<BrandOsProductStatus, number> = { concept: 20, candidate: 35, validation: 60, approved: 85, on_sale: 100, historical: 100 }
    const activeSlots = campaign.productSlots.filter((slot) => slot.status !== 'cancelled')
    const productScores = activeSlots.map((slot) => slot.linkedProductId ? productWeights[products.get(slot.linkedProductId)?.status ?? 'concept'] : 0)
    const linkedProducts = activeSlots.filter((slot) => slot.linkedProductId && products.has(slot.linkedProductId)).length
    const visual = this.hubDatabase?.assetProgress(campaign.relationships.visualAssetIds) ?? { total: campaign.relationships.visualAssetIds.length, found: 0, confirmed: 0, percent: 0 }
    const content = this.hubDatabase?.assetProgress(campaign.relationships.contentAssetIds) ?? { total: campaign.relationships.contentAssetIds.length, found: 0, confirmed: 0, percent: 0 }
    const released = activeSlots.filter((slot) => products.get(slot.linkedProductId)?.status === 'on_sale').length
    const warnings: string[] = []
    const duplicateIds = (values: string[]): string[] => values.filter((value, index) => values.indexOf(value) !== index)
    for (const id of [...new Set(activeSlots.map((slot) => slot.linkedProductId).filter((id) => id && !products.has(id)))]) warnings.push(`Product Slot 关联的产品 ${id} 不存在。`)
    for (const id of [...new Set(campaign.relationships.productIds.filter((id) => !products.has(id)))]) warnings.push(`补充关联产品 ${id} 不存在。`)
    for (const id of [...new Set(duplicateIds([...activeSlots.map((slot) => slot.linkedProductId).filter(Boolean), ...campaign.relationships.productIds]))]) warnings.push(`产品关系 ${id} 重复出现；读取时已去重，但未自动修改主数据。`)
    if (visual.found < visual.total) warnings.push(`${visual.total - visual.found} 个 Visual Asset ID 无法解析。`)
    if (content.found < content.total) warnings.push(`${content.total - content.found} 个 Content Asset ID 无法解析。`)
    return {
      campaignId: campaign.id, generatedAt: now(), readOnly: true,
      stages: [
        { id: 'definition', label: '企划定义', percent: percent(filled(overviewValues), overviewValues.length), evidence: `${filled(overviewValues)}/${overviewValues.length} 个核心字段已定义` },
        { id: 'selection', label: '选品', percent: percent(filled(selectionValues), selectionValues.length), evidence: `${filled(selectionValues)}/${selectionValues.length} 个选品维度已定义` },
        { id: 'product', label: '产品定义', percent: productScores.length ? Math.round(productScores.reduce((sum, score) => sum + score, 0) / productScores.length) : 0, evidence: `${linkedProducts}/${activeSlots.length} 个 Product Slot 已连接真实产品` },
        { id: 'visual', label: '视觉资产', percent: visual.percent, evidence: `${visual.confirmed}/${visual.total} 个关联资产已在内容中枢确认；${visual.found} 个 ID 可解析` },
        { id: 'content', label: '内容生产', percent: content.percent, evidence: `${content.confirmed}/${content.total} 个关联内容资产已在内容中枢确认；${content.found} 个 ID 可解析` },
        { id: 'launch', label: '商品上线', percent: percent(released, activeSlots.length), evidence: `${released}/${activeSlots.length} 个 Product Slot 的真实产品处于在售状态` }
      ],
      warnings
    }
  }

  private inboxFrom(path: string, content: string): BrandOsInboxItem | undefined {
    const parsed = parseDocument(content)
    if (parsed.meta.entity_type !== 'brand_inbox_item' || typeof parsed.meta.data !== 'object' || !parsed.meta.data) return undefined
    const data = parsed.meta.data as Partial<BrandOsInboxItem>
    return {
      id: String(parsed.meta.id), title: data.title ?? String(parsed.meta.title ?? ''), sourceType: data.sourceType ?? 'manual',
      sourceRef: data.sourceRef ?? '', rawContent: data.rawContent ?? '', refinedContent: data.refinedContent ?? '', status: data.status ?? 'generated',
      suggestedCategories: data.suggestedCategories ?? [], suggestedKeywords: data.suggestedKeywords ?? [], suggestedTargets: data.suggestedTargets ?? [],
      promotionLinks: data.promotionLinks ?? [], history: data.history ?? [], sourcePath: path, hash: sha(content),
      createdAt: String(parsed.meta.created_at ?? ''), updatedAt: String(parsed.meta.updated_at ?? '')
    }
  }

  async inboxItems(): Promise<BrandOsInboxItem[]> {
    const result: BrandOsInboxItem[] = []
    for (const absolute of await this.walk(this.resolveInside('06_BRAND_INBOX/items'))) {
      const path = slash(relative(this.root, absolute)); const content = await readFile(absolute, 'utf8'); const item = this.inboxFrom(path, content)
      if (item) result.push(item)
    }
    return result.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  async inboxItem(id: string): Promise<BrandOsInboxItem> {
    const item = (await this.inboxItems()).find((candidate) => candidate.id === id)
    if (!item) throw new Error('找不到该品牌收件箱条目。')
    return item
  }

  private renderInbox(item: Omit<BrandOsInboxItem, 'sourcePath' | 'hash'>): string {
    const data = {
      title: item.title, sourceType: item.sourceType, sourceRef: item.sourceRef, rawContent: item.rawContent, refinedContent: item.refinedContent,
      status: item.status, suggestedCategories: item.suggestedCategories, suggestedKeywords: item.suggestedKeywords,
      suggestedTargets: item.suggestedTargets, promotionLinks: item.promotionLinks, history: item.history
    }
    return `${frontmatter({ schema_version: '1.0', entity_type: 'brand_inbox_item', id: item.id, title: item.title, status: item.status, created_at: item.createdAt, updated_at: item.updatedAt, data })}# ${item.title}\n\n> 状态：${item.status} · 来源：${item.sourceType}${item.sourceRef ? ` · ${item.sourceRef}` : ''}\n\n## 原始内容\n${item.rawContent}\n\n## 提炼稿\n${item.refinedContent || '—'}\n\n## AI 建议（未自动采纳）\n- 分类：${item.suggestedCategories.join('、') || '—'}\n- 关键词：${item.suggestedKeywords.join('、') || '—'}\n- 建议归属：${item.suggestedTargets.join('、') || '—'}\n`
  }

  async createInbox(input: CreateBrandOsInboxInput): Promise<BrandOsInboxItem> {
    const id = input.id || safeId(input.title, 'inbox')
    if ((await this.inboxItems()).some((item) => item.id === id)) throw new Error('品牌收件箱 ID 已存在。')
    const stamp = now()
    const item: Omit<BrandOsInboxItem, 'sourcePath' | 'hash'> = {
      ...input, id, status: 'generated', promotionLinks: [], history: [{ status: 'generated', at: stamp, by: '用户', note: '内容进入 Brand Inbox。' }], createdAt: stamp, updatedAt: stamp
    }
    await this.writeWithHash(this.resolveInside(`06_BRAND_INBOX/items/${id}.md`), this.renderInbox(item))
    await this.refresh(); return this.inboxItem(id)
  }

  async saveInbox(input: SaveBrandOsInboxInput): Promise<BrandOsInboxItem> {
    const existing = await this.inboxItem(input.id)
    if (existing.status !== input.status) throw new Error('收件箱状态请使用明确的人工状态转换。')
    const item: Omit<BrandOsInboxItem, 'sourcePath' | 'hash'> = { ...existing, ...input, promotionLinks: existing.promotionLinks, history: existing.history, createdAt: existing.createdAt, updatedAt: now() }
    await this.writeWithHash(this.resolveInside(existing.sourcePath), this.renderInbox(item), input.expectedHash)
    await this.refresh(); return this.inboxItem(input.id)
  }

  async transitionInbox(input: { id: string; status: BrandOsInboxStatus; expectedHash: string; note: string; decidedBy: string }): Promise<BrandOsInboxItem> {
    const existing = await this.inboxItem(input.id)
    if (existing.hash !== input.expectedHash) throw new Error('收件箱文件已改变，请刷新后重试。')
    const stamp = now()
    const item: Omit<BrandOsInboxItem, 'sourcePath' | 'hash'> = {
      ...existing, status: input.status, updatedAt: stamp,
      history: [...existing.history, { status: input.status, at: stamp, by: input.decidedBy, note: input.note }]
    }
    await this.writeWithHash(this.resolveInside(existing.sourcePath), this.renderInbox(item), input.expectedHash)
    await this.refresh(); return this.inboxItem(input.id)
  }

  async promoteInbox(input: { id: string; target: BrandOsInboxPromotionTarget; title: string; coreSectionId?: string; expectedHash: string }): Promise<{ entityId: string; item: BrandOsInboxItem }> {
    const existing = await this.inboxItem(input.id)
    if (existing.hash !== input.expectedHash) throw new Error('收件箱文件已改变，请刷新后重试。')
    if (existing.status !== 'accepted') throw new Error('只有用户明确接受的 Inbox 内容才能提升为正式草稿或提案。')
    const content = existing.refinedContent.trim() || existing.rawContent
    let entityId: string
    if (input.target === 'campaign') {
      const created = await this.createCampaign({ title: input.title, parentId: '', status: 'candidate', summary: content, ...emptyCampaignFields() })
      entityId = created.id
    } else if (input.target === 'product') {
      const created = await this.createProduct({ name: input.title, series: '', generation: '', status: 'concept', reason: content, coreUser: '', coreScene: '', userProblem: '', primaryExperience: '', secondaryExperience: '', nonGoals: '', performanceTargets: '', framePlan: '', lensPlan: '', individualConfig: '', versions: '', price: '', cultureExpression: '', validation: emptyValidation(), contentTranslation: '', nextGeneration: '', links: emptyLinks() })
      entityId = created.id
    } else {
      if (!input.coreSectionId) throw new Error('提升为 Core 修改提案前必须明确选择 Core 分区。')
      const sections = await this.coreSections(); const section = sections.find((item) => item.id === input.coreSectionId)
      if (!section) throw new Error('找不到指定 Core 分区。')
      const proposal = await this.proposeCore({ sectionId: section.id, originalHash: section.hash, proposedContent: content, reason: `来自 Brand Inbox ${existing.id} 的用户确认提案：${input.title}` })
      entityId = proposal.id
    }
    const latest = await this.inboxItem(input.id)
    const stamp = now()
    const item: Omit<BrandOsInboxItem, 'sourcePath' | 'hash'> = {
      ...latest, updatedAt: stamp, promotionLinks: [...latest.promotionLinks, { target: input.target, entityId, at: stamp }]
    }
    await this.writeWithHash(this.resolveInside(latest.sourcePath), this.renderInbox(item), latest.hash)
    await this.refresh(); return { entityId, item: await this.inboxItem(input.id) }
  }

  async suggestInbox(id: string): Promise<BrandOsAiRun> {
    const item = await this.inboxItem(id)
    return this.runAi('idea', `Brand Inbox：${item.id}\n来源文件：${item.sourcePath}\nSHA-256：${item.hash}\n\n请对以下原始内容做分类、关键词提取、信息减法，并建议它应进入 campaign、product 或 core_proposal 中的哪一种。只给建议，不改变状态。\n\n${item.rawContent}`)
  }

  private briefFrom(path: string, content: string): BrandOsExternalBrief | undefined {
    const parsed = parseDocument(content)
    if (parsed.meta.entity_type !== 'external_brief' || typeof parsed.meta.data !== 'object' || !parsed.meta.data) return undefined
    const data = parsed.meta.data as Partial<BrandOsExternalBrief>
    return {
      id: String(parsed.meta.id), title: data.title ?? String(parsed.meta.title ?? ''), campaignId: data.campaignId ?? '', productSlotIds: data.productSlotIds ?? [],
      audienceType: data.audienceType ?? 'supplier', permissionLevel: 'level_1', informationBoundaryVersion: data.informationBoundaryVersion ?? 'legacy', version: data.version ?? 1, status: data.status ?? 'draft', briefSpecificNotes: data.briefSpecificNotes ?? '',
      sourceRefs: data.sourceRefs ?? [], missingFields: data.missingFields ?? [], content: data.content ?? parsed.body,
      reviewedAt: data.reviewedAt ?? '', reviewedBy: data.reviewedBy ?? '', approvedAt: data.approvedAt ?? '', approvedBy: data.approvedBy ?? '',
      sourcePath: path, hash: sha(content), createdAt: String(parsed.meta.created_at ?? ''), updatedAt: String(parsed.meta.updated_at ?? '')
    }
  }

  async briefs(campaignId?: string): Promise<BrandOsExternalBrief[]> {
    const result: BrandOsExternalBrief[] = []
    for (const absolute of await this.walk(this.resolveInside('07_EXTERNAL_BRIEFS'))) {
      const path = slash(relative(this.root, absolute)); const content = await readFile(absolute, 'utf8'); const item = this.briefFrom(path, content)
      if (item && (!campaignId || item.campaignId === campaignId)) result.push(item)
    }
    return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  async brief(id: string): Promise<BrandOsExternalBrief> {
    const item = (await this.briefs()).find((candidate) => candidate.id === id)
    if (!item) throw new Error('找不到该 External Brief。')
    return item
  }

  private renderBrief(brief: Omit<BrandOsExternalBrief, 'sourcePath' | 'hash'>): string {
    const data = { ...brief }
    return `${frontmatter({ schema_version: '1.0', entity_type: 'external_brief', id: brief.id, title: brief.title, status: brief.status, campaign_id: brief.campaignId, version: brief.version, created_at: brief.createdAt, updated_at: brief.updatedAt, data })}${brief.content}`
  }

  async generateBrief(input: { campaignId: string; productSlotIds: string[]; audienceType: BrandOsBriefAudience; title: string; briefSpecificNotes: string }): Promise<BrandOsExternalBrief> {
    const campaign = await this.campaign(input.campaignId)
    const selected = input.productSlotIds.length ? campaign.productSlots.filter((slot) => input.productSlotIds.includes(slot.id)) : campaign.productSlots.filter((slot) => slot.status !== 'cancelled')
    if (input.productSlotIds.some((id) => !campaign.productSlots.some((slot) => slot.id === id))) throw new Error('External Brief 包含不存在的 Product Slot。')
    const products = new Map((await this.products()).map((item) => [item.id, item]))
    const prior = (await this.briefs(campaign.id)).filter((item) => item.audienceType === input.audienceType)
    const version = Math.max(0, ...prior.map((item) => item.version)) + 1
    const missing: string[] = []
    const required = (label: string, value: string | string[]): string => {
      const filled = Array.isArray(value) ? value.length > 0 : value.trim().length > 0
      if (!filled) missing.push(label)
      return Array.isArray(value) ? value.join('、') || '待确认' : value || '待确认'
    }
    const keywords = required('产品关键词', campaign.selection.keywords)
    const materials = required('材料方向', campaign.selection.preferredMaterials)
    const colors = required('颜色方向', campaign.selection.preferredColors)
    const excluded = required('禁止方向', campaign.selection.excludedFeatures)
    const quantity = required('数量需求', campaign.selection.skuTarget || selected.map((slot) => slot.quantityTarget ?? '').filter(Boolean).join('、'))
    const timeline = required('时间节点', [campaign.execution.deadline, ...campaign.execution.milestones].filter(Boolean))
    if (!selected.length) missing.push('Product Slot')
    for (const slot of selected) if (!(slot.selectionRequirement ?? '').trim() && !slot.designDirection.trim()) missing.push(`Product Slot ${slot.name} 的选择/设计要求`)
    const audienceLabel: Record<BrandOsBriefAudience, string> = { supplier: '供应商', designer: '设计师', photographer: '摄影团队', partner: '合作伙伴' }
    const slotText = selected.map((slot) => {
      return `### ${slot.name}\n- 企划角色：${slot.role || '待确认'}\n- 产品关键词：${keywords}\n- 设计方向：${slot.designDirection || slot.selectionRequirement || '待确认'}\n- 必须特征：${(slot.requiredFeatures ?? []).join('、') || '待确认'}\n- 排除特征：${(slot.excludedFeatures ?? []).join('、') || campaign.selection.excludedFeatures.join('、') || '待确认'}\n- 数量目标：${slot.quantityTarget || '待确认'}\n`
    }).join('\n') || '暂无 Product Slot；不能作为完整产品需求外发。\n'
    const linkedProducts = selected.map((slot) => products.get(slot.linkedProductId)).filter((item): item is BrandOsProduct => Boolean(item))
    const manufacturing = linkedProducts.flatMap((product) => [product.framePlan, product.lensPlan, product.performanceTargets]).filter(Boolean).join('\n')
    const audienceDirection: Record<BrandOsBriefAudience, string[]> = {
      supplier: [
        `- 材料方向：${materials}`, `- 色彩方向：${colors}`, `- 形态语言：${campaign.visual.shapeLanguage || '待确认'}`,
        `- 制造要求：${manufacturing || '待确认'}`
      ],
      designer: [
        `- 色彩方向：${colors}`, `- 形态语言：${campaign.visual.shapeLanguage || '待确认'}`,
        `- 材料方向：${materials}`, `- 平面执行方向：${campaign.visual.graphicDirection || '待确认'}`
      ],
      photographer: [
        `- 色彩方向：${colors}`, `- 摄影执行方向：${campaign.visual.photographyDirection || '待确认'}`,
        `- 造型执行方向：${campaign.visual.stylingDirection || '待确认'}`
      ],
      partner: [
        `- 材料方向：${materials}`, `- 色彩方向：${colors}`, `- 形态语言：${campaign.visual.shapeLanguage || '待确认'}`
      ]
    }
    const content = `# ${input.title}\n\n> External Collaboration Brief · Level 1 Partner Execution Information\n> 面向：${audienceLabel[input.audienceType]} · 版本：V${version} · 状态：DRAFT / 未批准不可外发\n\n## Product Requirement\n${slotText}\n## Design & Manufacturing Direction\n${audienceDirection[input.audienceType].join('\n')}\n\n## Avoid Direction\n${excluded}\n\n## Quantity & Timeline\n- 数量目标：${quantity}\n- 时间节点：${timeline}\n\n## External Execution Notes\n${input.briefSpecificNotes || '—'}\n\n## 待确认缺口\n${[...new Set(missing)].map((item) => `- ${item}`).join('\n') || '- 无'}\n`
    const sourceRefs: BrandOsExternalBrief['sourceRefs'] = [
      { entityType: 'campaign', entityId: campaign.id, path: campaign.sourcePath, hash: campaign.hash },
      { entityType: 'visual', entityId: campaign.id, path: campaign.sourcePath, hash: campaign.hash },
      ...selected.map((slot) => ({ entityType: 'product_slot' as const, entityId: slot.id, path: campaign.sourcePath, hash: campaign.hash })),
      ...selected.map((slot) => products.get(slot.linkedProductId)).filter((item): item is BrandOsProduct => Boolean(item)).map((product) => ({ entityType: 'product' as const, entityId: product.id, path: product.sourcePath, hash: product.hash }))
    ]
    const stamp = now(); const id = `${safeId(input.title, `brief-${input.audienceType}`)}-v${String(version).padStart(3, '0')}`
    const brief: Omit<BrandOsExternalBrief, 'sourcePath' | 'hash'> = { id, title: input.title, campaignId: campaign.id, productSlotIds: selected.map((slot) => slot.id), audienceType: input.audienceType, permissionLevel: 'level_1', informationBoundaryVersion: '0.2.2', version, status: 'draft', briefSpecificNotes: input.briefSpecificNotes, sourceRefs, missingFields: [...new Set(missing)], content, reviewedAt: '', reviewedBy: '', approvedAt: '', approvedBy: '', createdAt: stamp, updatedAt: stamp }
    await this.writeWithHash(this.resolveInside(`07_EXTERNAL_BRIEFS/${campaign.id}/${id}.md`), this.renderBrief(brief))
    await this.refresh(); return this.brief(id)
  }

  async reviewBrief(input: { id: string; expectedHash: string; reviewedBy: string }): Promise<BrandOsExternalBrief> {
    const existing = await this.brief(input.id)
    if (existing.hash !== input.expectedHash) throw new Error('External Brief 已被外部修改，请刷新后重试。')
    if (existing.status !== 'draft') throw new Error('只有 Draft 简报可以提交 Review。')
    const stamp = now()
    const reviewed: Omit<BrandOsExternalBrief, 'sourcePath' | 'hash'> = {
      ...existing, status: 'review', reviewedAt: stamp, reviewedBy: input.reviewedBy, updatedAt: stamp,
      content: existing.content.replace('DRAFT / 未批准不可外发', `REVIEW / ${input.reviewedBy} / ${stamp.slice(0, 10)} / 尚不可外发`)
    }
    await this.writeWithHash(this.resolveInside(existing.sourcePath), this.renderBrief(reviewed), input.expectedHash)
    await this.refresh(); return this.brief(input.id)
  }

  async approveBrief(input: { id: string; expectedHash: string; approvedBy: string }): Promise<BrandOsExternalBrief> {
    const existing = await this.brief(input.id)
    if (existing.hash !== input.expectedHash) throw new Error('External Brief 已被外部修改，请刷新后重试。')
    if (existing.status !== 'review') throw new Error('只有 Review 简报可以批准。')
    for (const previous of (await this.briefs(existing.campaignId)).filter((item) => item.id !== existing.id && item.audienceType === existing.audienceType && item.status === 'approved')) {
      const superseded: Omit<BrandOsExternalBrief, 'sourcePath' | 'hash'> = { ...previous, status: 'superseded', updatedAt: now() }
      await this.writeWithHash(this.resolveInside(previous.sourcePath), this.renderBrief(superseded), previous.hash)
    }
    const stamp = now(); const approved: Omit<BrandOsExternalBrief, 'sourcePath' | 'hash'> = { ...existing, status: 'approved', approvedAt: stamp, approvedBy: input.approvedBy, updatedAt: stamp, content: existing.content.replace(/REVIEW \/ [^\n]+ \/ 尚不可外发/, `APPROVED / ${input.approvedBy} / ${stamp.slice(0, 10)}`) }
    await this.writeWithHash(this.resolveInside(existing.sourcePath), this.renderBrief(approved), input.expectedHash)
    await this.refresh(); return this.brief(input.id)
  }

  private assertBriefExportable(brief: BrandOsExternalBrief): void {
    if (brief.informationBoundaryVersion !== '0.2.2') throw new Error('历史模板未应用 V0.2.2 信息边界，已禁止再次导出；请基于当前 Campaign 重新生成 Brief。')
    if (brief.status !== 'approved') throw new Error('External Brief 必须经过 Review 与 Approved 后才能导出。')
  }

  async briefHtml(id: string): Promise<string> {
    const brief = await this.brief(id)
    this.assertBriefExportable(brief)
    const escape = (value: string): string => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char)
    return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${escape(brief.title)}</title><style>body{font-family:"Microsoft YaHei",sans-serif;max-width:900px;margin:40px auto;color:#222;line-height:1.7}pre{white-space:pre-wrap;font:inherit}header{border-bottom:1px solid #ccc;margin-bottom:24px}.draft{color:#a33}@media print{body{margin:16mm}}</style></head><body><header><strong>${escape(brief.status.toUpperCase())}</strong> · V${brief.version} · ${escape(brief.audienceType)}</header><pre>${escape(brief.content)}</pre></body></html>`
  }

  async briefDocx(id: string): Promise<Buffer> {
    const brief = await this.brief(id)
    this.assertBriefExportable(brief)
    return buildBrandOsDocx({ title: brief.title, content: brief.content, classification: `Level 1 · ${brief.audienceType} · Approved`, version: brief.version })
  }

  private internalReportFrom(path: string, content: string): BrandOsInternalCampaignReport | undefined {
    const parsed = parseDocument(content)
    if (parsed.meta.entity_type !== 'internal_campaign_report' || typeof parsed.meta.data !== 'object' || !parsed.meta.data) return undefined
    const data = parsed.meta.data as Partial<BrandOsInternalCampaignReport>
    return {
      id: String(parsed.meta.id), title: data.title ?? String(parsed.meta.title ?? ''), campaignId: data.campaignId ?? '',
      permissionLevel: 'level_2', version: data.version ?? 1, status: 'snapshot', sourceRefs: data.sourceRefs ?? [],
      content: data.content ?? parsed.body, sourcePath: path, hash: sha(content),
      createdAt: String(parsed.meta.created_at ?? ''), updatedAt: String(parsed.meta.updated_at ?? '')
    }
  }

  async internalReports(campaignId?: string): Promise<BrandOsInternalCampaignReport[]> {
    const result: BrandOsInternalCampaignReport[] = []
    for (const absolute of await this.walk(this.resolveInside('08_INTERNAL_REPORTS'))) {
      const path = slash(relative(this.root, absolute)); const content = await readFile(absolute, 'utf8'); const item = this.internalReportFrom(path, content)
      if (item && (!campaignId || item.campaignId === campaignId)) result.push(item)
    }
    return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  async internalReport(id: string): Promise<BrandOsInternalCampaignReport> {
    const item = (await this.internalReports()).find((candidate) => candidate.id === id)
    if (!item) throw new Error('找不到该 Internal Campaign Report。')
    return item
  }

  private renderInternalReport(report: Omit<BrandOsInternalCampaignReport, 'sourcePath' | 'hash'>): string {
    return `${frontmatter({ schema_version: '1.0', entity_type: 'internal_campaign_report', id: report.id, title: report.title, status: report.status, campaign_id: report.campaignId, version: report.version, created_at: report.createdAt, updated_at: report.updatedAt, data: report })}${report.content}`
  }

  async generateInternalReport(input: { campaignId: string; title: string }): Promise<BrandOsInternalCampaignReport> {
    const campaign = await this.campaign(input.campaignId)
    const products = new Map((await this.products()).map((item) => [item.id, item]))
    const relatedIds = new Set([campaign.id, ...campaign.productSlots.map((slot) => slot.id), ...campaign.relationships.productIds])
    const decisions = (await this.decisions()).filter((decision) => decision.relatedEntities.some((id) => relatedIds.has(id)))
    const prior = await this.internalReports(campaign.id)
    const version = Math.max(0, ...prior.map((item) => item.version)) + 1
    const show = (value: string): string => value.trim() || '待确认'
    const list = (values: string[]): string => values.join('、') || '待确认'
    const slots = campaign.productSlots.map((slot) => `### ${slot.name}\n- Product Slot ID：${slot.id}\n- 企划角色：${show(slot.role)}\n- 产品问题 / 选择要求：${show(slot.selectionRequirement ?? '')}\n- 设计方向：${show(slot.designDirection)}\n- 验证目标：${show(campaign.selection.goal)}\n- 必须特征：${list(slot.requiredFeatures ?? [])}\n- 排除特征：${list(slot.excludedFeatures ?? [])}\n- 目标用户：${show(slot.targetUser)}\n- 目标场景：${show(slot.targetScene)}\n- 关系 Product ID：${slot.linkedProductId || '未关联'}\n`).join('\n') || '暂无 Product Slot。\n'
    const relationships = [
      ['Product ID', campaign.relationships.productIds], ['Character ID', campaign.relationships.characterIds],
      ['Visual Asset ID', campaign.relationships.visualAssetIds], ['Content Asset ID', campaign.relationships.contentAssetIds],
      ['Reference ID', campaign.relationships.referenceIds]
    ].map(([label, values]) => `- ${label}：${list(values as string[])}`).join('\n')
    const history = decisions.map((decision) => `### ${decision.decidedAt} · ${decision.title}\n- 决定：${decision.decision}\n- 原因：${decision.reason}\n- 决定人：${decision.decidedBy}\n- 状态：${decision.implementationStatus}\n`).join('\n') || '暂无与本企划实体 ID 关联的决策记录。\n'
    const content = `# ${input.title}\n\n> Internal Campaign Report · Level 2 Internal Operation Information · V${version}\n> 这是来源快照，不是新的品牌事实源。\n\n## 1. Campaign Overview\n- 企划名称：${campaign.title}\n- 企划定位：${show(campaign.positioning)}\n- 发起原因：${show(campaign.reason)}\n- 核心摘要：${show(campaign.summary)}\n- 目标用户：${show(campaign.targetAudience)}\n- 目标场景：${show(campaign.targetScenario)}\n- 商业目标：${show(campaign.commercialGoal)}\n- 边界：${show(campaign.boundary)}\n\n## 2. Product Direction\n- 产品目标：${show(campaign.objective)}\n- 产品问题：${show(campaign.selection.usageDirection)}\n- 选择逻辑 / 验证目标：${show(campaign.selection.goal)}\n- 产品关键词：${list(campaign.selection.keywords)}\n- 必须方向：${list([...campaign.selection.preferredShapes, ...campaign.selection.preferredMaterials])}\n- 排除特征：${list(campaign.selection.excludedFeatures)}\n\n${slots}\n## 3. Visual Direction\n- 视觉母题：${list(campaign.visual.motifs)}\n- 视觉关键词：${list(campaign.visual.keywords)}\n- 色彩方向：${list(campaign.visual.colorDirection)}\n- 形态语言：${show(campaign.visual.shapeLanguage)}\n- 材料语言：${show(campaign.visual.materialLanguage)}\n- 摄影方向：${show(campaign.visual.photographyDirection)}\n- 平面方向：${show(campaign.visual.graphicDirection)}\n\n## 4. Content Direction\n- 核心表达：${show(campaign.content.coreMessage)}\n- 文案方向：${show(campaign.content.copyDirection)}\n- 语气：${show(campaign.content.tone)}\n- 内容主题：${list(campaign.content.topics)}\n- 内容场景：${list(campaign.content.scenes)}\n- 内容形式：${list(campaign.content.formats)}\n- 平台方向：${show(campaign.content.platformDirection)}\n- 避免表达：${show(campaign.content.avoidExpression)}\n\n## 5. Asset Relationship\n${relationships}\n\n> 只展示关系 ID，不复制资产内容。\n\n## 6. Decision History\n${history}`
    const linkedProducts = campaign.productSlots.map((slot) => products.get(slot.linkedProductId)).filter((item): item is BrandOsProduct => Boolean(item))
    const sourceRefs: BrandOsInternalCampaignReport['sourceRefs'] = [
      { entityType: 'campaign', entityId: campaign.id, path: campaign.sourcePath, hash: campaign.hash },
      ...campaign.productSlots.map((slot) => ({ entityType: 'product_slot' as const, entityId: slot.id, path: campaign.sourcePath, hash: campaign.hash })),
      { entityType: 'visual', entityId: campaign.id, path: campaign.sourcePath, hash: campaign.hash },
      { entityType: 'content', entityId: campaign.id, path: campaign.sourcePath, hash: campaign.hash },
      { entityType: 'asset_relationship', entityId: campaign.id, path: campaign.sourcePath, hash: campaign.hash },
      ...linkedProducts.map((product) => ({ entityType: 'product' as const, entityId: product.id, path: product.sourcePath, hash: product.hash })),
      ...decisions.map((decision) => ({ entityType: 'decision' as const, entityId: decision.id, path: decision.sourcePath, hash: decision.hash }))
    ]
    const stamp = now(); const id = `${safeId(input.title, 'report-internal')}-v${String(version).padStart(3, '0')}`
    const report: Omit<BrandOsInternalCampaignReport, 'sourcePath' | 'hash'> = { id, title: input.title, campaignId: campaign.id, permissionLevel: 'level_2', version, status: 'snapshot', sourceRefs, content, createdAt: stamp, updatedAt: stamp }
    await this.writeWithHash(this.resolveInside(`08_INTERNAL_REPORTS/${campaign.id}/${id}.md`), this.renderInternalReport(report))
    await this.refresh(); return this.internalReport(id)
  }

  async internalReportHtml(id: string): Promise<string> {
    const report = await this.internalReport(id)
    const escape = (value: string): string => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char)
    return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${escape(report.title)}</title><style>body{font-family:"Microsoft YaHei",sans-serif;max-width:960px;margin:40px auto;color:#222;line-height:1.7}pre{white-space:pre-wrap;font:inherit}header{border-bottom:1px solid #ccc;margin-bottom:24px}@media print{body{margin:16mm}}</style></head><body><header><strong>LEVEL 2 · INTERNAL</strong> · V${report.version}</header><pre>${escape(report.content)}</pre></body></html>`
  }

  async internalReportDocx(id: string): Promise<Buffer> {
    const report = await this.internalReport(id)
    return buildBrandOsDocx({ title: report.title, content: report.content, classification: 'Level 2 · Internal Campaign Report', version: report.version, sourceLabel: report.sourcePath })
  }

  private decisionFrom(path: string, content: string): BrandOsDecision | undefined {
    const parsed = parseDocument(content); if (parsed.meta.entity_type !== 'decision' || typeof parsed.meta.data !== 'object' || !parsed.meta.data) return undefined
    const data = parsed.meta.data as Partial<BrandOsDecision>
    return { id: String(parsed.meta.id), title: data.title ?? String(parsed.meta.title ?? ''), decision: data.decision ?? '', reason: data.reason ?? '', rejected: data.rejected ?? '', relatedEntities: data.relatedEntities ?? [], decidedBy: data.decidedBy ?? '', decidedAt: data.decidedAt ?? String(parsed.meta.decided_at ?? ''), reviewAt: data.reviewAt ?? '', type: data.type ?? 'brand_decision', implementationStatus: data.implementationStatus ?? 'implemented', evidenceRefs: data.evidenceRefs ?? [], sourcePath: path, hash: sha(content) }
  }
  async decisions(): Promise<BrandOsDecision[]> {
    const result: BrandOsDecision[] = []
    for (const absolute of await this.walk(this.resolveInside('05_DECISIONS_AND_HISTORY'))) {
      const path = slash(relative(this.root, absolute)); const content = await readFile(absolute, 'utf8'); const decision = this.decisionFrom(path, content); if (decision) result.push(decision)
    }
    return result.sort((a, b) => b.decidedAt.localeCompare(a.decidedAt) || b.id.localeCompare(a.id))
  }
  async createDecision(input: CreateBrandOsDecisionInput): Promise<BrandOsDecision> {
    const id = input.id || safeId(`${input.decidedAt}-${input.title}`, 'decision'); const path = this.resolveInside(`05_DECISIONS_AND_HISTORY/decisions/${id}.md`)
    if ((await this.decisions()).some((item) => item.id === id)) throw new Error('决策 ID 已存在，已阻止覆盖。')
    const data = { title: input.title, decision: input.decision, reason: input.reason, rejected: input.rejected, relatedEntities: input.relatedEntities, decidedBy: input.decidedBy, decidedAt: input.decidedAt, reviewAt: input.reviewAt, type: input.type ?? 'brand_decision', implementationStatus: input.implementationStatus ?? 'implemented', evidenceRefs: input.evidenceRefs ?? [] }
    const content = `${frontmatter({ schema_version: '2.0', entity_type: 'decision', id, title: input.title, decided_at: input.decidedAt, data })}# ${input.title}\n\n## 决定\n${input.decision}\n\n## 原因\n${input.reason}\n\n## 拒绝方案\n${input.rejected || '—'}\n\n## 实施状态\n${data.implementationStatus}\n\n## 证据\n${data.evidenceRefs.map((item) => `- ${item}`).join('\n') || '—'}\n\n## 可重审日期\n${input.reviewAt || '未设定'}\n`
    await this.writeWithHash(path, content); await this.refresh(); const result = (await this.decisions()).find((item) => item.id === id); if (!result) throw new Error('决策写入后无法读取。'); return result
  }

  async dashboard(): Promise<BrandOsDashboard> {
    const stage = await readFile(this.resolveInside('01_CURRENT_STATE/current_stage.md'), 'utf8')
    const next = await readFile(this.resolveInside('01_CURRENT_STATE/next_actions.md'), 'utf8')
    const status = await this.status(); const campaigns = await this.campaigns(); const decisions = await this.decisions(); const runs = this.database.aiRuns(1)
    return { currentStage: headingSection(stage, '阶段') || '未设置', topPriority: headingSection(stage, '当前最高目标') || '未设置', activeCampaigns: campaigns.filter((item) => item.status === 'active').map(({ id, title, objective }) => ({ id, title, objective })), nextActions: numberedItems(next), recentDecisions: decisions.slice(0, 5), ideaCount: campaigns.filter((item) => item.status === 'idea').length, knowledge: { totalFiles: status.totalFiles, missingFiles: status.missingFiles, invalidFiles: status.invalidFiles, conflicts: status.conflicts, lastIndexedAt: status.lastIndexedAt }, lastAiRun: runs[0] ? { id: runs[0].id, taskType: runs[0].taskType, providerName: runs[0].providerName, model: runs[0].model, createdAt: runs[0].createdAt, success: runs[0].success } : undefined }
  }

  async contextPreview(taskType: BrandOsTaskType): Promise<BrandOsContextPreview> {
    const manifest = await this.manifest()
    const dynamicRoute = (taskType === 'campaign' || taskType === 'visual') ? manifest.dynamic_routes?.[taskType] : undefined
    const activeCampaigns = dynamicRoute
      ? (await this.campaigns()).filter((item) => dynamicRoute.statuses.includes(item.status))
      : []
    const dynamicCampaigns = activeCampaigns.map((item) => item.sourcePath)
    const dynamicProfiles = activeCampaigns.map((item) => `03_CAMPAIGNS/active/profiles/${item.id}-campaign-visual-profile-v1.md`)
      .filter((path) => (this.lastStatus?.files ?? []).some((file) => file.path === path))
    const paths = [...new Set([...manifest.always_load, ...(manifest.routes[taskType] ?? []), ...dynamicCampaigns, ...dynamicProfiles])]
    const indexed = new Map((await this.status()).files.map((file) => [file.path, file]))
    const loaded = await Promise.all(paths.map(async (path, index) => {
      const file = indexed.get(path); const missing = !file; const characters = file ? (await readFile(this.resolveInside(path), 'utf8')).length : 0
      return { file: { path, title: file?.title ?? basename(path), priority: file?.priority ?? '—', hash: file?.hash ?? '', byteSize: file?.byteSize ?? 0, required: index < manifest.always_load.length, missing }, characters }
    }))
    const files = loaded.map((item) => item.file)
    const totalCharacters = loaded.reduce((sum, item) => sum + item.characters, 0)
    return { taskType, files, missingFiles: files.filter((file) => file.missing).map((file) => file.path), totalCharacters, generatedAt: now() }
  }

  private async contextText(preview: BrandOsContextPreview): Promise<string> {
    const chunks: string[] = []
    for (const file of preview.files.filter((item) => !item.missing)) chunks.push(`\n===== ${file.path} | ${file.priority} | sha256:${file.hash} =====\n${await readFile(this.resolveInside(file.path), 'utf8')}`)
    return chunks.join('\n').slice(0, 120000)
  }
  async runAi(taskType: BrandOsTaskType, prompt: string): Promise<BrandOsAiRun> {
    const preview = await this.contextPreview(taskType); const profile = this.appDatabase.getDefaultApiProfile()
    if (preview.missingFiles.length) return this.database.saveAiRun({ taskType, prompt, providerName: '未调用', model: '', contextFiles: preview.files, rawOutput: '', success: false, errorMessage: `必需上下文缺失：${preview.missingFiles.join('、')}` })
    if (!profile || !profile.enabled) return this.database.saveAiRun({ taskType, prompt, providerName: '未配置', model: '', contextFiles: preview.files, rawOutput: '', success: false, errorMessage: '没有启用可用的模型配置；Brand OS 的非 AI 功能仍可使用。' })
    try {
      const raw = await this.adapter.completeWithRaw({ profile, apiKey: decryptApiKey(profile), system: this.aiSystem(taskType), user: JSON.stringify({ task: prompt, context: await this.contextText(preview) }) })
      const parsed = aiResultSchema.parse(raw.value)
      return this.database.saveAiRun({ taskType, prompt, providerName: profile.provider_name, model: profile.model, contextFiles: preview.files, result: parsed, rawOutput: raw.rawContent, success: true, errorMessage: '' })
    } catch (error) {
      return this.database.saveAiRun({ taskType, prompt, providerName: profile.provider_name, model: profile.model, contextFiles: preview.files, rawOutput: '', success: false, errorMessage: publicError(error) })
    }
  }
  private aiSystem(taskType: BrandOsTaskType): string {
    return `你是余光里 Brand OS 的受限智能支持层，当前任务类型为 ${taskType}。品牌文件按 P0-P6 优先级处理；冲突时指出冲突，不悄悄融合。不得把建议描述为事实，不得把 Idea 自动升级为执行项目，不得声称已修改任何文件。只返回 JSON：{"title":"标题","summary":"结论","suggestions":["建议"],"warnings":["风险或待验证项"],"nextActions":["下一步"]}。`
  }
  aiHistory(): BrandOsAiRun[] { return this.database.aiRuns() }
  async saveAiResult(input: { runId: string; target: 'inbox' | 'idea' | 'product' | 'campaign' | 'core_proposal'; title: string; content: string }): Promise<{ id: string; message: string }> {
    const run = this.database.aiRun(input.runId); if (!run.success) throw new Error('失败的 AI 运行不能写入品牌知识。')
    if (input.target === 'inbox') { const item = await this.createInbox({ title: input.title, sourceType: 'ai', sourceRef: run.id, rawContent: input.content, refinedContent: '', status: 'generated', suggestedCategories: [], suggestedKeywords: [], suggestedTargets: [] }); return { id: item.id, message: '已保存到 Brand Inbox，仍是未经确认的原始内容。' } }
    if (input.target === 'idea') { const item = await this.createCampaign({ title: input.title, parentId: '', status: 'idea', summary: input.content, ...emptyCampaignFields() }); return { id: item.id, message: '已保存到 Idea Bank，未进入执行。' } }
    if (input.target === 'campaign') { const item = await this.createCampaign({ title: input.title, parentId: '', status: 'candidate', summary: input.content, ...emptyCampaignFields() }); return { id: item.id, message: '已保存为 Candidate 企划草稿。' } }
    if (input.target === 'product') { const item = await this.createProduct({ name: input.title, series: '', generation: '', status: 'concept', reason: input.content, coreUser: '', coreScene: '', userProblem: '', primaryExperience: '', secondaryExperience: '', nonGoals: '', performanceTargets: '', framePlan: '', lensPlan: '', individualConfig: '', versions: '', price: '', cultureExpression: '', validation: emptyValidation(), contentTranslation: '', nextGeneration: '', links: emptyLinks() }); return { id: item.id, message: '已保存为 Concept 产品草稿。' } }
    const section = (await this.coreSections())[0]; const proposal = await this.proposeCore({ sectionId: section.id, originalHash: section.hash, proposedContent: input.content, reason: `来自 AI 运行 ${run.id} 的用户选定结果：${input.title}` }); return { id: proposal.id, message: '已保存为 Brand Core 修改提案，尚未生效。' }
  }
}

export type BrandOsProfile = StoredApiProfile
