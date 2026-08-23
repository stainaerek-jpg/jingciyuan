import { basename, extname } from 'node:path'
import type { AppDatabase } from './database'
import type { BrandOsService } from './brand-os-service'
import type { HubDatabase } from './hub-database'
import type { HubService } from './hub-service'
import type {
  VosArchiveFilters, VosArchiveInput, VosAssetDetail, VosAssetFilters, VosBrandStandardSection, VosCreateBrandStandardVersionInput, VosCreateProductionRecordInput,
  VosCreateTemplateInput, VosDashboard, VosImportAssetsInput, VosImportAssetsResult, VosImportReferenceImagesInput, VosSavePhotographyTemplateInput,
  VosSaveVisualRuleInput, VosTemplateScope, VosUpdateAssetInput, VosUpdateTemplateInput, VosCampaignOverview
} from '../shared/vos-types'
import { VosDatabase } from './vos-database'

const HUB_STATUS = { active: 'confirmed', archive: 'archived' } as const
function inferShotType(path: string): '' | 'front' | '45_degree' | 'side' | 'detail' {
  const name = basename(path).toLowerCase()
  if (/45|四十五/.test(name)) return '45_degree'
  if (/正面|front/.test(name)) return 'front'
  if (/侧面|side/.test(name)) return 'side'
  if (/细节|detail|铰链|hinge/.test(name)) return 'detail'
  return ''
}

export class VosService {
  constructor(
    readonly database: VosDatabase,
    private readonly brandOs: BrandOsService,
    private readonly hubDatabase: HubDatabase,
    private readonly hubService: HubService,
    private readonly appDatabase: AppDatabase
  ) {}

  async initialize(): Promise<void> {
    if (!this.database.templates().some((item) => item.templateId === 'product_main_v1')) {
      this.database.createTemplate({
        templateId: 'product_main_v1', templateName: 'Product Main Poster V1', templateType: 'product_main', templateScope: 'global', campaignId: '',
        ratio: '4:5', canvasWidth: 1080, canvasHeight: 1350, layoutDescription: '商品居中偏下；信息层级清晰；保留充足留白。',
        titleArea: '左上', productArea: '画面中央偏下', copyArea: '底部产品信息区', logoArea: '左下', typographyRule: '调用品牌字体规范，具体字号待人工确认。',
        spacingRule: '留白比例由品牌视觉负责人确认后写入新版本。', visualExampleAssetId: '', status: 'active', changeNote: 'VOS V1 初始模板'
      })
    }
  }

  async dashboard(): Promise<VosDashboard> {
    const campaigns = await this.brandOs.campaigns(); const recentAssets = this.database.assets({ limit: 12 }); const templates = this.database.templates()
    return {
      campaigns: campaigns.map((campaign) => {
        const assets = this.database.assets({ campaignId: campaign.id })
        const campaignTemplates = templates.filter((item) => item.templateScope === 'campaign' && item.campaignId === campaign.id)
        const recentlyAdded = assets[0]
        return { campaign, assetCount: assets.length, templateCount: campaignTemplates.length, recentlyAdded, updatedAt: recentlyAdded?.updatedAt ?? campaign.updatedAt }
      }),
      recentAssets,
      globalResources: {
        brandStandardVersions: this.database.latestStandards().length,
        posterTemplates: templates.filter((item) => item.templateScope === 'global').length,
        photographyTemplates: this.database.photographyTemplates().length
      }
    }
  }

  async campaignOverview(campaignId: string): Promise<VosCampaignOverview> {
    const campaign = await this.brandOs.campaign(campaignId)
    const productIds = new Set([...campaign.relationships.productIds, ...campaign.productSlots.map((slot) => slot.linkedProductId).filter(Boolean)])
    const products = (await this.brandOs.products()).filter((product) => productIds.has(product.id) || product.links.campaignIds.includes(campaignId))
    return { campaign, rule: this.database.visualRule(campaignId), products, templates: this.database.templates(undefined, campaignId), counts: this.database.countsByCampaign(campaignId) }
  }

  async importAssets(input: VosImportAssetsInput): Promise<VosImportAssetsResult> {
    if (input.status !== 'active') throw new Error('新增视觉资产只能进入 Active；退出工作流请使用归档操作。')
    await this.validateRelations(input.campaignId, input.productId, input.characterId, input.templateId)
    const imported = await this.hubService.importFiles({ paths: input.paths, mode: 'copy', category: `VOS:${input.assetType}`, source: input.sourceType })
    const assets: VosImportAssetsResult['assets'] = []; const warnings: string[] = []; let reused = 0
    for (const item of imported.items) {
      const hubAssetId = item.assetId ?? item.duplicateAssetId
      if (!hubAssetId) { warnings.push(`${basename(item.sourcePath)}：${item.message}`); continue }
      const existing = this.database.assets({ campaignId: input.campaignId }).find((asset) => asset.hubAssetId === hubAssetId)
      if (existing) { assets.push(existing); reused += 1; warnings.push(`${basename(item.sourcePath)}：同一企划已存在，复用 ${existing.assetNo}。`); continue }
      const inferredName = basename(item.sourcePath, extname(item.sourcePath))
      const assetName = input.assetName ? input.paths.length === 1 ? input.assetName : `${input.assetName} · ${inferredName}` : inferredName
      try {
        if (item.assetId) this.hubDatabase.updateAsset({ id: hubAssetId, title: assetName, category: `VOS:${input.assetType}`, status: HUB_STATUS[input.status], source: input.sourceType, notes: input.notes ?? '', skuRefs: input.productId ? [input.productId] : [] })
        assets.push(this.database.createAsset({
          hubAssetId, campaignId: input.campaignId, assetName, assetType: input.assetType, productId: input.productId ?? '', characterId: input.characterId ?? '',
          templateId: input.templateId ?? '', shotType: input.shotType || inferShotType(item.sourcePath), sourceType: input.sourceType, status: input.status, notes: input.notes ?? '', publishedAt: ''
        }))
        if (item.duplicateAssetId) reused += 1
        if (item.status === 'warning') warnings.push(`${basename(item.sourcePath)}：${item.message}`)
      } catch (error) {
        if (item.assetId) this.hubDatabase.softDelete(item.assetId)
        throw new Error(`视觉元数据保存失败，已归档本次新增文件：${error instanceof Error ? error.message : String(error)}`)
      }
    }
    if (!assets.length) throw new Error(warnings.join('；') || '没有可导入的视觉资产。')
    return { assets, reused, warnings }
  }

  async importReferenceImages(input: VosImportReferenceImagesInput): Promise<VosImportAssetsResult> {
    const imported = await this.hubService.importFiles({ paths: input.paths, mode: 'copy', category: 'VOS:reference', source: input.sourceType ?? 'design' })
    const assets: VosImportAssetsResult['assets'] = []; const warnings: string[] = []; let reused = 0
    for (const item of imported.items) {
      const hubAssetId = item.assetId ?? item.duplicateAssetId
      if (!hubAssetId) { warnings.push(`${basename(item.sourcePath)}：${item.message}`); continue }
      const existing = this.database.assets({ status: '' }).find((asset) => asset.hubAssetId === hubAssetId && !asset.campaignId)
      if (existing) { assets.push(existing); reused += 1; continue }
      const inferredName = basename(item.sourcePath, extname(item.sourcePath))
      const assetName = input.label ? input.paths.length === 1 ? input.label : `${input.label} · ${inferredName}` : inferredName
      if (item.assetId) this.hubDatabase.updateAsset({ id: hubAssetId, title: assetName, category: 'VOS:reference', status: 'confirmed', source: input.sourceType ?? 'design' })
      assets.push(this.database.createAsset({ hubAssetId, campaignId: '', assetName, assetType: 'reference', productId: '', characterId: '', templateId: '', shotType: '', sourceType: input.sourceType ?? 'design', status: 'active', notes: 'VOS 规范参考图片', publishedAt: '' }))
      if (item.duplicateAssetId) reused += 1
    }
    if (!assets.length) throw new Error(warnings.join('；') || '没有可导入的参考图片。')
    return { assets, reused, warnings }
  }

  async updateAsset(input: VosUpdateAssetInput) {
    const current = this.database.asset(input.assetId)
    if (input.status && input.status !== current.status) throw new Error('状态变更必须通过归档或恢复操作，并填写原因。')
    await this.validateRelations(current.campaignId, input.productId, input.characterId, input.templateId)
    const updated = this.database.updateAsset(input)
    this.hubDatabase.updateAsset({ id: updated.hubAssetId, title: updated.assetName, category: `VOS:${updated.assetType}`, status: HUB_STATUS[updated.status], source: updated.sourceType, notes: updated.notes, skuRefs: updated.productId ? [updated.productId] : [] })
    return updated
  }

  async saveVisualRule(input: VosSaveVisualRuleInput) { await this.brandOs.campaign(input.campaignId); return this.database.saveVisualRule(input) }

  async createTemplate(input: VosCreateTemplateInput) {
    if (input.templateScope === 'campaign') {
      if (!input.campaignId) throw new Error('Campaign Template 必须关联企划。')
      await this.brandOs.campaign(input.campaignId)
    } else if (input.campaignId) throw new Error('Global Template 不得绑定单一企划。')
    return this.database.createTemplate(input)
  }

  async updateTemplate(input: VosUpdateTemplateInput) { return this.database.updateTemplate(input) }

  async deriveTemplate(input: { templateId: string; campaignId: string; templateName: string }) {
    await this.brandOs.campaign(input.campaignId)
    const source = this.database.template(input.templateId)
    if (source.templateScope !== 'global') throw new Error('只能从 Global Template 派生企划级模板。')
    return this.database.createTemplate({ ...source, templateId: undefined, parentTemplateId: source.templateId, templateName: input.templateName, templateScope: 'campaign', campaignId: input.campaignId, status: 'active', changeNote: `从 ${source.templateName} v${source.version} 派生` })
  }

  async savePhotography(input: VosSavePhotographyTemplateInput) {
    this.validateAssetReferences([...input.correctExampleAssetIds, ...input.incorrectExampleAssetIds])
    return this.database.savePhotographyTemplate(input)
  }
  async createStandardVersion(input: VosCreateBrandStandardVersionInput) {
    this.validateAssetReferences([...input.assetReferences, ...input.applicationExampleAssetIds])
    return this.database.createStandardVersion(input)
  }
  async createRecord(input: VosCreateProductionRecordInput) { return this.database.createRecord(input) }

  async archive(input: VosArchiveInput) {
    const record = this.database.archive(input)
    if (input.objectType === 'asset') {
      const asset = this.database.asset(input.objectId)
      this.hubDatabase.updateAsset({ id: asset.hubAssetId, status: 'archived' })
    }
    return record
  }

  async restoreArchive(recordId: string) {
    const source = this.database.archives({ includeRestored: true }).find((item) => item.recordId === recordId)
    if (!source) throw new Error('找不到该归档记录。')
    const restored = this.database.restoreArchive(recordId)
    if (source.objectType === 'asset') {
      const asset = this.database.asset(source.objectId)
      this.hubDatabase.updateAsset({ id: asset.hubAssetId, status: 'confirmed' })
    }
    return restored
  }

  private async validateRelations(campaignId: string, productId?: string, characterId?: string, templateId?: string): Promise<void> {
    await this.brandOs.campaign(campaignId)
    if (productId) await this.brandOs.product(productId)
    if (characterId) this.appDatabase.getCharacter(characterId)
    if (templateId) {
      const template = this.database.template(templateId)
      if (template.templateScope === 'campaign' && template.campaignId !== campaignId) throw new Error('不能把其他企划的 Campaign Template 用于当前企划。')
    }
  }

  private validateAssetReferences(assetIds: string[]): void {
    for (const id of new Set(assetIds.filter(Boolean))) this.database.asset(id)
  }

  assets(filters?: VosAssetFilters) { return this.database.assets(filters) }
  asset(id: string): VosAssetDetail {
    const item = this.database.asset(id); const hub = this.hubDatabase.getAsset(item.hubAssetId)
    return { ...item, versions: hub.versions, archives: this.database.archives({ includeRestored: true }).filter((record) => record.objectType === 'asset' && record.objectId === id) }
  }
  rule(campaignId: string) { return this.database.visualRule(campaignId) }
  templates(scope?: VosTemplateScope, campaignId?: string) { return this.database.templates(scope, campaignId) }
  templateHistory(id: string) { return this.database.templateHistory(id) }
  photography() { return this.database.photographyTemplates() }
  photographyHistory(id: string) { return this.database.photographyHistory(id) }
  latestStandards() { return this.database.latestStandards() }
  standardHistory(section: VosBrandStandardSection) { return this.database.standardHistory(section) }
  records(assetId?: string, campaignId?: string) { return this.database.records(assetId, campaignId) }
  archives(filters?: VosArchiveFilters) { return this.database.archives(filters) }
  previewDataUrl(fileId: string) { return this.hubService.previewDataUrl(fileId) }
}
