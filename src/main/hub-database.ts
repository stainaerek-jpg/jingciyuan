import { createHash, randomUUID } from 'node:crypto'
import { backup, DatabaseSync } from 'node:sqlite'
import type {
  HubAssetDetail,
  HubAssetFile,
  HubAssetFilters,
  HubAssetSummary,
  HubAssetUpdate,
  HubAssetVersion,
  HubBackupRecord,
  HubCharacterSummary,
  HubDashboard,
  HubImportItemResult,
  HubImportMode,
  HubMigrationPreview,
  HubSearchRequest,
  HubSettings
} from '../shared/hub-types'
import type { CharacterListItem, CharacterRecord } from '../shared/types'

const HUB_SCHEMA_VERSION = 1

function now(): string {
  return new Date().toISOString()
}

function json<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback
  try { return JSON.parse(value) as T } catch { return fallback }
}

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, child]) => `${JSON.stringify(key)}:${stable(child)}`).join(',')}}`
  }
  return JSON.stringify(value)
}

interface AssetRow {
  id: string
  asset_no: string
  asset_type: 'image' | 'character' | 'document' | 'other'
  title: string
  description: string
  category: string
  status: 'inbox' | 'confirmed' | 'rework' | 'archived' | 'duplicate'
  source: string
  prompt: string
  notes: string
  rating: number
  best_version_id: string | null
  deleted_at: string | null
  created_at: string
  updated_at: string
  version_count?: number
  preview_file_id?: string | null
}

interface VersionRow {
  id: string
  asset_id: string
  version_number: number
  parent_version_id: string | null
  label: string
  notes: string
  content_hash: string
  is_best: number
  created_at: string
}

interface FileRow {
  id: string
  asset_id: string
  version_id: string
  role: 'original' | 'thumbnail' | 'preview'
  managed_mode: HubImportMode
  relative_path: string | null
  absolute_path: string | null
  filename: string
  mime_type: string
  byte_size: number
  width: number
  height: number
  sha256: string
  perceptual_hash: string | null
}

export interface CreateAssetInput {
  title: string
  category: string
  source: string
  status?: AssetRow['status']
  managedMode: HubImportMode
  original: Omit<HubAssetFile, 'id' | 'assetId' | 'versionId' | 'managedMode'>
  thumbnail?: Omit<HubAssetFile, 'id' | 'assetId' | 'versionId' | 'managedMode'>
  preview?: Omit<HubAssetFile, 'id' | 'assetId' | 'versionId' | 'managedMode'>
  similar?: Array<{ assetId: string; similarity: number }>
}

export class HubDatabase {
  private readonly db: DatabaseSync

  constructor(readonly path: string) {
    this.db = new DatabaseSync(path, { timeout: 5000 })
    try {
      this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
      this.migrate()
    } catch (error) {
      this.db.close()
      throw error
    }
  }

  close(): void { this.db.close() }

  private transaction<T>(action: () => T): T {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const value = action()
      this.db.exec('COMMIT')
      return value
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }

  private migrate(): void {
    this.transaction(() => {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS brands (
          id TEXT PRIMARY KEY, name_zh TEXT NOT NULL, name_en TEXT NOT NULL,
          short_code TEXT NOT NULL, is_default INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL, updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS id_sequences (
          sequence_key TEXT PRIMARY KEY, next_value INTEGER NOT NULL CHECK(next_value > 0)
        );
        CREATE TABLE IF NOT EXISTS assets (
          id TEXT PRIMARY KEY, asset_no TEXT NOT NULL UNIQUE, brand_id TEXT NOT NULL,
          asset_type TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
          category TEXT NOT NULL DEFAULT '未分类', status TEXT NOT NULL DEFAULT 'inbox',
          source TEXT NOT NULL DEFAULT '', prompt TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
          rating INTEGER NOT NULL DEFAULT 0 CHECK(rating BETWEEN 0 AND 5), best_version_id TEXT,
          deleted_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
          FOREIGN KEY (brand_id) REFERENCES brands(id)
        );
        CREATE TABLE IF NOT EXISTS asset_versions (
          id TEXT PRIMARY KEY, asset_id TEXT NOT NULL, version_number INTEGER NOT NULL,
          parent_version_id TEXT, label TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
          content_hash TEXT NOT NULL, is_best INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          UNIQUE(asset_id, version_number), UNIQUE(asset_id, content_hash),
          FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
          FOREIGN KEY (parent_version_id) REFERENCES asset_versions(id)
        );
        CREATE TABLE IF NOT EXISTS asset_files (
          id TEXT PRIMARY KEY, asset_id TEXT NOT NULL, version_id TEXT NOT NULL,
          role TEXT NOT NULL, managed_mode TEXT NOT NULL,
          relative_path TEXT, absolute_path TEXT, filename TEXT NOT NULL, mime_type TEXT NOT NULL,
          byte_size INTEGER NOT NULL, width INTEGER NOT NULL DEFAULT 0, height INTEGER NOT NULL DEFAULT 0,
          sha256 TEXT NOT NULL, perceptual_hash TEXT, created_at TEXT NOT NULL,
          UNIQUE(version_id, role),
          FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
          FOREIGN KEY (version_id) REFERENCES asset_versions(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS asset_relations (
          id TEXT PRIMARY KEY, asset_id TEXT NOT NULL, related_asset_id TEXT NOT NULL,
          relation_type TEXT NOT NULL, similarity REAL, created_at TEXT NOT NULL,
          UNIQUE(asset_id, related_asset_id, relation_type),
          FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
          FOREIGN KEY (related_asset_id) REFERENCES assets(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS tags (
          id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS asset_tags (
          asset_id TEXT NOT NULL, tag_id TEXT NOT NULL, PRIMARY KEY(asset_id, tag_id),
          FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
          FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS character_assets (
          character_id TEXT NOT NULL, asset_id TEXT NOT NULL, relation_type TEXT NOT NULL DEFAULT 'reference',
          created_at TEXT NOT NULL, PRIMARY KEY(character_id, asset_id, relation_type),
          FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE,
          FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS character_versions (
          id TEXT PRIMARY KEY, character_id TEXT NOT NULL, public_id TEXT NOT NULL,
          version_number INTEGER NOT NULL, parent_version_id TEXT, content_hash TEXT NOT NULL,
          snapshot_json TEXT NOT NULL, source_tool TEXT NOT NULL, created_at TEXT NOT NULL,
          UNIQUE(character_id, version_number), UNIQUE(character_id, content_hash),
          FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE,
          FOREIGN KEY (parent_version_id) REFERENCES character_versions(id)
        );
        CREATE TABLE IF NOT EXISTS asset_entity_links (
          id TEXT PRIMARY KEY, asset_id TEXT NOT NULL, entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL,
          UNIQUE(asset_id, entity_type, entity_id),
          FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS import_jobs (
          id TEXT PRIMARY KEY, mode TEXT NOT NULL, status TEXT NOT NULL,
          roots_json TEXT NOT NULL DEFAULT '[]', total_count INTEGER NOT NULL DEFAULT 0,
          success_count INTEGER NOT NULL DEFAULT 0, duplicate_count INTEGER NOT NULL DEFAULT 0,
          failed_count INTEGER NOT NULL DEFAULT 0, warning_count INTEGER NOT NULL DEFAULT 0,
          started_at TEXT NOT NULL, completed_at TEXT
        );
        CREATE TABLE IF NOT EXISTS import_items (
          id TEXT PRIMARY KEY, job_id TEXT NOT NULL, source_path TEXT NOT NULL,
          status TEXT NOT NULL, asset_id TEXT, duplicate_asset_id TEXT, message TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL, FOREIGN KEY (job_id) REFERENCES import_jobs(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS operation_logs (
          id TEXT PRIMARY KEY, operation_type TEXT NOT NULL, entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL DEFAULT '', details_json TEXT NOT NULL DEFAULT '{}',
          level TEXT NOT NULL DEFAULT 'info', created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS hub_settings (
          setting_key TEXT PRIMARY KEY, value_json TEXT NOT NULL, updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_assets_status ON assets(status, updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_assets_category ON assets(category);
        CREATE INDEX IF NOT EXISTS idx_asset_files_sha ON asset_files(sha256);
        CREATE INDEX IF NOT EXISTS idx_asset_files_phash ON asset_files(perceptual_hash);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_asset_versions_best ON asset_versions(asset_id) WHERE is_best = 1;
        CREATE INDEX IF NOT EXISTS idx_entity_links_lookup ON asset_entity_links(entity_type, entity_id);
        CREATE INDEX IF NOT EXISTS idx_operation_logs_created ON operation_logs(created_at DESC);
      `)

      const stamp = now()
      this.db.prepare(`INSERT INTO brands (id, name_zh, name_en, short_code, is_default, created_at, updated_at)
        VALUES ('yuguangli', '余光里', 'Yuguangli', 'YGL', 1, ?, ?)
        ON CONFLICT(id) DO UPDATE SET name_zh=excluded.name_zh, name_en=excluded.name_en,
          short_code=excluded.short_code, is_default=1, updated_at=excluded.updated_at`).run(stamp, stamp)
      this.db.prepare("INSERT OR IGNORE INTO id_sequences (sequence_key, next_value) VALUES ('asset', 1), ('character', 1)").run()

      const columns = this.db.prepare("PRAGMA table_info('characters')").all() as unknown as Array<{ name: string }>
      if (!columns.some((column) => column.name === 'public_id')) {
        this.db.exec('ALTER TABLE characters ADD COLUMN public_id TEXT')
      }
      this.db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_characters_public_id ON characters(public_id) WHERE public_id IS NOT NULL')
      const pending = this.db.prepare('SELECT id FROM characters WHERE public_id IS NULL ORDER BY created_at, id').all() as unknown as Array<{ id: string }>
      const update = this.db.prepare('UPDATE characters SET public_id = ? WHERE id = ?')
      for (const row of pending) update.run(this.nextNumber('character', 'CHR'), row.id)
      this.setSetting('schema_version', HUB_SCHEMA_VERSION)
    })
  }

  private nextNumber(key: 'asset' | 'character', prefix: 'AST' | 'CHR'): string {
    const row = this.db.prepare('SELECT next_value FROM id_sequences WHERE sequence_key = ?').get(key) as { next_value: number }
    this.db.prepare('UPDATE id_sequences SET next_value = ? WHERE sequence_key = ?').run(row.next_value + 1, key)
    return `${prefix}${String(row.next_value).padStart(6, '0')}`
  }

  private setSetting(key: string, value: unknown): void {
    this.db.prepare(`INSERT INTO hub_settings (setting_key, value_json, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(setting_key) DO UPDATE SET value_json=excluded.value_json, updated_at=excluded.updated_at`)
      .run(key, JSON.stringify(value), now())
  }

  getSetting<T>(key: string, fallback: T): T {
    const row = this.db.prepare('SELECT value_json FROM hub_settings WHERE setting_key = ?').get(key) as { value_json: string } | undefined
    return json(row?.value_json, fallback)
  }

  updateSettings(input: Partial<HubSettings>): void {
    this.transaction(() => {
      if (input.inboxSources) this.setSetting('inbox_sources', input.inboxSources)
      if (input.defaultImportMode) this.setSetting('default_import_mode', input.defaultImportMode)
      if (typeof input.similarityThreshold === 'number') this.setSetting('similarity_threshold', input.similarityThreshold)
      this.log('settings_update', 'settings', '', input)
    })
  }

  dashboard(): HubDashboard {
    const count = (where = 'deleted_at IS NULL'): number => Number((this.db.prepare(`SELECT COUNT(*) AS count FROM assets WHERE ${where}`).get() as { count: number }).count)
    const characters = Number((this.db.prepare('SELECT COUNT(*) AS count FROM characters').get() as { count: number }).count)
    const categories = this.db.prepare(`SELECT category AS name, COUNT(*) AS count FROM assets WHERE deleted_at IS NULL GROUP BY category ORDER BY count DESC, name`).all() as unknown as Array<{ name: string; count: number }>
    return {
      assets: count(), images: count("deleted_at IS NULL AND asset_type='image'"), characters,
      inbox: count("deleted_at IS NULL AND status='inbox'"), confirmed: count("deleted_at IS NULL AND status='confirmed'"),
      rework: count("deleted_at IS NULL AND status='rework'"),
      recentAdded: this.listAssets({ limit: 6 }),
      recentModified: this.listAssets({ limit: 6 }), categories
    }
  }

  assetProgress(ids: string[]): { total: number; found: number; confirmed: number; percent: number } {
    const unique = [...new Set(ids.filter(Boolean))]
    if (!unique.length) return { total: 0, found: 0, confirmed: 0, percent: 0 }
    const placeholders = unique.map(() => '?').join(',')
    const rows = this.db.prepare(`SELECT id,status FROM assets WHERE deleted_at IS NULL AND id IN (${placeholders})`).all(...unique) as unknown as Array<{ id: string; status: string }>
    const confirmed = rows.filter((row) => row.status === 'confirmed').length
    return { total: unique.length, found: rows.length, confirmed, percent: Math.round(confirmed / unique.length * 100) }
  }

  listAssets(filters: HubAssetFilters = {}): HubAssetSummary[] {
    const clauses = ['a.deleted_at IS NULL']
    const params: Array<string | number> = []
    if (filters.status) { clauses.push('a.status = ?'); params.push(filters.status) }
    if (filters.category) { clauses.push('a.category = ?'); params.push(filters.category) }
    if (filters.type) { clauses.push('a.asset_type = ?'); params.push(filters.type) }
    if (filters.query) {
      clauses.push(`(a.asset_no LIKE ? OR a.title LIKE ? OR a.description LIKE ? OR a.source LIKE ? OR a.prompt LIKE ? OR a.notes LIKE ?
        OR EXISTS (SELECT 1 FROM asset_files f WHERE f.asset_id=a.id AND f.filename LIKE ?)
        OR EXISTS (SELECT 1 FROM asset_entity_links el WHERE el.asset_id=a.id AND (el.entity_id LIKE ? OR el.label LIKE ?)))`)
      const q = `%${filters.query}%`; params.push(q, q, q, q, q, q, q, q, q)
    }
    if (filters.tag) {
      clauses.push('EXISTS (SELECT 1 FROM asset_tags at JOIN tags t ON t.id=at.tag_id WHERE at.asset_id=a.id AND t.name=?)')
      params.push(filters.tag)
    }
    params.push(filters.limit ?? 200)
    const rows = this.db.prepare(`SELECT a.*,
      (SELECT COUNT(*) FROM asset_versions av WHERE av.asset_id=a.id) AS version_count,
      (SELECT af.id FROM asset_files af JOIN asset_versions av2 ON av2.id=af.version_id
        WHERE af.asset_id=a.id AND af.role IN ('thumbnail','preview')
        ORDER BY av2.is_best DESC, CASE af.role WHEN 'thumbnail' THEN 0 ELSE 1 END, av2.version_number DESC LIMIT 1) AS preview_file_id
      FROM assets a WHERE ${clauses.join(' AND ')} ORDER BY a.updated_at DESC LIMIT ?`).all(...params) as unknown as AssetRow[]
    return rows.map((row) => this.mapAsset(row))
  }

  search(request: HubSearchRequest): HubAssetSummary[] {
    const assets = this.listAssets(request)
    if (!request.characterName && !request.sku && !request.from && !request.to) return assets
    return assets.filter((asset) => {
      if (request.sku && !asset.externalRefs.some((ref) => ref.type === 'sku' && ref.value.toLowerCase().includes(request.sku!.toLowerCase()))) return false
      if (request.from && asset.createdAt < request.from) return false
      if (request.to && asset.createdAt > `${request.to}T23:59:59.999Z`) return false
      if (request.characterName) {
        const hit = this.db.prepare(`SELECT 1 FROM character_assets ca JOIN characters c ON c.id=ca.character_id
          WHERE ca.asset_id=? AND c.name LIKE ? LIMIT 1`).get(asset.id, `%${request.characterName}%`)
        if (!hit) return false
      }
      return true
    })
  }

  getAsset(id: string): HubAssetDetail {
    const row = this.db.prepare(`SELECT a.*, (SELECT COUNT(*) FROM asset_versions av WHERE av.asset_id=a.id) AS version_count,
      (SELECT af.id FROM asset_files af JOIN asset_versions av2 ON av2.id=af.version_id WHERE af.asset_id=a.id AND af.role IN ('thumbnail','preview') ORDER BY av2.is_best DESC LIMIT 1) AS preview_file_id
      FROM assets a WHERE a.id=?`).get(id) as AssetRow | undefined
    if (!row || row.deleted_at) throw new Error('找不到该资产，可能已经归档或删除。')
    const versions = this.db.prepare('SELECT * FROM asset_versions WHERE asset_id=? ORDER BY version_number DESC').all(id) as unknown as VersionRow[]
    const relations = this.db.prepare('SELECT id, relation_type, related_asset_id, similarity FROM asset_relations WHERE asset_id=? ORDER BY created_at DESC').all(id) as unknown as Array<{ id: string; relation_type: string; related_asset_id: string; similarity: number | null }>
    const characterRefs = this.db.prepare(`SELECT c.id,c.public_id AS publicId,c.name FROM character_assets ca JOIN characters c ON c.id=ca.character_id WHERE ca.asset_id=? ORDER BY c.name`).all(id) as unknown as Array<{ id: string; publicId: string; name: string }>
    return {
      ...this.mapAsset(row), description: row.description,
      versions: versions.map((version) => this.mapVersion(version)),
      relations: relations.map((relation) => ({ id: relation.id, type: relation.relation_type, relatedAssetId: relation.related_asset_id, similarity: relation.similarity ?? undefined })),
      characterRefs
    }
  }

  private mapAsset(row: AssetRow): HubAssetSummary {
    const tags = this.db.prepare('SELECT t.name FROM tags t JOIN asset_tags at ON at.tag_id=t.id WHERE at.asset_id=? ORDER BY t.name').all(row.id) as unknown as Array<{ name: string }>
    const refs = this.db.prepare('SELECT entity_type, entity_id FROM asset_entity_links WHERE asset_id=? ORDER BY entity_type, entity_id').all(row.id) as unknown as Array<{ entity_type: string; entity_id: string }>
    return {
      id: row.id, assetNo: row.asset_no, title: row.title, assetType: row.asset_type,
      category: row.category, status: row.status, source: row.source, rating: row.rating,
      notes: row.notes, prompt: row.prompt, previewFileId: row.preview_file_id ?? undefined,
      versionCount: Number(row.version_count ?? 0), bestVersionId: row.best_version_id ?? undefined,
      createdAt: row.created_at, updatedAt: row.updated_at,
      tags: tags.map((tag) => tag.name), externalRefs: refs.map((ref) => ({ type: ref.entity_type, value: ref.entity_id }))
    }
  }

  private mapVersion(row: VersionRow): HubAssetVersion {
    const files = this.db.prepare('SELECT * FROM asset_files WHERE version_id=? ORDER BY role').all(row.id) as unknown as FileRow[]
    return {
      id: row.id, assetId: row.asset_id, versionNumber: row.version_number,
      parentVersionId: row.parent_version_id ?? undefined, label: row.label, notes: row.notes,
      contentHash: row.content_hash, isBest: Boolean(row.is_best), createdAt: row.created_at,
      files: files.map((file) => ({
        id: file.id, assetId: file.asset_id, versionId: file.version_id, role: file.role,
        managedMode: file.managed_mode, relativePath: file.relative_path ?? undefined,
        absolutePath: file.absolute_path ?? undefined, filename: file.filename, mimeType: file.mime_type,
        byteSize: file.byte_size, width: file.width, height: file.height,
        sha256: file.sha256, perceptualHash: file.perceptual_hash ?? undefined
      }))
    }
  }

  createAsset(input: CreateAssetInput): HubAssetDetail {
    return this.transaction(() => {
      const stamp = now(); const id = randomUUID(); const versionId = randomUUID()
      const assetNo = this.nextNumber('asset', 'AST')
      this.db.prepare(`INSERT INTO assets (id,asset_no,brand_id,asset_type,title,category,status,source,best_version_id,created_at,updated_at)
        VALUES (?,?,'yuguangli','image',?,?,?,?,?,?,?)`)
        .run(id, assetNo, input.title, input.category || '未分类', input.status ?? 'inbox', input.source, versionId, stamp, stamp)
      this.db.prepare(`INSERT INTO asset_versions (id,asset_id,version_number,content_hash,label,is_best,created_at) VALUES (?,?,1,?,'初始导入',1,?)`)
        .run(versionId, id, input.original.sha256, stamp)
      const insertFile = this.db.prepare(`INSERT INTO asset_files
        (id,asset_id,version_id,role,managed_mode,relative_path,absolute_path,filename,mime_type,byte_size,width,height,sha256,perceptual_hash,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      for (const file of [input.original, input.thumbnail, input.preview].filter(Boolean) as Array<CreateAssetInput['original']>) {
        insertFile.run(randomUUID(), id, versionId, file.role, input.managedMode, file.relativePath ?? null,
          file.absolutePath ?? null, file.filename, file.mimeType, file.byteSize, file.width, file.height,
          file.sha256, file.perceptualHash ?? null, stamp)
      }
      for (const similar of input.similar ?? []) {
        const relationId = randomUUID()
        this.db.prepare(`INSERT OR IGNORE INTO asset_relations (id,asset_id,related_asset_id,relation_type,similarity,created_at) VALUES (?,?,?,'visual_similar',?,?)`)
          .run(relationId, id, similar.assetId, similar.similarity, stamp)
        this.db.prepare(`INSERT OR IGNORE INTO asset_relations (id,asset_id,related_asset_id,relation_type,similarity,created_at) VALUES (?,?,?,'visual_similar',?,?)`)
          .run(randomUUID(), similar.assetId, id, similar.similarity, stamp)
      }
      this.log('asset_import', 'asset', id, { assetNo, mode: input.managedMode, sha256: input.original.sha256, similar: input.similar ?? [] })
      return this.getAsset(id)
    })
  }

  addAssetVersion(assetId: string, input: Pick<CreateAssetInput, 'managedMode' | 'original' | 'thumbnail' | 'preview'>): { asset: HubAssetDetail; duplicate: boolean } {
    const duplicate = this.db.prepare('SELECT id FROM asset_versions WHERE asset_id=? AND content_hash=?').get(assetId, input.original.sha256) as { id: string } | undefined
    if (duplicate) return { asset: this.getAsset(assetId), duplicate: true }
    return this.transaction(() => {
      const latest = this.db.prepare('SELECT id,version_number FROM asset_versions WHERE asset_id=? ORDER BY version_number DESC LIMIT 1').get(assetId) as { id: string; version_number: number } | undefined
      if (!latest) throw new Error('资产缺少初始版本。')
      const stamp = now(); const versionId = randomUUID(); const versionNumber = latest.version_number + 1
      this.db.prepare(`INSERT INTO asset_versions (id,asset_id,version_number,parent_version_id,label,content_hash,is_best,created_at)
        VALUES (?,?,?,?,'追加版本',?,0,?)`).run(versionId, assetId, versionNumber, latest.id, input.original.sha256, stamp)
      const insertFile = this.db.prepare(`INSERT INTO asset_files
        (id,asset_id,version_id,role,managed_mode,relative_path,absolute_path,filename,mime_type,byte_size,width,height,sha256,perceptual_hash,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      for (const file of [input.original, input.thumbnail, input.preview].filter(Boolean) as Array<CreateAssetInput['original']>) {
        insertFile.run(randomUUID(), assetId, versionId, file.role, input.managedMode, file.relativePath ?? null,
          file.absolutePath ?? null, file.filename, file.mimeType, file.byteSize, file.width, file.height,
          file.sha256, file.perceptualHash ?? null, stamp)
      }
      this.db.prepare('UPDATE assets SET updated_at=? WHERE id=?').run(stamp, assetId)
      this.log('asset_version_add', 'asset', assetId, { versionId, versionNumber, sha256: input.original.sha256 })
      return { asset: this.getAsset(assetId), duplicate: false }
    })
  }

  findBySha(sha256: string): { assetId: string; assetNo: string } | undefined {
    return this.db.prepare(`SELECT a.id AS assetId, a.asset_no AS assetNo FROM asset_files f JOIN assets a ON a.id=f.asset_id
      WHERE f.sha256=? AND f.role='original' AND a.deleted_at IS NULL LIMIT 1`).get(sha256) as { assetId: string; assetNo: string } | undefined
  }

  perceptualHashes(): Array<{ assetId: string; hash: string }> {
    return this.db.prepare(`SELECT a.id AS assetId, f.perceptual_hash AS hash FROM asset_files f JOIN assets a ON a.id=f.asset_id
      WHERE f.role='original' AND f.perceptual_hash IS NOT NULL AND a.deleted_at IS NULL`).all() as unknown as Array<{ assetId: string; hash: string }>
  }

  fileById(id: string): HubAssetFile {
    const row = this.db.prepare('SELECT * FROM asset_files WHERE id=?').get(id) as FileRow | undefined
    if (!row) throw new Error('找不到资产文件。')
    return this.mapVersion({ id: row.version_id, asset_id: row.asset_id, version_number: 0, parent_version_id: null, label: '', notes: '', content_hash: '', is_best: 0, created_at: '' }).files.find((file) => file.id === id)!
  }

  updateAsset(input: HubAssetUpdate): HubAssetDetail {
    for (const characterId of input.characterIds ?? []) this.ensureCharacterPublicId(characterId)
    this.transaction(() => {
      const fields: string[] = []; const values: Array<string | number> = []
      const mapping: Array<[keyof HubAssetUpdate, string]> = [['title','title'],['description','description'],['category','category'],['status','status'],['source','source'],['rating','rating'],['notes','notes'],['prompt','prompt']]
      for (const [key, column] of mapping) if (input[key] !== undefined) { fields.push(`${column}=?`); values.push(input[key] as string | number) }
      if (fields.length) { fields.push('updated_at=?'); values.push(now(), input.id); this.db.prepare(`UPDATE assets SET ${fields.join(',')} WHERE id=?`).run(...values) }
      if (input.tags) {
        this.db.prepare('DELETE FROM asset_tags WHERE asset_id=?').run(input.id)
        for (const name of [...new Set(input.tags.map((tag) => tag.trim()).filter(Boolean))]) {
          const id = randomUUID(); this.db.prepare('INSERT OR IGNORE INTO tags (id,name,created_at) VALUES (?,?,?)').run(id, name, now())
          const tag = this.db.prepare('SELECT id FROM tags WHERE name=?').get(name) as { id: string }
          this.db.prepare('INSERT OR IGNORE INTO asset_tags (asset_id,tag_id) VALUES (?,?)').run(input.id, tag.id)
        }
      }
      if (input.skuRefs) {
        this.db.prepare("DELETE FROM asset_entity_links WHERE asset_id=? AND entity_type='sku'").run(input.id)
        for (const sku of [...new Set(input.skuRefs.map((item) => item.trim()).filter(Boolean))]) this.db.prepare(`INSERT INTO asset_entity_links (id,asset_id,entity_type,entity_id,label,created_at) VALUES (?,?,'sku',?,'',?)`).run(randomUUID(), input.id, sku, now())
      }
      if (input.characterIds) {
        this.db.prepare('DELETE FROM character_assets WHERE asset_id=?').run(input.id)
        for (const characterId of [...new Set(input.characterIds)]) {
          this.db.prepare(`INSERT INTO character_assets (character_id,asset_id,relation_type,created_at) VALUES (?,?,'reference',?)`).run(characterId, input.id, now())
        }
      }
      this.log('asset_update', 'asset', input.id, input)
    })
    return this.getAsset(input.id)
  }

  setBestVersion(assetId: string, versionId: string): HubAssetDetail {
    this.transaction(() => {
      const exists = this.db.prepare('SELECT 1 FROM asset_versions WHERE id=? AND asset_id=?').get(versionId, assetId)
      if (!exists) throw new Error('版本不属于该资产。')
      this.db.prepare('UPDATE asset_versions SET is_best=0 WHERE asset_id=?').run(assetId)
      this.db.prepare('UPDATE asset_versions SET is_best=1 WHERE id=?').run(versionId)
      this.db.prepare('UPDATE assets SET best_version_id=?, updated_at=? WHERE id=?').run(versionId, now(), assetId)
      this.log('asset_best_version', 'asset', assetId, { versionId })
    })
    return this.getAsset(assetId)
  }

  softDelete(id: string): void {
    const stamp = now(); this.db.prepare("UPDATE assets SET deleted_at=?, status='archived', updated_at=? WHERE id=?").run(stamp, stamp, id)
    this.log('asset_soft_delete', 'asset', id, {})
  }

  createImportJob(mode: HubImportMode, roots: string[]): string {
    const id = randomUUID(); this.db.prepare(`INSERT INTO import_jobs (id,mode,status,roots_json,started_at) VALUES (?,?,'running',?,?)`).run(id, mode, JSON.stringify(roots), now())
    return id
  }

  completeImportJob(jobId: string, items: HubImportItemResult[]): void {
    this.transaction(() => {
      const insert = this.db.prepare(`INSERT INTO import_items (id,job_id,source_path,status,asset_id,duplicate_asset_id,message,created_at) VALUES (?,?,?,?,?,?,?,?)`)
      for (const item of items) insert.run(randomUUID(), jobId, item.sourcePath, item.status, item.assetId ?? null, item.duplicateAssetId ?? null, item.message, now())
      const count = (status: string): number => items.filter((item) => item.status === status).length
      this.db.prepare(`UPDATE import_jobs SET status='completed',total_count=?,success_count=?,duplicate_count=?,failed_count=?,warning_count=?,completed_at=? WHERE id=?`)
        .run(items.length, count('success'), count('duplicate'), count('failed'), count('warning'), now(), jobId)
      this.log('import_complete', 'import_job', jobId, { items: items.length })
    })
  }

  characterSummaries(characters: CharacterListItem[]): HubCharacterSummary[] {
    return characters.map((character) => {
      const publicId = this.ensureCharacterPublicId(character.id)
      const version = this.db.prepare('SELECT COUNT(*) AS count, MAX(created_at) AS last FROM character_versions WHERE character_id=?').get(character.id) as { count: number; last: string | null }
      return { ...character, publicId, hubVersionCount: Number(version.count), lastHubSavedAt: version.last ?? undefined, completion: character.completedCount === 8 ? 'complete' : 'incomplete' }
    })
  }

  private ensureCharacterPublicId(characterId: string): string {
    const row = this.db.prepare('SELECT public_id FROM characters WHERE id=?').get(characterId) as { public_id: string | null } | undefined
    if (!row) throw new Error('找不到角色。')
    if (row.public_id) return row.public_id
    return this.transaction(() => {
      const publicId = this.nextNumber('character', 'CHR')
      this.db.prepare('UPDATE characters SET public_id=? WHERE id=?').run(publicId, characterId)
      return publicId
    })
  }

  migrationPreview(characters: CharacterListItem[]): HubMigrationPreview {
    const summaries = this.characterSummaries(characters)
    const alreadyImported = summaries.filter((item) => item.hubVersionCount > 0).length
    return { characters: summaries.length, alreadyImported, pending: summaries.length - alreadyImported, incomplete: summaries.filter((item) => item.completion === 'incomplete').length }
  }

  saveCharacterVersion(character: CharacterRecord, sourceTool = 'yuguangli-character-creator'): { status: 'created' | 'duplicate'; publicId: string; versionId: string } {
    const snapshot = stable(character)
    const hash = createHash('sha256').update(snapshot).digest('hex')
    const publicId = this.ensureCharacterPublicId(character.id)
    const duplicate = this.db.prepare('SELECT id FROM character_versions WHERE character_id=? AND content_hash=?').get(character.id, hash) as { id: string } | undefined
    if (duplicate) return { status: 'duplicate', publicId, versionId: duplicate.id }
    return this.transaction(() => {
      const latest = this.db.prepare('SELECT id,version_number FROM character_versions WHERE character_id=? ORDER BY version_number DESC LIMIT 1').get(character.id) as { id: string; version_number: number } | undefined
      const id = randomUUID(); const version = (latest?.version_number ?? 0) + 1
      this.db.prepare(`INSERT INTO character_versions (id,character_id,public_id,version_number,parent_version_id,content_hash,snapshot_json,source_tool,created_at)
        VALUES (?,?,?,?,?,?,?,?,?)`).run(id, character.id, publicId, version, latest?.id ?? null, hash, snapshot, sourceTool, now())
      this.log('character_version_save', 'character', character.id, { publicId, version, hash })
      return { status: 'created' as const, publicId, versionId: id }
    })
  }

  characterAssetRefs(characterId: string): Array<{ assetId: string; assetNo: string; versionId?: string }> {
    return this.db.prepare(`SELECT a.id AS assetId,a.asset_no AS assetNo,a.best_version_id AS versionId FROM character_assets ca JOIN assets a ON a.id=ca.asset_id WHERE ca.character_id=? AND a.deleted_at IS NULL`).all(characterId) as unknown as Array<{ assetId: string; assetNo: string; versionId?: string }>
  }

  log(operationType: string, entityType: string, entityId: string, details: unknown, level = 'info'): void {
    this.db.prepare('INSERT INTO operation_logs (id,operation_type,entity_type,entity_id,details_json,level,created_at) VALUES (?,?,?,?,?,?,?)')
      .run(randomUUID(), operationType, entityType, entityId, JSON.stringify(details), level, now())
  }

  async backupTo(path: string): Promise<number> { return backup(this.db, path) }

  integrity(): string { return (this.db.prepare('PRAGMA integrity_check').get() as { integrity_check: string }).integrity_check }

  schemaVersion(): number { return this.getSetting('schema_version', 0) }

  registerBackup(record: HubBackupRecord): void { this.log('backup_create', 'backup', record.id, record) }
}
