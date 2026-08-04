import type { ApiProfilePublic, CharacterListItem } from './types'

export const STORY_STATUSES = [
  'inspiration',
  'coordinates',
  'core_drafting',
  'core_confirmed',
  'story_draft',
  'story_confirmed',
  'archived',
  'storyboard_drafting',
  'storyboard_confirmed',
  'handoff_generated',
  'in_production'
] as const

export const STORY_AI_TASKS = [
  'core_extract',
  'clarify',
  'directions',
  'story_generate',
  'story_diagnose',
  'character_consistency',
  'product_independence',
  'duration_check',
  'story_compress',
  'impact_generate',
  'storyboard_generate',
  'storyboard_timing',
  'handoff_organize'
] as const

export type StoryStatus = (typeof STORY_STATUSES)[number]
export type StoryEntryType = 'task' | 'idea' | 'continue_character'
export type StoryCreationMode = 'manual' | 'ai_collaboration' | 'ai_draft_rewrite'
export type StoryVisibility = 'reserve' | 'unpublished' | 'published'
export type CharacterAssetLevel = 'anchor' | 'anchor_candidate' | 'campaign' | 'unclassified'
export type StoryRoleWeight = 'lead' | 'co_lead' | 'major_support' | 'support' | 'background' | 'weak_link'
export type CheckVerdict = 'pass' | 'attention' | 'deviation'
export type StoryAiTask = (typeof STORY_AI_TASKS)[number]

export interface StoryCoordinates {
  activityType: string
  businessPurpose: string
  plannedPublishAt: string
  targetAudience: string
  desiredEmotion: string
  contentRole: string
  initialIdea: string
  productMustAppear: boolean
  productExposureLevel: string
  brandStage: string
  chapter: string
  campaign: string
}

export interface StoryCore {
  protagonist: string
  startState: string
  externalEvent: string
  internalQuestion: string
  action: string
  subtleChange: string
  audienceEmotion: string
  whyTell: string
  statement: string
}

export interface StoryMetadata {
  worldTime: string
  location: string
  audienceLearned: string
  unresolvedQuestions: string
  commercialAssociation: string
  aiParticipationNotes: string
  videoRatio: string
  targetResolution: string
  productionNotes: string
}

export interface StoryCharacterReference {
  id: string
  storyId: string
  characterId: string
  characterName: string
  assetLevel: CharacterAssetLevel
  storyWeight: StoryRoleWeight
  isObserver: boolean
  snapshotSummary: string
  createdAt: string
}

export interface CharacterImpact {
  id: string
  storyId: string
  characterId: string
  characterName: string
  experience: string
  beforeState: string
  afterState: string
  cognitionChange: string
  actionChange: string
  relationshipChange: string
  newMemory: string
  unresolved: string
  publicInfoChange: string
  continuityConstraints: string
  confirmed: boolean
  version: number
  createdAt: string
  updatedAt: string
}

export interface ProductAssociation {
  product: string
  series: string
  mustAppear: boolean
  exposureMethod: string
  needsCloseup: boolean
  appearanceAdjustment: string
  wearingState: string
  lifeRelationship: string
  survivesRemoval: boolean
}

export interface StoryCheckItem {
  id: string
  label: string
  verdict: CheckVerdict
  reason: string
  suggestion: string
  source: 'local' | 'ai' | 'user'
}

export interface StoryboardShot {
  id: string
  order: number
  shotNumber: string
  startTime: number
  duration: number
  visual: string
  scene: string
  characters: string
  action: string
  expression: string
  shotSize: string
  cameraMovement: string
  dialogue: string
  narration: string
  ambience: string
  soundEffect: string
  musicState: string
  musicChange: string
  transition: string
  productAppears: boolean
  productMethod: string
  requiredAssets: string
  productionNotes: string
}

export interface Storyboard {
  id: string
  storyId: string
  status: 'drafting' | 'confirmed'
  version: number
  shots: StoryboardShot[]
  updatedAt: string
}

export interface ProductionHandoff {
  id: string
  storyId: string
  version: number
  content: Record<string, unknown>
  createdAt: string
}

export interface StoryVersion {
  id: string
  storyId: string
  kind: 'core' | 'story' | 'impact' | 'storyboard' | 'prompt'
  version: number
  source: 'user' | 'ai' | 'restore'
  content: unknown
  createdAt: string
}

export interface AiGenerationRecord {
  id: string
  storyId: string
  taskType: StoryAiTask
  providerName: string
  model: string
  promptVersion: string
  success: boolean
  accepted: boolean
  written: boolean
  rawOutput: string
  errorMessage: string
  createdAt: string
}

export interface StoryListItem {
  id: string
  storyNumber: string
  title: string
  entryType: StoryEntryType
  status: StoryStatus
  creationMode: StoryCreationMode
  visibility: StoryVisibility
  summary: string
  brandStage: string
  chapter: string
  campaign: string
  primaryCharacter: string
  coreLocked: boolean
  storyboardConfirmed: boolean
  hasHandoff: boolean
  hasProduct: boolean
  plannedPublishAt: string
  createdAt: string
  updatedAt: string
}

export interface StoryRecord extends StoryListItem {
  coordinates: StoryCoordinates
  core: StoryCore
  coreVersion: number
  storyText: string
  storyVersion: number
  metadata: StoryMetadata
  characters: StoryCharacterReference[]
  impacts: CharacterImpact[]
  productAssociation: ProductAssociation
  checks: StoryCheckItem[]
  storyboard: Storyboard
  handoff: ProductionHandoff | null
  versions: StoryVersion[]
  aiRecords: AiGenerationRecord[]
  readOnly: boolean
}

export interface CreateStoryInput {
  title: string
  entryType: StoryEntryType
  initialIdea?: string
  activityType?: string
  plannedPublishAt?: string
  targetAudience?: string
  desiredEmotion?: string
  characterIds?: string[]
}

export interface SaveStoryInput {
  id: string
  title: string
  status: StoryStatus
  creationMode: StoryCreationMode
  visibility: StoryVisibility
  coordinates: StoryCoordinates
  core: StoryCore
  coreLocked: boolean
  storyText: string
  summary: string
  metadata: StoryMetadata
  characters: Array<Pick<StoryCharacterReference, 'characterId' | 'characterName' | 'assetLevel' | 'storyWeight' | 'isObserver' | 'snapshotSummary'>>
  productAssociation: ProductAssociation
  checks: StoryCheckItem[]
  versionSource?: 'user' | 'ai' | 'restore'
}

export interface SaveCharacterImpactInput extends Omit<CharacterImpact, 'id' | 'createdAt' | 'updatedAt' | 'version'> {
  id?: string
}

export interface SaveStoryboardInput {
  storyId: string
  status: 'drafting' | 'confirmed'
  shots: StoryboardShot[]
  source?: 'user' | 'ai' | 'restore'
}

export interface StoryFilters {
  query?: string
  brandStage?: string
  chapter?: string
  campaign?: string
  character?: string
  assetLevel?: CharacterAssetLevel | ''
  status?: StoryStatus | ''
  storyboard?: 'all' | 'confirmed' | 'unconfirmed'
  handoff?: 'all' | 'yes' | 'no'
  product?: 'all' | 'yes' | 'no'
  createdFrom?: string
  createdTo?: string
  publishFrom?: string
  publishTo?: string
}

export interface StoryAiInput {
  storyId: string
  taskType: StoryAiTask
  instruction?: string
  sendWorld: boolean
  sendCharacterPrivate: boolean
  sendUnpublished: boolean
  sendHistory: boolean
  sendProduct: boolean
}

export interface StoryAiResult {
  title: string
  message: string
  content: string
  questions: string[]
  suggestions: Array<{ id: string; title: string; content: string; rationale: string }>
  checks: StoryCheckItem[]
  core?: Partial<StoryCore>
  impact?: Partial<CharacterImpact>
  shots?: Array<Partial<StoryboardShot>>
}

export interface StoryAiResponse {
  success: boolean
  result?: StoryAiResult
  record: AiGenerationRecord
  repaired: boolean
  preview: string[]
  error?: string
}

export interface StoryTaskRoute {
  taskType: StoryAiTask
  profileId: string
}

export interface PromptTemplateVersion {
  id: string
  taskType: StoryAiTask
  version: number
  content: string
  createdAt: string
}

export interface PromptTemplateRecord {
  taskType: StoryAiTask
  version: number
  content: string
  updatedAt: string
  versions: PromptTemplateVersion[]
}

export interface StoryOverview {
  total: number
  active: number
  archived: number
  storyboardConfirmed: number
  inProduction: number
  charactersWithGrowth: number
}

export interface NarrativeApi {
  overview: () => Promise<StoryOverview>
  list: (filters?: StoryFilters) => Promise<StoryListItem[]>
  get: (id: string) => Promise<StoryRecord>
  create: (input: CreateStoryInput) => Promise<StoryRecord>
  save: (input: SaveStoryInput) => Promise<StoryRecord>
  delete: (id: string) => Promise<void>
  saveImpact: (input: SaveCharacterImpactInput) => Promise<StoryRecord>
  saveStoryboard: (input: SaveStoryboardInput) => Promise<StoryRecord>
  generateHandoff: (storyId: string) => Promise<StoryRecord>
  restoreVersion: (storyId: string, versionId: string) => Promise<StoryRecord>
  copyVersion: (storyId: string, versionId: string) => Promise<StoryRecord>
  export: (storyId: string, format: 'markdown' | 'json' | 'html') => Promise<{ canceled: boolean; filePath?: string }>
  runAi: (input: StoryAiInput) => Promise<StoryAiResponse>
  setAiDecision: (recordId: string, accepted: boolean, written: boolean) => Promise<void>
  routes: () => Promise<StoryTaskRoute[]>
  saveRoute: (route: StoryTaskRoute) => Promise<void>
  prompts: () => Promise<PromptTemplateRecord[]>
  savePrompt: (taskType: StoryAiTask, content: string) => Promise<PromptTemplateRecord>
}

export interface NarrativeBootstrap {
  stories: StoryListItem[]
  characters: CharacterListItem[]
  profiles: ApiProfilePublic[]
}
