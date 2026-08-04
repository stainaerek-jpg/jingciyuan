import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { STAGES, stageIndex } from '../shared/stages'
import type {
  ApiProfilePublic,
  CharacterListItem,
  CharacterRecord,
  ConflictItem,
  CreateCharacterInput,
  EntryType,
  MaturityStatus,
  SaveApiProfileInput,
  SaveStageInput,
  StageId,
  StageRecord,
  StageStatus
} from '../shared/types'

interface CharacterRow {
  id: string
  name: string
  entry_type: EntryType
  current_stage: StageId
  created_at: string
  updated_at: string
}

interface StageRow {
  character_id: string
  stage_id: StageId
  status: StageStatus
  version: number
  answers_json: string
  ai_analysis_json: string | null
  ai_candidates_json: string
  confirmed_json: string
  summary: string
  conflicts_json: string
  inspirations_json: string
  updated_at: string
}

interface ApiProfileRow {
  id: string
  provider_name: string
  base_url: string
  encrypted_api_key: string
  key_suffix: string
  model: string
  timeout_ms: number
  max_tokens: number
  temperature: number
  stream_enabled: number
  custom_headers_json: string
  system_prompt_version: string
  enabled: number
  is_default: number
  last_test_status: 'untested' | 'success' | 'failed'
  last_test_message: string
  created_at: string
  updated_at: string
}

function now(): string {
  return new Date().toISOString()
}

function parseJson<T>(value: string | null, fallback: T): T {
  if (!value) return fallback
  try {
    return JSON.parse(value) as T
  } catch {
    return fallback
  }
}

function hasContent(value: Record<string, unknown>): boolean {
  return Object.values(value).some((item) => Array.isArray(item) ? item.length > 0 : item !== '' && item !== null && item !== undefined)
}

function maturityFor(completedCount: number): MaturityStatus {
  if (completedCount === 0) return 'seed'
  if (completedCount < 4) return 'forming'
  if (completedCount < STAGES.length) return 'testable'
  return 'complete'
}

export class AppDatabase {
  private readonly db: DatabaseSync

  constructor(readonly path: string) {
    this.db = new DatabaseSync(path, { timeout: 5000 })
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
    this.migrate()
  }

  close(): void {
    this.db.close()
  }

  private transact(action: () => void): void {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      action()
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS characters (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        entry_type TEXT NOT NULL,
        current_stage TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS character_stages (
        character_id TEXT NOT NULL,
        stage_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'not_started',
        version INTEGER NOT NULL DEFAULT 1,
        answers_json TEXT NOT NULL DEFAULT '{}',
        ai_analysis_json TEXT,
        ai_candidates_json TEXT NOT NULL DEFAULT '[]',
        confirmed_json TEXT NOT NULL DEFAULT '{}',
        summary TEXT NOT NULL DEFAULT '',
        conflicts_json TEXT NOT NULL DEFAULT '[]',
        inspirations_json TEXT NOT NULL DEFAULT '[]',
        updated_at TEXT NOT NULL,
        PRIMARY KEY (character_id, stage_id),
        FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS api_profiles (
        id TEXT PRIMARY KEY,
        provider_name TEXT NOT NULL,
        base_url TEXT NOT NULL,
        encrypted_api_key TEXT NOT NULL DEFAULT '',
        key_suffix TEXT NOT NULL DEFAULT '',
        model TEXT NOT NULL,
        timeout_ms INTEGER NOT NULL DEFAULT 30000,
        max_tokens INTEGER NOT NULL DEFAULT 1200,
        temperature REAL NOT NULL DEFAULT 0.7,
        enabled INTEGER NOT NULL DEFAULT 1,
        is_default INTEGER NOT NULL DEFAULT 0,
        last_test_status TEXT NOT NULL DEFAULT 'untested',
        last_test_message TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_characters_updated ON characters(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_stages_character ON character_stages(character_id);
    `)
    const columns = this.db.prepare("PRAGMA table_info('api_profiles')").all() as unknown as Array<{ name: string }>
    if (!columns.some((column) => column.name === 'stream_enabled')) {
      this.db.exec("ALTER TABLE api_profiles ADD COLUMN stream_enabled INTEGER NOT NULL DEFAULT 0")
    }
    if (!columns.some((column) => column.name === 'custom_headers_json')) {
      this.db.exec("ALTER TABLE api_profiles ADD COLUMN custom_headers_json TEXT NOT NULL DEFAULT '{}'")
    }
    if (!columns.some((column) => column.name === 'system_prompt_version')) {
      this.db.exec("ALTER TABLE api_profiles ADD COLUMN system_prompt_version TEXT NOT NULL DEFAULT 'v1'")
    }
  }

  createCharacter(input: CreateCharacterInput): CharacterRecord {
    if (input.entryType === 'copy' && input.sourceCharacterId) {
      return this.duplicateCharacter(input.sourceCharacterId, input.name)
    }

    const id = randomUUID()
    const timestamp = now()
    const initial: Record<string, Record<string, unknown>> = {}
    if (input.seedText) initial.seed = { origin: input.seedText }
    if (input.spiritTheme) initial.spirit = { protect: input.spiritTheme }
    if (input.visualKeywords || input.imagePath) {
      initial.appearance = {
        faceMood: input.visualKeywords ? input.visualKeywords.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean) : [],
        visualReferencePath: input.imagePath ?? ''
      }
    }

    this.transact(() => {
      this.db.prepare(`INSERT INTO characters (id, name, entry_type, current_stage, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)`)
        .run(id, input.name.trim(), input.entryType, 'seed', timestamp, timestamp)
      const insertStage = this.db.prepare(`INSERT INTO character_stages
        (character_id, stage_id, status, version, answers_json, confirmed_json, updated_at)
        VALUES (?, ?, ?, 1, ?, '{}', ?)`)
      for (const stage of STAGES) {
        const answers = initial[stage.id] ?? {}
        const status: StageStatus = hasContent(answers) ? 'in_progress' : 'not_started'
        insertStage.run(id, stage.id, status, JSON.stringify(answers), timestamp)
      }
    })
    return this.getCharacter(id)
  }

  duplicateCharacter(sourceId: string, requestedName?: string): CharacterRecord {
    const source = this.getCharacter(sourceId)
    const id = randomUUID()
    const timestamp = now()
    const name = requestedName?.trim() || `${source.name} 副本`
    this.transact(() => {
      this.db.prepare(`INSERT INTO characters (id, name, entry_type, current_stage, created_at, updated_at)
        VALUES (?, ?, 'copy', ?, ?, ?)`)
        .run(id, name, source.currentStage, timestamp, timestamp)
      const insert = this.db.prepare(`INSERT INTO character_stages
        (character_id, stage_id, status, version, answers_json, ai_analysis_json, ai_candidates_json,
         confirmed_json, summary, conflicts_json, inspirations_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      for (const stage of source.stages) {
        insert.run(
          id, stage.stageId, stage.status, stage.version, JSON.stringify(stage.answers),
          stage.aiAnalysis ? JSON.stringify(stage.aiAnalysis) : null, JSON.stringify(stage.aiCandidates),
          JSON.stringify(stage.confirmed), stage.summary, JSON.stringify(stage.conflicts),
          JSON.stringify(stage.inspirations), timestamp
        )
      }
    })
    return this.getCharacter(id)
  }

  listCharacters(): CharacterListItem[] {
    const rows = this.db.prepare('SELECT * FROM characters ORDER BY updated_at DESC').all() as unknown as CharacterRow[]
    return rows.map((row) => this.toCharacter(row, false))
  }

  getCharacter(id: string): CharacterRecord {
    const row = this.db.prepare('SELECT * FROM characters WHERE id = ?').get(id) as CharacterRow | undefined
    if (!row) throw new Error('找不到该角色，可能已经被删除。')
    return this.toCharacter(row, true) as CharacterRecord
  }

  private toCharacter(row: CharacterRow, includeStages: boolean): CharacterListItem | CharacterRecord {
    const stageRows = this.db.prepare('SELECT * FROM character_stages WHERE character_id = ?').all(row.id) as unknown as StageRow[]
    const stages = STAGES.map((definition) => {
      const stageRow = stageRows.find((item) => item.stage_id === definition.id)
      if (!stageRow) throw new Error(`角色数据缺少阶段：${definition.title}`)
      return this.mapStage(stageRow)
    })
    const completedCount = stages.filter((stage) => stage.status === 'completed').length
    const conflicts = stages.flatMap((stage) => stage.conflicts).filter((item) => !item.resolved)
    const latestSummary = [...stages].reverse().find((stage) => stage.summary.trim())?.summary ?? '尚未形成角色摘要。'
    const base: CharacterListItem = {
      id: row.id,
      name: row.name,
      entryType: row.entry_type,
      currentStage: row.current_stage,
      currentStageIndex: stageIndex(row.current_stage),
      maturity: maturityFor(completedCount),
      summary: latestSummary,
      completedCount,
      conflictCount: conflicts.length,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }
    return includeStages ? { ...base, stages } : base
  }

  private mapStage(row: StageRow): StageRecord {
    return {
      characterId: row.character_id,
      stageId: row.stage_id,
      status: row.status,
      version: row.version,
      answers: parseJson(row.answers_json, {}),
      aiAnalysis: parseJson(row.ai_analysis_json, null),
      aiCandidates: parseJson(row.ai_candidates_json, []),
      confirmed: parseJson(row.confirmed_json, {}),
      summary: row.summary,
      conflicts: parseJson(row.conflicts_json, []),
      inspirations: parseJson(row.inspirations_json, []),
      updatedAt: row.updated_at
    }
  }

  saveStage(input: SaveStageInput): CharacterRecord {
    const existing = this.db.prepare('SELECT * FROM character_stages WHERE character_id = ? AND stage_id = ?')
      .get(input.characterId, input.stageId) as StageRow | undefined
    if (!existing) throw new Error('找不到要保存的角色阶段。')

    const timestamp = now()
    const confirmedChanged = existing.confirmed_json !== JSON.stringify(input.confirmed)
    const nextVersion = confirmedChanged ? existing.version + 1 : existing.version
    const index = stageIndex(input.stageId)
    const nextStage = STAGES[Math.min(index + 1, STAGES.length - 1)].id
    const currentStage = input.status === 'completed' && index < STAGES.length - 1 ? nextStage : input.stageId

    this.transact(() => {
      this.db.prepare(`UPDATE character_stages SET
        status = ?, version = ?, answers_json = ?, confirmed_json = ?, summary = ?, conflicts_json = ?,
        inspirations_json = ?, updated_at = ? WHERE character_id = ? AND stage_id = ?`)
        .run(
          input.status,
          nextVersion,
          JSON.stringify(input.answers),
          JSON.stringify(input.confirmed),
          input.summary,
          JSON.stringify(input.conflicts ?? parseJson<ConflictItem[]>(existing.conflicts_json, [])),
          JSON.stringify(input.inspirations ?? parseJson(existing.inspirations_json, [])),
          timestamp,
          input.characterId,
          input.stageId
        )

      if (confirmedChanged) {
        for (const later of STAGES.slice(index + 1)) {
          const laterRow = this.db.prepare('SELECT status, answers_json, confirmed_json FROM character_stages WHERE character_id = ? AND stage_id = ?')
            .get(input.characterId, later.id) as Pick<StageRow, 'status' | 'answers_json' | 'confirmed_json'>
          const hasLaterContent = hasContent(parseJson(laterRow.answers_json, {})) || hasContent(parseJson(laterRow.confirmed_json, {}))
          if (hasLaterContent || laterRow.status !== 'not_started') {
            this.db.prepare(`UPDATE character_stages SET status = 'affected', updated_at = ? WHERE character_id = ? AND stage_id = ?`)
              .run(timestamp, input.characterId, later.id)
          }
        }
      }

      this.db.prepare('UPDATE characters SET current_stage = ?, updated_at = ? WHERE id = ?')
        .run(currentStage, timestamp, input.characterId)
    })
    return this.getCharacter(input.characterId)
  }

  saveAiResult(characterId: string, stageId: StageId, resultJson: string): void {
    const result = parseJson<{ suggestions?: unknown[] }>(resultJson, {})
    this.db.prepare(`UPDATE character_stages SET ai_analysis_json = ?, ai_candidates_json = ?, updated_at = ?
      WHERE character_id = ? AND stage_id = ?`)
      .run(resultJson, JSON.stringify(result.suggestions ?? []), now(), characterId, stageId)
  }

  renameCharacter(id: string, name: string): CharacterRecord {
    const trimmed = name.trim()
    if (!trimmed) throw new Error('角色名称不能为空。')
    const result = this.db.prepare('UPDATE characters SET name = ?, updated_at = ? WHERE id = ?').run(trimmed, now(), id)
    if (result.changes === 0) throw new Error('找不到该角色。')
    return this.getCharacter(id)
  }

  importCharacter(record: CharacterRecord): { character: CharacterRecord; created: boolean } {
    const existing = this.db.prepare('SELECT id FROM characters WHERE id = ?').get(record.id)
    if (existing) return { character: this.getCharacter(record.id), created: false }
    if (!record.id || !record.name?.trim() || !Array.isArray(record.stages)) throw new Error('角色 JSON 缺少 id、name 或 stages。')
    const byStage = new Map(record.stages.map((stage) => [stage.stageId, stage]))
    for (const definition of STAGES) if (!byStage.has(definition.id)) throw new Error(`角色 JSON 缺少阶段：${definition.title}`)
    const timestamp = now()
    this.transact(() => {
      this.db.prepare(`INSERT INTO characters (id, name, entry_type, current_stage, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)`).run(record.id, record.name.trim(), record.entryType, record.currentStage, record.createdAt || timestamp, record.updatedAt || timestamp)
      const insert = this.db.prepare(`INSERT INTO character_stages
        (character_id, stage_id, status, version, answers_json, ai_analysis_json, ai_candidates_json,
         confirmed_json, summary, conflicts_json, inspirations_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      for (const definition of STAGES) {
        const stage = byStage.get(definition.id)!
        insert.run(record.id, stage.stageId, stage.status, stage.version || 1, JSON.stringify(stage.answers ?? {}),
          stage.aiAnalysis ? JSON.stringify(stage.aiAnalysis) : null, JSON.stringify(stage.aiCandidates ?? []),
          JSON.stringify(stage.confirmed ?? {}), stage.summary ?? '', JSON.stringify(stage.conflicts ?? []),
          JSON.stringify(stage.inspirations ?? []), stage.updatedAt || timestamp)
      }
    })
    return { character: this.getCharacter(record.id), created: true }
  }

  deleteCharacter(id: string): void {
    this.db.prepare('DELETE FROM characters WHERE id = ?').run(id)
  }

  listApiProfiles(): ApiProfilePublic[] {
    const rows = this.db.prepare('SELECT * FROM api_profiles ORDER BY is_default DESC, updated_at DESC').all() as unknown as ApiProfileRow[]
    return rows.map((row) => this.publicProfile(row))
  }

  getApiProfile(id: string): ApiProfileRow | undefined {
    return this.db.prepare('SELECT * FROM api_profiles WHERE id = ?').get(id) as ApiProfileRow | undefined
  }

  getDefaultApiProfile(): ApiProfileRow | undefined {
    return this.db.prepare('SELECT * FROM api_profiles WHERE enabled = 1 ORDER BY is_default DESC, updated_at DESC LIMIT 1').get() as ApiProfileRow | undefined
  }

  saveApiProfile(input: SaveApiProfileInput, encryptedKey?: string, keySuffix?: string): ApiProfilePublic {
    const timestamp = now()
    const id = input.id ?? randomUUID()
    const existing = input.id ? this.getApiProfile(input.id) : undefined
    if (input.id && !existing) throw new Error('找不到该模型配置。')
    if (!existing && !encryptedKey) throw new Error('新配置必须填写 API Key。')
    const storedKey = encryptedKey ?? existing?.encrypted_api_key ?? ''
    const storedSuffix = keySuffix ?? existing?.key_suffix ?? ''

    this.transact(() => {
      if (input.isDefault) this.db.prepare('UPDATE api_profiles SET is_default = 0').run()
      this.db.prepare(`INSERT INTO api_profiles
        (id, provider_name, base_url, encrypted_api_key, key_suffix, model, timeout_ms, max_tokens,
         temperature, stream_enabled, custom_headers_json, system_prompt_version, enabled, is_default,
         last_test_status, last_test_message, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'untested', '', ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          provider_name = excluded.provider_name, base_url = excluded.base_url,
          encrypted_api_key = excluded.encrypted_api_key, key_suffix = excluded.key_suffix,
          model = excluded.model, timeout_ms = excluded.timeout_ms, max_tokens = excluded.max_tokens,
          temperature = excluded.temperature, stream_enabled = excluded.stream_enabled,
          custom_headers_json = excluded.custom_headers_json, system_prompt_version = excluded.system_prompt_version,
          enabled = excluded.enabled, is_default = excluded.is_default,
          last_test_status = 'untested', last_test_message = '', updated_at = excluded.updated_at`)
        .run(
          id, input.providerName, input.baseUrl.replace(/\/+$/, ''), storedKey,
          storedSuffix, input.model, input.timeoutMs, input.maxTokens, input.temperature,
          input.streamEnabled ? 1 : 0, JSON.stringify(input.customHeaders), input.systemPromptVersion,
          input.enabled ? 1 : 0, input.isDefault ? 1 : 0, existing?.created_at ?? timestamp, timestamp
        )
    })
    const row = this.getApiProfile(id)
    if (!row) throw new Error('模型配置保存失败。')
    return this.publicProfile(row)
  }

  setApiTestResult(id: string, success: boolean, message: string): void {
    this.db.prepare('UPDATE api_profiles SET last_test_status = ?, last_test_message = ?, updated_at = ? WHERE id = ?')
      .run(success ? 'success' : 'failed', message.slice(0, 1000), now(), id)
  }

  deleteApiProfile(id: string): void {
    this.db.prepare('DELETE FROM api_profiles WHERE id = ?').run(id)
  }

  private publicProfile(row: ApiProfileRow): ApiProfilePublic {
    return {
      id: row.id,
      providerName: row.provider_name,
      baseUrl: row.base_url,
      keyMask: row.encrypted_api_key ? `••••••••••••${row.key_suffix}` : '未配置',
      hasKey: Boolean(row.encrypted_api_key),
      model: row.model,
      timeoutMs: row.timeout_ms,
      maxTokens: row.max_tokens,
      temperature: row.temperature,
      streamEnabled: Boolean(row.stream_enabled),
      customHeaders: parseJson(row.custom_headers_json, {}),
      systemPromptVersion: row.system_prompt_version,
      enabled: Boolean(row.enabled),
      isDefault: Boolean(row.is_default),
      lastTestStatus: row.last_test_status,
      lastTestMessage: row.last_test_message,
      updatedAt: row.updated_at
    }
  }
}

export type StoredApiProfile = ReturnType<AppDatabase['getApiProfile']> extends infer T ? NonNullable<T> : never
