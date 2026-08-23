import type { BrandOsCampaign, BrandOsProduct } from './brand-os-types'
import type { HubAssetVersion } from './hub-types'

export type VosAssetType = 'product_photo' | 'poster' | 'scene' | 'character' | 'illustration' | 'detail' | 'reference' | 'other'
export type VosSourceType = 'camera' | 'ai' | 'design' | 'external_reference' | 'mixed'
export type VosLifecycleStatus = 'active' | 'archive'
export type VosAssetStatus = VosLifecycleStatus
export type VosArchiveType = 'normal' | 'error'
export type VosArchiveObjectType = 'asset' | 'template' | 'template_version' | 'brand_standard' | 'brand_standard_version' | 'photography_standard' | 'photography_standard_version'
export type VosShotType = '' | 'front' | '45_degree' | 'side' | 'detail' | 'wearing_front' | 'wearing_side' | 'main_image' | 'publish_image'
export type VosTemplateType = 'product_main' | 'product_selling_point' | 'campaign_key_visual' | 'emotion_poster' | 'social_media' | 'detail_page'
export type VosTemplateScope = 'global' | 'campaign'
export type VosBrandStandardSection = 'logo' | 'color' | 'typography' | 'layout_ui' | 'image_style'

export interface VosVisualAsset {
  assetId: string
  hubAssetId: string
  assetNo: string
  campaignId: string
  assetName: string
  assetType: VosAssetType
  productId: string
  characterId: string
  templateId: string
  shotType: VosShotType
  sourceType: VosSourceType
  status: VosAssetStatus
  notes: string
  publishedAt: string
  previewFileId?: string
  fileReference: string
  currentVersion: number
  versionCount: number
  createdAt: string
  updatedAt: string
}

export interface VosAssetDetail extends VosVisualAsset {
  versions: HubAssetVersion[]
  archives: VosArchiveRecord[]
}

export interface VosAssetFilters {
  campaignId?: string
  assetType?: VosAssetType | ''
  productId?: string
  sourceType?: VosSourceType | ''
  status?: VosAssetStatus | ''
  query?: string
  limit?: number
}

export interface VosImportAssetsInput {
  paths: string[]
  campaignId: string
  assetName?: string
  assetType: VosAssetType
  productId?: string
  characterId?: string
  templateId?: string
  shotType?: VosShotType
  sourceType: VosSourceType
  status: VosAssetStatus
  notes?: string
}

export interface VosImportAssetsResult { assets: VosVisualAsset[]; reused: number; warnings: string[] }
export interface VosImportReferenceImagesInput { paths: string[]; label?: string; sourceType?: VosSourceType }

export interface VosUpdateAssetInput {
  assetId: string
  assetName?: string
  assetType?: VosAssetType
  productId?: string
  characterId?: string
  templateId?: string
  shotType?: VosShotType
  sourceType?: VosSourceType
  status?: VosAssetStatus
  notes?: string
}

export interface VosVisualRule {
  campaignId: string
  visualKeywords: string[]
  visualGoal: string
  visualMotifs: string[]
  colorPalette: string[]
  typographyNotes: string
  layoutNotes: string
  photographyNotes: string
  prohibitedElements: string[]
  notes: string
  createdAt: string
  updatedAt: string
}
export type VosSaveVisualRuleInput = Omit<VosVisualRule, 'createdAt' | 'updatedAt'>

export interface VosVisualTemplate {
  templateId: string
  templateName: string
  templateType: VosTemplateType
  templateScope: VosTemplateScope
  campaignId: string
  parentTemplateId: string
  ratio: string
  canvasWidth: number
  canvasHeight: number
  layoutDescription: string
  titleArea: string
  productArea: string
  copyArea: string
  logoArea: string
  typographyRule: string
  spacingRule: string
  visualExampleAssetId: string
  status: VosLifecycleStatus
  version: number
  changeNote: string
  createdAt: string
  updatedAt: string
}
export type VosCreateTemplateInput = Omit<VosVisualTemplate, 'templateId' | 'parentTemplateId' | 'version' | 'createdAt' | 'updatedAt'> & { templateId?: string; parentTemplateId?: string }
export type VosUpdateTemplateInput = Partial<Omit<VosVisualTemplate, 'templateId' | 'templateScope' | 'campaignId' | 'parentTemplateId' | 'version' | 'changeNote' | 'createdAt' | 'updatedAt'>> & { templateId: string; changeNote: string }

export interface VosTemplateVersion {
  id: string
  templateId: string
  version: number
  snapshot: VosVisualTemplate
  changeNote: string
  current: boolean
  createdAt: string
}

export interface VosPhotographyTemplate {
  photographyTemplateId: string
  name: string
  category: string
  shotType: Exclude<VosShotType, '' | 'main_image' | 'publish_image'>
  cameraAngle: string
  background: string
  lighting: string
  distance: string
  composition: string
  requiredDetails: string[]
  correctExampleAssetIds: string[]
  incorrectExampleAssetIds: string[]
  notes: string
  status: VosLifecycleStatus
  version: number
  changeNote: string
  createdAt: string
  updatedAt: string
}
export type VosSavePhotographyTemplateInput = Omit<VosPhotographyTemplate, 'photographyTemplateId' | 'version' | 'changeNote' | 'createdAt' | 'updatedAt'> & { photographyTemplateId?: string; changeNote: string }

export interface VosPhotographyVersion {
  id: string
  photographyTemplateId: string
  version: number
  snapshot: VosPhotographyTemplate
  changeNote: string
  current: boolean
  createdAt: string
}

export interface VosBrandStandardVersion {
  id: string
  objectId: string
  section: VosBrandStandardSection
  title: string
  rules: Array<{ label: string; value: string }>
  assetReferences: string[]
  applicationExampleAssetIds: string[]
  status: VosLifecycleStatus
  version: number
  changeSummary: string
  createdAt: string
}
export type VosCreateBrandStandardVersionInput = Omit<VosBrandStandardVersion, 'id' | 'objectId' | 'status' | 'version' | 'createdAt'>

export interface VosArchiveRecord {
  recordId: string
  objectType: VosArchiveObjectType
  objectId: string
  objectVersion: number
  objectName: string
  archiveType: VosArchiveType
  reason: string
  previousStatus: VosLifecycleStatus
  archivedAt: string
  restoredAt: string
  restoreNote: string
}

export interface VosArchiveInput {
  objectType: Extract<VosArchiveObjectType, 'asset' | 'template' | 'brand_standard' | 'photography_standard'>
  objectId: string
  archiveType: VosArchiveType
  reason: string
}

export interface VosArchiveFilters {
  archiveType?: VosArchiveType | ''
  objectType?: VosArchiveObjectType | ''
  query?: string
  includeRestored?: boolean
}

export interface VosProductionRecord {
  recordId: string
  assetId: string
  productionMethod: string
  modelName: string
  prompt: string
  parameters: Record<string, string | number | boolean>
  inputAssets: string[]
  notes: string
  createdAt: string
}
export type VosCreateProductionRecordInput = Omit<VosProductionRecord, 'recordId' | 'createdAt'>

export interface VosCampaignSummary {
  campaign: BrandOsCampaign
  assetCount: number
  templateCount: number
  recentlyAdded?: VosVisualAsset
  updatedAt: string
}
export interface VosDashboard {
  campaigns: VosCampaignSummary[]
  recentAssets: VosVisualAsset[]
  globalResources: { brandStandardVersions: number; posterTemplates: number; photographyTemplates: number }
}
export interface VosCampaignOverview {
  campaign: BrandOsCampaign
  rule?: VosVisualRule
  products: BrandOsProduct[]
  templates: VosVisualTemplate[]
  counts: Array<{ type: VosAssetType; count: number }>
}

export interface VosApi {
  dashboard: () => Promise<VosDashboard>
  campaignOverview: (campaignId: string) => Promise<VosCampaignOverview>
  chooseFiles: () => Promise<string[]>
  assets: {
    list: (filters?: VosAssetFilters) => Promise<VosVisualAsset[]>
    get: (assetId: string) => Promise<VosAssetDetail>
    import: (input: VosImportAssetsInput) => Promise<VosImportAssetsResult>
    importReferences: (input: VosImportReferenceImagesInput) => Promise<VosImportAssetsResult>
    update: (input: VosUpdateAssetInput) => Promise<VosVisualAsset>
    previewDataUrl: (fileId: string) => Promise<string>
  }
  rules: { get: (campaignId: string) => Promise<VosVisualRule | undefined>; save: (input: VosSaveVisualRuleInput) => Promise<VosVisualRule> }
  templates: {
    list: (scope?: VosTemplateScope, campaignId?: string) => Promise<VosVisualTemplate[]>
    create: (input: VosCreateTemplateInput) => Promise<VosVisualTemplate>
    update: (input: VosUpdateTemplateInput) => Promise<VosVisualTemplate>
    derive: (input: { templateId: string; campaignId: string; templateName: string }) => Promise<VosVisualTemplate>
    history: (templateId: string) => Promise<VosTemplateVersion[]>
  }
  photography: {
    list: () => Promise<VosPhotographyTemplate[]>
    save: (input: VosSavePhotographyTemplateInput) => Promise<VosPhotographyTemplate>
    history: (photographyTemplateId: string) => Promise<VosPhotographyVersion[]>
  }
  standards: { latest: () => Promise<VosBrandStandardVersion[]>; history: (section: VosBrandStandardSection) => Promise<VosBrandStandardVersion[]>; createVersion: (input: VosCreateBrandStandardVersionInput) => Promise<VosBrandStandardVersion> }
  archive: {
    list: (filters?: VosArchiveFilters) => Promise<VosArchiveRecord[]>
    create: (input: VosArchiveInput) => Promise<VosArchiveRecord>
    restore: (recordId: string) => Promise<VosArchiveRecord>
  }
  records: { list: (assetId?: string, campaignId?: string) => Promise<VosProductionRecord[]>; create: (input: VosCreateProductionRecordInput) => Promise<VosProductionRecord> }
}
