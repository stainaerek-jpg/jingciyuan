export const STAGE_IDS = [
  'seed',
  'positioning',
  'spirit',
  'contradiction',
  'appearance',
  'glasses',
  'expression',
  'generation'
] as const

export type StageId = (typeof STAGE_IDS)[number]
export type StageStatus = 'not_started' | 'in_progress' | 'waiting_confirmation' | 'completed' | 'affected'
export type EntryType = 'blank' | 'sentence' | 'spirit' | 'visual' | 'copy'
export type MaturityStatus = 'seed' | 'forming' | 'testable' | 'complete'
export type AnswerValue = string | number | boolean | string[] | null
export type AnswerMap = Record<string, AnswerValue>

export interface ConflictItem {
  id: string
  severity: 'info' | 'warning' | 'critical'
  title: string
  description: string
  stageIds: StageId[]
  suggestion: string
  resolved?: boolean
}

export interface InspirationItem {
  id: string
  title: string
  content: string
  createdAt: string
  source: 'user' | 'ai'
}

export interface AiSuggestion {
  id: string
  title: string
  content: string
  tags: string[]
}

export interface AiStructuredResult {
  title: string
  message: string
  questions: string[]
  suggestions: AiSuggestion[]
  summary?: string
  conflicts: ConflictItem[]
  roleplay?: {
    line: string
    action: string
    rationale: string
  }
}

export interface StageRecord {
  characterId: string
  stageId: StageId
  status: StageStatus
  version: number
  answers: AnswerMap
  aiAnalysis: AiStructuredResult | null
  aiCandidates: AiSuggestion[]
  confirmed: AnswerMap
  summary: string
  conflicts: ConflictItem[]
  inspirations: InspirationItem[]
  updatedAt: string
}

export interface CharacterListItem {
  id: string
  name: string
  entryType: EntryType
  currentStage: StageId
  currentStageIndex: number
  maturity: MaturityStatus
  summary: string
  completedCount: number
  conflictCount: number
  createdAt: string
  updatedAt: string
}

export interface CharacterRecord extends CharacterListItem {
  stages: StageRecord[]
}

export interface CreateCharacterInput {
  name: string
  entryType: EntryType
  seedText?: string
  spiritTheme?: string
  visualKeywords?: string
  imagePath?: string
  sourceCharacterId?: string
}

export interface SaveStageInput {
  characterId: string
  stageId: StageId
  answers: AnswerMap
  confirmed: AnswerMap
  summary: string
  status: StageStatus
  conflicts?: ConflictItem[]
  inspirations?: InspirationItem[]
}

export interface ApiProfilePublic {
  id: string
  providerName: string
  baseUrl: string
  keyMask: string
  hasKey: boolean
  model: string
  timeoutMs: number
  maxTokens: number
  temperature: number
  streamEnabled: boolean
  customHeaders: Record<string, string>
  systemPromptVersion: string
  enabled: boolean
  isDefault: boolean
  lastTestStatus: 'untested' | 'success' | 'failed'
  lastTestMessage: string
  updatedAt: string
}

export interface SaveApiProfileInput {
  id?: string
  providerName: string
  baseUrl: string
  apiKey?: string
  model: string
  timeoutMs: number
  maxTokens: number
  temperature: number
  streamEnabled: boolean
  customHeaders: Record<string, string>
  systemPromptVersion: string
  enabled: boolean
  isDefault: boolean
}

export type AiAction = 'followup' | 'directions' | 'suggest' | 'summarize' | 'conflict' | 'roleplay'

export interface AiAssistInput {
  characterId: string
  stageId: StageId
  action: AiAction
  focus?: string
}

export interface AiAssistResponse {
  mode: 'ai' | 'basic'
  result: AiStructuredResult
  fallbackReason?: string
}

export interface AppSnapshot {
  version: string
  databasePath: string
  encryptionAvailable: boolean
}

export interface YuguangliApi {
  app: {
    snapshot: () => Promise<AppSnapshot>
  }
  characters: {
    list: () => Promise<CharacterListItem[]>
    get: (id: string) => Promise<CharacterRecord>
    create: (input: CreateCharacterInput) => Promise<CharacterRecord>
    duplicate: (id: string) => Promise<CharacterRecord>
    delete: (id: string) => Promise<void>
    rename: (id: string, name: string) => Promise<CharacterRecord>
    saveStage: (input: SaveStageInput) => Promise<CharacterRecord>
    export: (id: string, format: 'markdown' | 'json') => Promise<{ canceled: boolean; filePath?: string }>
  }
  settings: {
    list: () => Promise<ApiProfilePublic[]>
    save: (input: SaveApiProfileInput) => Promise<ApiProfilePublic>
    delete: (id: string) => Promise<void>
    test: (id: string) => Promise<{ success: boolean; message: string }>
  }
  ai: {
    assist: (input: AiAssistInput) => Promise<AiAssistResponse>
  }
  narrative: import('./story-types').NarrativeApi
  hub: import('./hub-types').HubApi
  brandOs: import('./brand-os-types').BrandOsApi
  vos: import('./vos-types').VosApi
}

/** @deprecated 仅为已发布版本的 preload 兼容层保留。 */
export type JingciyuanApi = YuguangliApi
