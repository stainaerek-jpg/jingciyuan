export type BrandOsTaskType = 'brand_strategy' | 'product' | 'campaign' | 'idea' | 'character' | 'visual' | 'world_building' | 'ecommerce'
export type BrandOsProductStatus = 'concept' | 'candidate' | 'validation' | 'approved' | 'on_sale' | 'historical'
export type BrandOsCampaignStatus = 'idea' | 'candidate' | 'active' | 'archive'
export type BrandOsCampaignType = 'unclassified' | 'seasonal' | 'product' | 'visual' | 'story' | 'collaboration' | 'experimental' | 'commercial'
export type BrandOsProductSlotStatus = 'planned' | 'selecting' | 'defined' | 'testing' | 'ready' | 'released' | 'cancelled'
export type BrandOsProposalStatus = 'pending' | 'approved' | 'rejected'
export type BrandOsInboxSourceType = 'chatgpt' | 'manual' | 'file' | 'ai'
export type BrandOsInboxStatus = 'generated' | 'reviewing' | 'refined' | 'accepted' | 'rejected'
export type BrandOsInboxPromotionTarget = 'campaign' | 'product' | 'core_proposal'
export type BrandOsBriefAudience = 'supplier' | 'designer' | 'photographer' | 'partner'
export type BrandOsBriefStatus = 'draft' | 'review' | 'approved' | 'superseded'
export type BrandOsInformationLevel = 'level_0' | 'level_1' | 'level_2' | 'level_3'
export type BrandOsOutputType = 'public_view' | 'partner_brief' | 'internal_campaign_report' | 'strategic_archive'
export type BrandOsDecisionType = 'brand_decision' | 'architecture_decision' | 'system_evolution' | 'status_change' | 'core_change'
export type BrandOsDecisionImplementationStatus = 'approved' | 'implemented' | 'rolled_back'

export interface BrandOsKnowledgeFile {
  path: string
  title: string
  kind: 'readme' | 'core' | 'state' | 'product' | 'campaign' | 'idea' | 'decision' | 'asset' | 'ai' | 'inbox' | 'brief' | 'report' | 'other'
  priority: string
  hash: string
  byteSize: number
  readOnly: boolean
  valid: boolean
  updatedAt: string
  warnings: string[]
}

export interface BrandOsKnowledgeStatus {
  root: string
  systemVersion: string
  initialized: boolean
  totalFiles: number
  indexedFiles: number
  missingFiles: string[]
  invalidFiles: string[]
  conflicts: string[]
  lastIndexedAt: string
  files: BrandOsKnowledgeFile[]
}

export interface BrandOsDashboard {
  currentStage: string
  topPriority: string
  activeCampaigns: Array<{ id: string; title: string; objective: string }>
  nextActions: string[]
  recentDecisions: BrandOsDecision[]
  ideaCount: number
  knowledge: Pick<BrandOsKnowledgeStatus, 'totalFiles' | 'missingFiles' | 'invalidFiles' | 'conflicts' | 'lastIndexedAt'>
  lastAiRun?: Pick<BrandOsAiRun, 'id' | 'taskType' | 'providerName' | 'model' | 'createdAt' | 'success'>
}

export interface BrandOsCoreSection {
  id: string
  title: string
  path: string
  breadcrumb: string[]
  priority: 'P1' | 'P3'
  proposalAllowed: boolean
  content: string
  hash: string
  locked: true
}

export interface BrandOsCoreProposal {
  id: string
  sectionId: string
  path: string
  originalHash: string
  originalContent: string
  proposedContent: string
  reason: string
  status: BrandOsProposalStatus
  createdAt: string
  decidedAt?: string
}

export interface BrandOsProductValidation {
  sample: string
  wearTest: string
  optical: string
  userFeedback: string
}

export interface BrandOsEntityLinks {
  campaignIds: string[]
  characterIds: string[]
  assetIds: string[]
  skuRefs: string[]
}

export interface BrandOsProduct {
  id: string
  name: string
  series: string
  generation: string
  status: BrandOsProductStatus
  reason: string
  coreUser: string
  coreScene: string
  userProblem: string
  primaryExperience: string
  secondaryExperience: string
  nonGoals: string
  performanceTargets: string
  framePlan: string
  lensPlan: string
  individualConfig: string
  versions: string
  price: string
  cultureExpression: string
  validation: BrandOsProductValidation
  contentTranslation: string
  nextGeneration: string
  links: BrandOsEntityLinks
  sourcePath: string
  hash: string
  createdAt: string
  updatedAt: string
}

export interface BrandOsCampaignSelection {
  goal: string
  keywords: string[]
  preferredShapes: string[]
  preferredMaterials: string[]
  preferredColors: string[]
  preferredWeight: string
  preferredDimensions: string
  excludedFeatures: string[]
  priceDirection: string
  skuTarget: string
  genderDirection: string
  faceFitDirection: string
  usageDirection: string
}

export interface BrandOsCampaignProductSlot {
  id: string
  name: string
  role: string
  designDirection: string
  targetUser: string
  targetScene: string
  selectionRequirement?: string
  requiredFeatures?: string[]
  excludedFeatures?: string[]
  quantityTarget?: string
  status: BrandOsProductSlotStatus
  linkedProductId: string
}

export interface BrandOsCampaignVisual {
  motifs: string[]
  keywords: string[]
  colorDirection: string[]
  shapeLanguage: string
  materialLanguage: string
  stylingDirection: string
  photographyDirection: string
  graphicDirection: string
}

export interface BrandOsCampaignContent {
  coreMessage: string
  copyDirection: string
  tone: string
  topics: string[]
  scenes: string[]
  formats: string[]
  platformDirection: string
  avoidExpression: string
}

export interface BrandOsCampaignRelationships {
  productIds: string[]
  characterIds: string[]
  visualAssetIds: string[]
  contentAssetIds: string[]
  referenceIds: string[]
}

export interface BrandOsCampaignExecution {
  owner: string
  nextAction: string
  blockers: string
  deadline: string
  milestones: string[]
}

export interface BrandOsCampaignProgressStage {
  id: 'definition' | 'selection' | 'product' | 'visual' | 'content' | 'launch'
  label: string
  percent: number
  evidence: string
}

export interface BrandOsCampaignProgress {
  campaignId: string
  generatedAt: string
  readOnly: true
  stages: BrandOsCampaignProgressStage[]
  warnings: string[]
}

export interface BrandOsCampaign {
  id: string
  title: string
  alias: string
  parentId: string
  status: BrandOsCampaignStatus
  type: BrandOsCampaignType
  positioning: string
  summary: string
  reason: string
  objective: string
  commercialGoal: string
  targetAudience: string
  targetScenario: string
  boundary: string
  selection: BrandOsCampaignSelection
  productSlots: BrandOsCampaignProductSlot[]
  visual: BrandOsCampaignVisual
  content: BrandOsCampaignContent
  relationships: BrandOsCampaignRelationships
  execution: BrandOsCampaignExecution
  sourcePath: string
  hash: string
  createdAt: string
  updatedAt: string
}

export interface BrandOsDecision {
  id: string
  title: string
  decision: string
  reason: string
  rejected: string
  relatedEntities: string[]
  decidedBy: string
  decidedAt: string
  reviewAt: string
  type: BrandOsDecisionType
  implementationStatus: BrandOsDecisionImplementationStatus
  evidenceRefs: string[]
  sourcePath: string
  hash: string
}

export interface BrandOsInboxHistoryEntry {
  status: BrandOsInboxStatus
  at: string
  by: string
  note: string
}

export interface BrandOsInboxPromotionLink {
  target: BrandOsInboxPromotionTarget
  entityId: string
  at: string
}

export interface BrandOsInboxItem {
  id: string
  title: string
  sourceType: BrandOsInboxSourceType
  sourceRef: string
  rawContent: string
  refinedContent: string
  status: BrandOsInboxStatus
  suggestedCategories: string[]
  suggestedKeywords: string[]
  suggestedTargets: BrandOsInboxPromotionTarget[]
  promotionLinks: BrandOsInboxPromotionLink[]
  history: BrandOsInboxHistoryEntry[]
  sourcePath: string
  hash: string
  createdAt: string
  updatedAt: string
}

export interface BrandOsOutputSourceRef {
  entityType: 'campaign' | 'product_slot' | 'product' | 'visual' | 'content' | 'asset_relationship' | 'decision'
  entityId: string
  path: string
  hash: string
}

export type BrandOsBriefSourceRef = BrandOsOutputSourceRef

export interface BrandOsExternalBrief {
  id: string
  title: string
  campaignId: string
  productSlotIds: string[]
  audienceType: BrandOsBriefAudience
  permissionLevel: 'level_1'
  informationBoundaryVersion: 'legacy' | '0.2.2'
  version: number
  status: BrandOsBriefStatus
  briefSpecificNotes: string
  sourceRefs: BrandOsOutputSourceRef[]
  missingFields: string[]
  content: string
  reviewedAt: string
  reviewedBy: string
  approvedAt: string
  approvedBy: string
  sourcePath: string
  hash: string
  createdAt: string
  updatedAt: string
}

export interface BrandOsInternalCampaignReport {
  id: string
  title: string
  campaignId: string
  permissionLevel: 'level_2'
  version: number
  status: 'snapshot'
  sourceRefs: BrandOsOutputSourceRef[]
  content: string
  sourcePath: string
  hash: string
  createdAt: string
  updatedAt: string
}

export interface BrandOsContextFile {
  path: string
  title: string
  priority: string
  hash: string
  byteSize: number
  required: boolean
  missing: boolean
}

export interface BrandOsContextPreview {
  taskType: BrandOsTaskType
  files: BrandOsContextFile[]
  missingFiles: string[]
  totalCharacters: number
  generatedAt: string
}

export interface BrandOsAiResult {
  title: string
  summary: string
  suggestions: string[]
  warnings: string[]
  nextActions: string[]
}

export interface BrandOsAiRun {
  id: string
  taskType: BrandOsTaskType
  prompt: string
  providerName: string
  model: string
  contextFiles: BrandOsContextFile[]
  result?: BrandOsAiResult
  rawOutput: string
  success: boolean
  errorMessage: string
  createdAt: string
}

export interface CreateBrandOsProductInput extends Omit<BrandOsProduct, 'id' | 'sourcePath' | 'hash' | 'createdAt' | 'updatedAt'> { id?: string; expectedHash?: string }
export interface SaveBrandOsProductInput extends CreateBrandOsProductInput { id: string; expectedHash: string }
export interface CreateBrandOsCampaignInput extends Omit<BrandOsCampaign, 'id' | 'sourcePath' | 'hash' | 'createdAt' | 'updatedAt'> { id?: string; expectedHash?: string }
export interface SaveBrandOsCampaignInput extends CreateBrandOsCampaignInput { id: string; expectedHash: string }
export interface CreateBrandOsDecisionInput extends Omit<BrandOsDecision, 'id' | 'sourcePath' | 'hash' | 'type' | 'implementationStatus' | 'evidenceRefs'> {
  id?: string
  type?: BrandOsDecisionType
  implementationStatus?: BrandOsDecisionImplementationStatus
  evidenceRefs?: string[]
}
export interface CreateBrandOsInboxInput extends Omit<BrandOsInboxItem, 'id' | 'promotionLinks' | 'history' | 'sourcePath' | 'hash' | 'createdAt' | 'updatedAt'> { id?: string }
export interface SaveBrandOsInboxInput extends CreateBrandOsInboxInput { id: string; expectedHash: string }

export interface BrandOsApi {
  knowledge: {
    status: () => Promise<BrandOsKnowledgeStatus>
    refresh: () => Promise<BrandOsKnowledgeStatus>
    openRoot: () => Promise<void>
  }
  dashboard: { get: () => Promise<BrandOsDashboard> }
  core: {
    list: () => Promise<BrandOsCoreSection[]>
    assetDataUrl: (currentPath: string, source: string) => Promise<string>
    proposals: () => Promise<BrandOsCoreProposal[]>
    propose: (input: { sectionId: string; originalHash: string; proposedContent: string; reason: string }) => Promise<BrandOsCoreProposal>
    decide: (input: { id: string; approve: boolean; decidedBy: string }) => Promise<BrandOsCoreProposal>
  }
  products: {
    list: () => Promise<BrandOsProduct[]>
    get: (id: string) => Promise<BrandOsProduct>
    create: (input: CreateBrandOsProductInput) => Promise<BrandOsProduct>
    save: (input: SaveBrandOsProductInput) => Promise<BrandOsProduct>
  }
  campaigns: {
    list: () => Promise<BrandOsCampaign[]>
    get: (id: string) => Promise<BrandOsCampaign>
    create: (input: CreateBrandOsCampaignInput) => Promise<BrandOsCampaign>
    save: (input: SaveBrandOsCampaignInput) => Promise<BrandOsCampaign>
    transition: (input: { id: string; status: BrandOsCampaignStatus; expectedHash: string }) => Promise<BrandOsCampaign>
    progress: (id: string) => Promise<BrandOsCampaignProgress>
  }
  inbox: {
    list: () => Promise<BrandOsInboxItem[]>
    get: (id: string) => Promise<BrandOsInboxItem>
    create: (input: CreateBrandOsInboxInput) => Promise<BrandOsInboxItem>
    save: (input: SaveBrandOsInboxInput) => Promise<BrandOsInboxItem>
    transition: (input: { id: string; status: BrandOsInboxStatus; expectedHash: string; note: string; decidedBy: string }) => Promise<BrandOsInboxItem>
    promote: (input: { id: string; target: BrandOsInboxPromotionTarget; title: string; coreSectionId?: string; expectedHash: string }) => Promise<{ entityId: string; item: BrandOsInboxItem }>
    suggest: (id: string) => Promise<BrandOsAiRun>
    chooseFile: () => Promise<{ path: string; content: string } | null>
  }
  briefs: {
    list: (campaignId?: string) => Promise<BrandOsExternalBrief[]>
    get: (id: string) => Promise<BrandOsExternalBrief>
    generate: (input: { campaignId: string; productSlotIds: string[]; audienceType: BrandOsBriefAudience; title: string; briefSpecificNotes: string }) => Promise<BrandOsExternalBrief>
    review: (input: { id: string; expectedHash: string; reviewedBy: string }) => Promise<BrandOsExternalBrief>
    approve: (input: { id: string; expectedHash: string; approvedBy: string }) => Promise<BrandOsExternalBrief>
    exportHtml: (id: string) => Promise<{ path?: string }>
    exportDocx: (id: string) => Promise<{ path?: string }>
  }
  internalReports: {
    list: (campaignId?: string) => Promise<BrandOsInternalCampaignReport[]>
    get: (id: string) => Promise<BrandOsInternalCampaignReport>
    generate: (input: { campaignId: string; title: string }) => Promise<BrandOsInternalCampaignReport>
    exportHtml: (id: string) => Promise<{ path?: string }>
    exportDocx: (id: string) => Promise<{ path?: string }>
  }
  decisions: {
    list: () => Promise<BrandOsDecision[]>
    create: (input: CreateBrandOsDecisionInput) => Promise<BrandOsDecision>
  }
  ai: {
    preview: (input: { taskType: BrandOsTaskType }) => Promise<BrandOsContextPreview>
    run: (input: { taskType: BrandOsTaskType; prompt: string }) => Promise<BrandOsAiRun>
    history: () => Promise<BrandOsAiRun[]>
    saveResult: (input: { runId: string; target: 'inbox' | 'idea' | 'product' | 'campaign' | 'core_proposal'; title: string; content: string }) => Promise<{ id: string; message: string }>
  }
}
