import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  shell: { openPath: vi.fn(async () => '') },
  safeStorage: { isEncryptionAvailable: () => false, decryptString: vi.fn(), encryptString: vi.fn() },
  net: { fetch: vi.fn() }
}))

import { AppDatabase } from './database'
import { BrandOsDatabase } from './brand-os-database'
import { BrandOsService } from './brand-os-service'
import { OpenAiCompatibleAdapter } from './ai'
import { HubDatabase } from './hub-database'
import { HubService } from './hub-service'
import { buildCompassDomains } from '../renderer/src/components/brand-compass-navigation'

const roots: string[] = []
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }) })

async function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'ygl-brand-os-')); roots.push(root)
  const dbPath = join(root, 'app.sqlite'); const knowledgeRoot = join(root, '知识 目录')
  const app = new AppDatabase(dbPath); const database = new BrandOsDatabase(dbPath)
  const service = new BrandOsService(database, knowledgeRoot, app, new OpenAiCompatibleAdapter())
  await service.initialize()
  return { root, dbPath, knowledgeRoot, app, database, service }
}

function productInput() {
  return { name: '测试完整眼镜', series: '校园', generation: '01', status: 'concept' as const, reason: '验证产品定义流程', coreUser: '长期佩镜学生', coreScene: '日常校园', userProblem: '选择复杂', primaryExperience: '轻松稳定', secondaryExperience: '容易搭配', nonGoals: '不堆参数', performanceTargets: '整镜重量待验证', framePlan: '候选框 A', lensPlan: '标准镜片', individualConfig: '度数、散光、瞳距、瞳高', versions: 'Standard', price: '', cultureExpression: '克制的特殊', validation: { sample: '', wearTest: '', optical: '', userFeedback: '' }, contentTranslation: '', nextGeneration: '', links: { campaignIds: [], characterIds: [], assetIds: [], skuRefs: [] } }
}

function campaignInput() {
  return {
    title: '测试灵感', alias: '', parentId: '', status: 'idea' as const, type: 'unclassified' as const,
    positioning: '', summary: '仅记录', reason: '', objective: '', commercialGoal: '', targetAudience: '', targetScenario: '', boundary: '',
    selection: { goal: '', keywords: [], preferredShapes: [], preferredMaterials: [], preferredColors: [], preferredWeight: '', preferredDimensions: '', excludedFeatures: [], priceDirection: '', skuTarget: '', genderDirection: '', faceFitDirection: '', usageDirection: '' },
    productSlots: [],
    visual: { motifs: [], keywords: [], colorDirection: [], shapeLanguage: '', materialLanguage: '', stylingDirection: '', photographyDirection: '', graphicDirection: '' },
    content: { coreMessage: '', copyDirection: '', tone: '', topics: [], scenes: [], formats: [], platformDirection: '', avoidExpression: '' },
    relationships: { productIds: [], characterIds: [], visualAssetIds: [], contentAssetIds: [], referenceIds: [] },
    execution: { owner: '', nextAction: '', blockers: '', deadline: '', milestones: [] }
  }
}

describe('BrandOsService knowledge and workflows', () => {
  it('initializes a portable knowledge directory and rebuilds a valid manifest index', async () => {
    const { app, database, service, knowledgeRoot } = await fixture()
    const status = await service.status()
    expect(status.systemVersion).toBe('0.3.0')
    expect(status.totalFiles).toBeGreaterThan(20)
    expect(status.missingFiles).toEqual([])
    expect(status.invalidFiles).toEqual([])
    expect(existsSync(join(knowledgeRoot, '00_BRAND_CORE', 'brand_identity.md'))).toBe(true)
    expect(existsSync(join(knowledgeRoot, '00_BRAND_CORE', 'brand_system_principles.md'))).toBe(true)
    expect(existsSync(join(knowledgeRoot, '00_BRAND_CORE', 'visual_expression', '01_brand_core', 'brand_language_system_v1.md'))).toBe(true)
    expect(existsSync(join(knowledgeRoot, '03_Brand_Language', 'Brand Language V0.3.md'))).toBe(true)
    expect(existsSync(join(knowledgeRoot, '04_Product_System', 'Product Language V0.3.md'))).toBe(true)
    expect(existsSync(join(knowledgeRoot, '07_Ecommerce_System', 'Product Page Architecture V1.0.md'))).toBe(true)
    expect(JSON.parse(readFileSync(join(knowledgeRoot, 'AI', 'architecture_contract.json'), 'utf8')).architecture_version).toBe('1.0.0')
    expect(existsSync(join(knowledgeRoot, '03_CAMPAIGNS', 'active', 'profiles', 'idea-余光里-课间-企划-campaign-visual-profile-v1.md'))).toBe(true)
    expect((await service.coreSections()).some((section) => section.id === 'brand_system_principles' && section.content.includes('Brand Facts Must Be Visible'))).toBe(true)
    expect((await service.coreSections()).some((section) => section.id === 'information_boundary_principles' && section.content.includes('Classification is not Authorization'))).toBe(true)
    expect((await service.coreSections()).some((section) => section.breadcrumb.join('/') === 'Visual & Expression Layer/02 Brand Identity' && section.content.includes('#F5F1E8'))).toBe(true)
    const coreSections = await service.coreSections()
    const compassDomains = buildCompassDomains(coreSections)
    const classifiedIds = compassDomains.flatMap((domain) => domain.items.map((item) => item.section.id))
    expect(compassDomains.map((domain) => domain.id)).toEqual(['principle', 'identity', 'visual', 'language', 'product', 'world', 'campaign', 'ecommerce', 'governance'])
    expect(new Set(classifiedIds).size).toBe(coreSections.length)
    expect(new Set(classifiedIds)).toEqual(new Set(coreSections.map((section) => section.id)))
    expect(compassDomains.flatMap((domain) => domain.items).find((item) => item.section.path === '00_BRAND_CORE/brand_philosophy.md')?.role).toBe('supplement')
    expect(compassDomains.flatMap((domain) => domain.items).find((item) => item.section.path.endsWith('brand_language_system_v1.md'))?.role).toBe('supplement')
    expect(compassDomains.flatMap((domain) => domain.items).find((item) => item.section.path === '03_Brand_Language/Brand Language V0.3.md')?.role).toBe('standard')
    const roleOrder = { entry: 0, standard: 1, supplement: 2, projection: 3 }
    for (const domain of compassDomains) {
      const order = domain.items.map((item) => roleOrder[item.role])
      expect(order).toEqual([...order].sort((left, right) => left - right))
    }
    const campaignProfile = (await service.coreSections()).find((section) => section.priority === 'P3')
    expect(campaignProfile?.breadcrumb.join('/')).toBe('Visual & Expression Layer/03 Campaign System/Campaign Profiles')
    expect(campaignProfile?.proposalAllowed).toBe(false)
    await expect(service.proposeCore({ sectionId: campaignProfile!.id, originalHash: campaignProfile!.hash, proposedContent: campaignProfile!.content, reason: '不应允许' })).rejects.toThrow('P3 Campaign Profile')
    await service.createCampaign({ ...campaignInput(), id: 'idea-余光里-课间-企划', title: '课间', status: 'active' })
    const preview = await service.contextPreview('campaign')
    expect(preview.files.some((file) => file.path === 'README.md')).toBe(true)
    expect(preview.files.some((file) => file.path.includes('campaign-youth-special'))).toBe(true)
    expect(preview.files.some((file) => file.path.endsWith('idea-余光里-课间-企划-campaign-visual-profile-v1.md'))).toBe(true)
    const visualPreview = await service.contextPreview('visual')
    expect(visualPreview.files.some((file) => file.path.endsWith('typography_system_v1.md'))).toBe(true)
    expect(visualPreview.files.some((file) => file.path.endsWith('idea-余光里-课间-企划-campaign-visual-profile-v1.md'))).toBe(true)
    const ecommercePreview = await service.contextPreview('ecommerce')
    expect(ecommercePreview.files.some((file) => file.path.endsWith('Brand Language V0.3.md'))).toBe(true)
    expect(ecommercePreview.files.some((file) => file.path.endsWith('Product Language V0.3.md'))).toBe(true)
    expect(ecommercePreview.files.some((file) => file.path.endsWith('Evidence Layer V1.0.md'))).toBe(true)
    expect(preview.missingFiles).toEqual([])
    expect(preview.totalCharacters).toBeGreaterThan(1000)
    database.close(); app.close()
  })

  it('loads only relative visual brand assets for Brand Compass previews', async () => {
    const { app, database, service, knowledgeRoot } = await fixture()
    const assetDir = join(knowledgeRoot, '04_BRAND_ASSETS', 'visual', 'brand_identity')
    mkdirSync(assetDir, { recursive: true })
    writeFileSync(join(assetDir, 'official.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
    writeFileSync(join(knowledgeRoot, 'private.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
    const currentPath = '00_BRAND_CORE/visual_expression/02_brand_identity/logo_system_v1.md'
    await expect(service.coreAssetDataUrl(currentPath, '../../../04_BRAND_ASSETS/visual/brand_identity/official.png')).resolves.toBe('data:image/png;base64,iVBORw==')
    await expect(service.coreAssetDataUrl(currentPath, '../../../private.png')).rejects.toThrow('Visual Brand Assets')
    await expect(service.coreAssetDataUrl(currentPath, 'https://example.com/logo.png')).rejects.toThrow('相对图片')
    database.close(); app.close()
  })

  it('blocks incomplete approval and external overwrite while preserving Markdown as source', async () => {
    const { app, database, service, knowledgeRoot } = await fixture()
    await expect(service.createProduct({ ...productInput(), status: 'approved' })).rejects.toThrow('四项验证证据')
    const created = await service.createProduct(productInput())
    const path = join(knowledgeRoot, ...created.sourcePath.split('/'))
    writeFileSync(path, `${readFileSync(path, 'utf8')}\n外部编辑`, 'utf8')
    await expect(service.saveProduct({ ...productInput(), id: created.id, expectedHash: created.hash })).rejects.toThrow('外部修改')
    expect(readFileSync(path, 'utf8')).toContain('外部编辑')
    database.close(); app.close()
  })

  it('keeps ideas non-active until an explicit transition and records the decision', async () => {
    const { app, database, service } = await fixture()
    const idea = await service.createCampaign(campaignInput())
    expect((await service.dashboard()).activeCampaigns.some((item) => item.id === idea.id)).toBe(false)
    const active = await service.transitionCampaign({ id: idea.id, status: 'active', expectedHash: idea.hash })
    expect(active.status).toBe('active')
    expect((await service.decisions()).some((item) => item.relatedEntities.includes(idea.id))).toBe(true)
    database.close(); app.close()
  })

  it('requires human approval for Core changes and writes a Decision Log entry', async () => {
    const { app, database, service } = await fixture()
    const core = (await service.coreSections())[0]
    const proposal = await service.proposeCore({ sectionId: core.id, originalHash: core.hash, proposedContent: `${core.content}\n\n## 测试补充\n仅用于测试。`, reason: '验证审批链路' })
    expect((await service.coreSections())[0].content).not.toContain('测试补充')
    await service.decideCore({ id: proposal.id, approve: true, decidedBy: '测试用户' })
    expect((await service.coreSections())[0].content).toContain('测试补充')
    expect((await service.decisions()).some((item) => item.title.includes('批准 Core 修改'))).toBe(true)
    database.close(); app.close()
  })

  it('fails safely without an API profile and creates a combined SQLite and knowledge backup', async () => {
    const { root, dbPath, knowledgeRoot, app, database, service } = await fixture()
    const run = await service.runAi('brand_strategy', '检查当前方向')
    expect(run.success).toBe(false)
    expect(run.errorMessage).toContain('没有启用')
    const hubDatabase = new HubDatabase(dbPath); const hub = new HubService(hubDatabase, join(root, 'storage'), knowledgeRoot)
    await hub.initialize(); const backup = await hub.createBackup()
    expect(backup.integrity).toBe('ok')
    expect(backup.knowledgeFiles).toBeGreaterThan(20)
    expect(existsSync(backup.knowledgePath!)).toBe(true)
    const identityPath = join(knowledgeRoot, '00_BRAND_CORE', 'brand_identity.md')
    const original = readFileSync(identityPath, 'utf8')
    writeFileSync(identityPath, '临时破坏内容', 'utf8')
    await hub.restoreKnowledge(backup)
    expect(readFileSync(identityPath, 'utf8')).toBe(original)
    hubDatabase.close(); database.close(); app.close()
  })

  it('migrates a V0.1 manifest and campaign lazily without losing legacy content', async () => {
    const root = mkdtempSync(join(tmpdir(), 'ygl-brand-os-v01-')); roots.push(root)
    const dbPath = join(root, 'app.sqlite'); const knowledgeRoot = join(root, '知识目录')
    mkdirSync(join(knowledgeRoot, 'AI'), { recursive: true })
    mkdirSync(join(knowledgeRoot, '03_CAMPAIGNS', 'active'), { recursive: true })
    writeFileSync(join(knowledgeRoot, 'AI', 'context_manifest.json'), JSON.stringify({
      brand: '余光里', system_version: '0.1', always_load: ['README.md'], routes: { brand_strategy: [], product: [], campaign: [], idea: [], character: [], visual: [] }, priority_order: ['P0_USER', 'P1_BRAND_CORE']
    }, null, 2), 'utf8')
    writeFileSync(join(knowledgeRoot, '03_CAMPAIGNS', 'active', 'legacy.md'), `---\nschema_version: "1.0"\nentity_type: "campaign"\nid: "legacy-campaign"\ntitle: "旧企划"\nstatus: "active"\ncreated_at: "2026-08-08"\nupdated_at: "2026-08-08"\ndata: {"title":"旧企划","parentId":"","status":"active","summary":"旧内容保留","objective":"旧目标","boundary":"旧边界","productIds":[],"characterIds":[],"assetIds":[]}\n---\n# 旧企划\n`, 'utf8')
    const app = new AppDatabase(dbPath); const database = new BrandOsDatabase(dbPath); const service = new BrandOsService(database, knowledgeRoot, app, new OpenAiCompatibleAdapter())
    await service.initialize()
    expect((await service.status()).systemVersion).toBe('0.3.0')
    const legacy = await service.campaign('legacy-campaign')
    expect(legacy.summary).toBe('旧内容保留')
    expect(legacy.productSlots).toEqual([])
    const saved = await service.saveCampaign({ ...legacy, expectedHash: legacy.hash })
    expect(readFileSync(join(knowledgeRoot, ...saved.sourcePath.split('/')), 'utf8')).toContain('schema_version: "2.0"')
    expect((await service.decisions()).some((item) => item.id === 'decision-20260809-brand-os-v02-approved')).toBe(true)
    expect((await service.decisions()).some((item) => item.id === 'decision-20260810-brand-os-v021-refinement')).toBe(true)
    expect((await service.decisions()).some((item) => item.id === 'decision-20260810-brand-os-v022-information-boundary')).toBe(true)
    expect((await service.decisions()).some((item) => item.id === 'decision-20260810-classification-is-not-authorization')).toBe(true)
    database.close(); app.close()
  })

  it('migrates a V0.2.1 manifest to V0.3.0 without rewriting an existing Campaign', async () => {
    const root = mkdtempSync(join(tmpdir(), 'ygl-brand-os-v02-')); roots.push(root)
    const dbPath = join(root, 'app.sqlite'); const knowledgeRoot = join(root, '知识目录')
    mkdirSync(join(knowledgeRoot, 'AI'), { recursive: true })
    mkdirSync(join(knowledgeRoot, '03_CAMPAIGNS', 'active'), { recursive: true })
    mkdirSync(join(knowledgeRoot, '07_EXTERNAL_BRIEFS', 'course'), { recursive: true })
    writeFileSync(join(knowledgeRoot, 'AI', 'context_manifest.json'), JSON.stringify({
      brand: '余光里', system_version: '0.2.1', always_load: ['README.md'], routes: { brand_strategy: ['00_BRAND_CORE/brand_system_principles.md'], product: [], campaign: [], idea: [], character: [], visual: [] }, dynamic_routes: { campaign: { entity_kind: 'campaign', statuses: ['active'], selection: 'explicit_or_active' } }, priority_order: ['P0_USER', 'P1_BRAND_CORE']
    }, null, 2), 'utf8')
    const campaignPath = join(knowledgeRoot, '03_CAMPAIGNS', 'active', 'course.md')
    const campaignContent = `---\nschema_version: "2.0"\nentity_type: "campaign"\nid: "course"\ntitle: "课间"\nstatus: "active"\ncreated_at: "2026-08-09"\nupdated_at: "2026-08-09"\ndata: {"title":"课间","status":"active","summary":"保持原样","objective":"轻、亮、净、活"}\n---\n# 课间\n`
    writeFileSync(campaignPath, campaignContent, 'utf8')
    const legacyBriefPath = join(knowledgeRoot, '07_EXTERNAL_BRIEFS', 'course', 'legacy-v001.md')
    const legacyBriefContent = `---\nschema_version: "1.0"\nentity_type: "external_brief"\nid: "legacy-v001"\ntitle: "历史简报"\nstatus: "approved"\ncampaign_id: "course"\nversion: 1\ncreated_at: "2026-08-09"\nupdated_at: "2026-08-09"\ndata: {"title":"历史简报","campaignId":"course","audienceType":"supplier","version":1,"status":"approved","content":"历史快照包含旧模板字段"}\n---\n# 历史简报\n`
    writeFileSync(legacyBriefPath, legacyBriefContent, 'utf8')
    const app = new AppDatabase(dbPath); const database = new BrandOsDatabase(dbPath); const service = new BrandOsService(database, knowledgeRoot, app, new OpenAiCompatibleAdapter())
    await service.initialize()
    expect((await service.status()).systemVersion).toBe('0.3.0')
    expect(readFileSync(campaignPath, 'utf8')).toBe(campaignContent)
    expect(readFileSync(legacyBriefPath, 'utf8')).toBe(legacyBriefContent)
    expect((await service.brief('legacy-v001')).informationBoundaryVersion).toBe('legacy')
    await expect(service.briefHtml('legacy-v001')).rejects.toThrow('历史模板')
    await expect(service.briefDocx('legacy-v001')).rejects.toThrow('历史模板')
    const manifest = JSON.parse(readFileSync(join(knowledgeRoot, 'AI', 'context_manifest.json'), 'utf8')) as { architecture_version: string; routes: Record<string, string[]> }
    expect(manifest.architecture_version).toBe('1.0.0')
    expect(manifest.routes.brand_strategy).toContain('00_BRAND_CORE/brand_system_principles.md')
    expect(manifest.routes.brand_strategy).toContain('00_BRAND_CORE/information_boundary_principles.md')
    expect(manifest.routes.visual).toContain('00_BRAND_CORE/visual_expression/02_brand_identity/typography_system_v1.md')
    expect(manifest.routes.ecommerce).toContain('07_Ecommerce_System/Evidence Layer V1.0.md')
    database.close(); app.close()
  })

  it('keeps Inbox raw content separate and only promotes an accepted item', async () => {
    const { app, database, service } = await fixture()
    const created = await service.createInbox({ title: 'GPT 原始讨论', sourceType: 'chatgpt', sourceRef: 'conversation-1', rawContent: '很多未经确认的可能性', refinedContent: '', status: 'generated', suggestedCategories: [], suggestedKeywords: [], suggestedTargets: [] })
    await expect(service.promoteInbox({ id: created.id, target: 'campaign', title: '不应创建', expectedHash: created.hash })).rejects.toThrow('明确接受')
    const saved = await service.saveInbox({ ...created, refinedContent: '人工确认后的企划摘要', expectedHash: created.hash })
    const accepted = await service.transitionInbox({ id: saved.id, status: 'accepted', expectedHash: saved.hash, note: '人工确认', decidedBy: '测试用户' })
    const promoted = await service.promoteInbox({ id: accepted.id, target: 'campaign', title: '课间候选', expectedHash: accepted.hash })
    expect(promoted.item.rawContent).toBe('很多未经确认的可能性')
    expect(promoted.item.promotionLinks[0].entityId).toBe(promoted.entityId)
    expect((await service.campaign(promoted.entityId)).status).toBe('candidate')
    database.close(); app.close()
  })

  it('generates Level 1 Briefs with a field whitelist and enforces Draft to Review to Approved', async () => {
    const { app, database, service } = await fixture()
    const input = campaignInput()
    const campaign = await service.createCampaign({ ...input, title: '课间测试', status: 'active', objective: 'SECRET_INTERNAL_OBJECTIVE', commercialGoal: 'SECRET_COMMERCIAL_GOAL', targetAudience: 'SECRET_USER_STRATEGY', targetScenario: 'SECRET_SCENE_STRATEGY', content: { ...input.content, coreMessage: 'SECRET_CONTENT_STRATEGY' }, visual: { ...input.visual, motifs: ['SECRET_VISUAL_NARRATIVE'], shapeLanguage: '柔和轮廓' }, selection: { ...input.selection, keywords: ['轻', '亮'], preferredMaterials: ['轻量 TR'], preferredColors: ['月纸白'], excludedFeatures: ['厚重商务感'] }, productSlots: [{ id: 'slot-01', name: '课间01', role: '日常主视觉款', designDirection: '细框、柔和轮廓', targetUser: 'SECRET_SLOT_USER', targetScene: 'SECRET_SLOT_SCENE', selectionRequirement: '脸仍是主角', requiredFeatures: ['轻量'], excludedFeatures: ['过度装饰'], quantityTarget: '', status: 'planned', linkedProductId: '' }] })
    const draft1 = await service.generateBrief({ campaignId: campaign.id, productSlotIds: ['slot-01'], audienceType: 'supplier', title: '课间供应商需求简报', briefSpecificNotes: '' })
    expect(draft1.status).toBe('draft')
    expect(draft1.content).toContain('待确认')
    expect(draft1.missingFields).toContain('时间节点')
    expect(draft1.permissionLevel).toBe('level_1')
    for (const forbidden of ['SECRET_INTERNAL_OBJECTIVE', 'SECRET_COMMERCIAL_GOAL', 'SECRET_USER_STRATEGY', 'SECRET_SCENE_STRATEGY', 'SECRET_CONTENT_STRATEGY', 'SECRET_VISUAL_NARRATIVE', 'SECRET_SLOT_USER', 'SECRET_SLOT_SCENE']) expect(draft1.content).not.toContain(forbidden)
    await expect(service.briefHtml(draft1.id)).rejects.toThrow('Review 与 Approved')
    await expect(service.briefDocx(draft1.id)).rejects.toThrow('Review 与 Approved')
    await expect(service.approveBrief({ id: draft1.id, expectedHash: draft1.hash, approvedBy: '测试用户' })).rejects.toThrow('只有 Review')
    const review1 = await service.reviewBrief({ id: draft1.id, expectedHash: draft1.hash, reviewedBy: '测试用户' })
    expect(review1.status).toBe('review')
    const approved1 = await service.approveBrief({ id: review1.id, expectedHash: review1.hash, approvedBy: '测试用户' })
    expect(approved1.status).toBe('approved')
    const draft2 = await service.generateBrief({ campaignId: campaign.id, productSlotIds: ['slot-01'], audienceType: 'supplier', title: '课间供应商需求简报', briefSpecificNotes: '<第二轮>' })
    const review2 = await service.reviewBrief({ id: draft2.id, expectedHash: draft2.hash, reviewedBy: '测试用户' })
    const approved2 = await service.approveBrief({ id: review2.id, expectedHash: review2.hash, approvedBy: '测试用户' })
    expect(approved2.version).toBe(2)
    expect((await service.brief(approved1.id)).status).toBe('superseded')
    expect(await service.briefHtml(approved2.id)).toContain('&lt;')
    const briefDocx = await service.briefDocx(approved2.id)
    expect(briefDocx.subarray(0, 2).toString()).toBe('PK')
    expect(briefDocx.byteLength).toBeGreaterThan(1000)
    database.close(); app.close()
  })

  it('generates a Level 2 internal report from the same Campaign source without duplicating facts', async () => {
    const { app, database, service } = await fixture()
    const input = campaignInput()
    const campaign = await service.createCampaign({ ...input, title: '课间内部报告测试', status: 'active', positioning: 'SECRET_INTERNAL_POSITIONING', commercialGoal: 'SECRET_COMMERCIAL_GOAL', targetAudience: 'SECRET_USER_STRATEGY', objective: '轻量日常眼镜', selection: { ...input.selection, goal: '验证轻量透明方向', keywords: ['轻', '亮'] }, content: { ...input.content, coreMessage: 'SECRET_CONTENT_STRATEGY' }, relationships: { ...input.relationships, characterIds: ['character-momo'], visualAssetIds: ['visual-001'] }, productSlots: [{ id: 'slot-01', name: '课间01', role: '核心款', designDirection: '细框', targetUser: '学生', targetScene: '校园', selectionRequirement: '脸仍是主角', requiredFeatures: ['轻量'], excludedFeatures: ['厚重'], quantityTarget: '4 款', status: 'planned', linkedProductId: '' }] })
    await service.createDecision({ title: '课间测试决策', decision: '保留轻量方向', reason: '用于验证报告', rejected: '', relatedEntities: [campaign.id], decidedBy: '测试用户', decidedAt: '2026-08-10', reviewAt: '' })
    const report = await service.generateInternalReport({ campaignId: campaign.id, title: '课间内部企划报告' })
    const brief = await service.generateBrief({ campaignId: campaign.id, productSlotIds: ['slot-01'], audienceType: 'supplier', title: '课间外部协作简报', briefSpecificNotes: '' })
    expect(report.permissionLevel).toBe('level_2')
    expect(report.content).toContain('SECRET_INTERNAL_POSITIONING')
    expect(report.content).toContain('SECRET_COMMERCIAL_GOAL')
    expect(report.content).toContain('SECRET_CONTENT_STRATEGY')
    expect(report.content).toContain('character-momo')
    expect(report.content).toContain('课间测试决策')
    expect(report.sourceRefs.find((ref) => ref.entityType === 'campaign')?.hash).toBe(campaign.hash)
    expect(brief.sourceRefs.find((ref) => ref.entityType === 'campaign')?.hash).toBe(campaign.hash)
    expect((await service.campaign(campaign.id)).hash).toBe(campaign.hash)
    expect(await service.internalReportHtml(report.id)).toContain('LEVEL 2')
    const reportDocx = await service.internalReportDocx(report.id)
    expect(reportDocx.subarray(0, 2).toString()).toBe('PK')
    expect(reportDocx.byteLength).toBeGreaterThan(1000)
    database.close(); app.close()
  }, 15_000)
})
