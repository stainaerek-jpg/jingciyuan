import type { CharacterListItem, CharacterRecord } from './types'

export type HubAssetStatus = 'inbox' | 'confirmed' | 'rework' | 'archived' | 'duplicate'
export type HubImportMode = 'copy' | 'move' | 'index'
export type HubAssetType = 'image' | 'character' | 'document' | 'other'

export interface HubDashboard {
  assets: number
  images: number
  characters: number
  inbox: number
  confirmed: number
  rework: number
  recentAdded: HubAssetSummary[]
  recentModified: HubAssetSummary[]
  categories: Array<{ name: string; count: number }>
}

export interface HubAssetSummary {
  id: string
  assetNo: string
  title: string
  assetType: HubAssetType
  category: string
  status: HubAssetStatus
  source: string
  rating: number
  notes: string
  prompt: string
  previewFileId?: string
  versionCount: number
  bestVersionId?: string
  createdAt: string
  updatedAt: string
  tags: string[]
  externalRefs: Array<{ type: string; value: string }>
}

export interface HubAssetVersion {
  id: string
  assetId: string
  versionNumber: number
  parentVersionId?: string
  label: string
  notes: string
  contentHash: string
  isBest: boolean
  createdAt: string
  files: HubAssetFile[]
}

export interface HubAssetFile {
  id: string
  assetId: string
  versionId: string
  role: 'original' | 'thumbnail' | 'preview'
  managedMode: HubImportMode
  relativePath?: string
  absolutePath?: string
  filename: string
  mimeType: string
  byteSize: number
  width: number
  height: number
  sha256: string
  perceptualHash?: string
}

export interface HubAssetDetail extends HubAssetSummary {
  description: string
  versions: HubAssetVersion[]
  relations: Array<{ id: string; type: string; relatedAssetId: string; similarity?: number }>
  characterRefs: Array<{ id: string; publicId: string; name: string }>
}

export interface HubAssetFilters {
  query?: string
  status?: HubAssetStatus | ''
  category?: string
  type?: HubAssetType | ''
  tag?: string
  limit?: number
}

export interface HubAssetUpdate {
  id: string
  title?: string
  description?: string
  category?: string
  status?: HubAssetStatus
  source?: string
  rating?: number
  notes?: string
  prompt?: string
  tags?: string[]
  skuRefs?: string[]
  characterIds?: string[]
}

export interface HubInboxSource {
  path: string
  enabled: boolean
}

export interface HubScanItem {
  path: string
  filename: string
  extension: string
  byteSize: number
  modifiedAt: string
}

export interface HubScanResult {
  roots: string[]
  items: HubScanItem[]
  skippedSymlinks: number
  skippedStorage: number
  warnings: string[]
}

export interface HubImportRequest {
  paths: string[]
  mode: HubImportMode
  category?: string
  source?: string
}

export interface HubImportItemResult {
  sourcePath: string
  status: 'success' | 'duplicate' | 'failed' | 'warning'
  assetId?: string
  assetNo?: string
  duplicateAssetId?: string
  message: string
}

export interface HubImportResult {
  jobId: string
  success: number
  duplicate: number
  failed: number
  warning: number
  items: HubImportItemResult[]
}

export interface HubSearchRequest extends HubAssetFilters {
  characterName?: string
  sku?: string
  from?: string
  to?: string
}

export interface HubCharacterSummary extends CharacterListItem {
  publicId: string
  hubVersionCount: number
  lastHubSavedAt?: string
  completion: 'complete' | 'incomplete'
}

export interface HubCharacterEnvelope {
  schemaVersion: '1.0'
  brandId: 'yuguangli'
  sourceTool: string
  exportedAt: string
  character: CharacterRecord
  assetReferences: Array<{ assetId: string; assetNo: string; versionId?: string }>
}

export interface HubMigrationPreview {
  characters: number
  alreadyImported: number
  pending: number
  incomplete: number
}

export interface HubMigrationResult {
  success: number
  failed: number
  skipped: number
  duplicate: number
  items: Array<{ characterId?: string; name: string; status: string; message: string }>
}

export interface HubBackupRecord {
  id: string
  databasePath: string
  manifestPath: string
  createdAt: string
  byteSize: number
  integrity: string
  knowledgePath?: string
  knowledgeFiles?: number
}

export interface HubSettings {
  storageRoot: string
  inboxSources: HubInboxSource[]
  defaultImportMode: HubImportMode
  similarityThreshold: number
  schemaVersion: number
}

export interface HubApi {
  dashboard: {
    get: () => Promise<HubDashboard>
  }
  inbox: {
    sources: () => Promise<HubInboxSource[]>
    chooseDirectories: () => Promise<string[]>
    saveSources: (sources: HubInboxSource[]) => Promise<HubInboxSource[]>
    scan: (paths?: string[]) => Promise<HubScanResult>
    chooseFiles: () => Promise<string[]>
    importFiles: (request: HubImportRequest) => Promise<HubImportResult>
  }
  assets: {
    list: (filters?: HubAssetFilters) => Promise<HubAssetSummary[]>
    get: (id: string) => Promise<HubAssetDetail>
    update: (input: HubAssetUpdate) => Promise<HubAssetDetail>
    softDelete: (id: string) => Promise<void>
    setBestVersion: (assetId: string, versionId: string) => Promise<HubAssetDetail>
    addVersion: (assetId: string) => Promise<{ canceled: boolean; asset?: HubAssetDetail; duplicate?: boolean }>
    previewDataUrl: (fileId: string) => Promise<string>
  }
  search: {
    query: (request: HubSearchRequest) => Promise<HubAssetSummary[]>
  }
  characters: {
    list: () => Promise<HubCharacterSummary[]>
    save: (id: string) => Promise<{ status: 'created' | 'duplicate'; publicId: string; versionId: string }>
    exportJson: (id: string) => Promise<{ canceled: boolean; filePath?: string }>
    importJson: () => Promise<HubMigrationResult>
  }
  migrations: {
    preview: () => Promise<HubMigrationPreview>
    run: () => Promise<HubMigrationResult>
  }
  backups: {
    list: () => Promise<HubBackupRecord[]>
    create: () => Promise<HubBackupRecord>
    restore: (id: string) => Promise<{ restored: boolean; safetyBackupId: string }>
  }
  settings: {
    get: () => Promise<HubSettings>
    update: (settings: Partial<HubSettings>) => Promise<HubSettings>
    revealStorage: () => Promise<void>
  }
}
