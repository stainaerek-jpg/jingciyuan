import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { EMPTY_PRODUCT_ASSOCIATION, EMPTY_STORY_COORDINATES, EMPTY_STORY_CORE, EMPTY_STORY_METADATA } from '../shared/story-defaults'
import { runLocalStoryChecks } from '../shared/story-rules'
import type {
  AiGenerationRecord,
  CharacterImpact,
  CreateStoryInput,
  ProductionHandoff,
  PromptTemplateRecord,
  SaveCharacterImpactInput,
  SaveStoryboardInput,
  SaveStoryInput,
  StoryAiTask,
  StoryFilters,
  StoryListItem,
  StoryOverview,
  StoryRecord,
  StoryTaskRoute,
  StoryVersion,
  Storyboard,
  StoryboardShot
} from '../shared/story-types'
import type { AppDatabase } from './database'

interface StoryRow {
  id: string
  story_number: string
  title: string
  entry_type: StoryRecord['entryType']
  status: StoryRecord['status']
  creation_mode: StoryRecord['creationMode']
  visibility: StoryRecord['visibility']
  core_locked: number
  core_version: number
  story_version: number
  coordinates_json: string
  core_json: string
  story_text: string
  summary: string
  metadata_json: string
  product_json: string
  checks_json: string
  created_at: string
  updated_at: string
}

interface CharacterRefRow {
  id: string
  story_id: string
  character_id: string
  character_name: string
  asset_level: StoryRecord['characters'][number]['assetLevel']
  story_weight: StoryRecord['characters'][number]['storyWeight']
  is_observer: number
  snapshot_summary: string
  created_at: string
}

interface ImpactRow {
  id: string
  story_id: string
  character_id: string
  character_name: string
  experience: string
  before_state: string
  after_state: string
  cognition_change: string
  action_change: string
  relationship_change: string
  new_memory: string
  unresolved: string
  public_info_change: string
  continuity_constraints: string
  confirmed: number
  version: number
  created_at: string
  updated_at: string
}

interface BoardRow { id: string; story_id: string; status: Storyboard['status']; version: number; updated_at: string }
interface ShotRow extends Omit<StoryboardShot, 'productAppears'> { storyboard_id: string; productAppears: number }
interface JsonVersionRow { id: string; story_id: string; kind: StoryVersion['kind']; version: number; source: StoryVersion['source']; content_json: string; created_at: string }
interface HandoffRow { id: string; story_id: string; version: number; content_json: string; created_at: string }
interface AiRecordRow {
  id: string; story_id: string; task_type: StoryAiTask; provider_name: string; model: string; prompt_version: string;
  success: number; accepted: number; written: number; raw_output: string; error_message: string; created_at: string
}

function now(): string { return new Date().toISOString() }
function parseJson<T>(value: string | null, fallback: T): T {
  if (!value) return fallback
  try { return JSON.parse(value) as T } catch { return fallback }
}

function localDateKey(): string {
  const d = new Date()
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

const DEFAULT_PROMPTS: Record<StoryAiTask, string> = {
  core_extract: '只从已有材料提炼故事核心：主角、起始状态、外部事件、内部问题、具体行动、细微变化、观众情绪与值得讲述的原因。不要加入商品卖点。',
  clarify: '提出最多五个短问题，优先补齐人物处境、行动与变化，不替用户决定。',
  directions: '给出三个彼此不同、都能在 30 秒内表达的故事方向。商品不能替代人物成长。',
  story_generate: '根据已锁定核心生成 30 秒以内的完整故事草稿。故事必须脱离商品独立成立，商品仅可自然出现。',
  story_diagnose: '诊断手写故事的结构、角色行动、状态变化、信息密度与视听表达，不直接覆盖原文。',
  character_consistency: '对照角色已确认设定和成长连续性，指出符合、含混与违背之处；正常反差不算冲突。',
  product_independence: '删除商品名称、标志和特写后检查故事是否仍成立，识别商品代替人物成长和购买理由式结尾。',
  duration_check: '判断故事能否在 30 秒内通过画面、声音、行动和少量台词表达，指出需要压缩的部分。',
  story_compress: '保留处境、关键行动和细微变化，将故事压缩到 30 秒可表达规模。',
  impact_generate: '根据已确认故事生成角色影响记录，聚焦经历、前后状态、认知、行动、关系、记忆、未解决问题、公开信息与连续性约束。',
  storyboard_generate: '将已存档故事拆为不超过 30 秒的分镜草案，每个镜头包含时长、画面、动作、声音、音乐与制作备注。',
  storyboard_timing: '检查镜头总时长、台词密度、无对白空间与结尾停留，不自动删除镜头。',
  handoff_organize: '整理制作交接信息，不新增未确认设定，不延伸到制作进度管理。'
}

export class StoryDatabase {
  private readonly db: DatabaseSync

  constructor(readonly path: string, private readonly characterDb: AppDatabase) {
    this.db = new DatabaseSync(path, { timeout: 5000 })
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
    this.migrate()
  }

  close(): void { this.db.close() }

  private transact<T>(action: () => T): T {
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
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS story_projects (
        id TEXT PRIMARY KEY, story_number TEXT NOT NULL UNIQUE, title TEXT NOT NULL, entry_type TEXT NOT NULL,
        status TEXT NOT NULL, creation_mode TEXT NOT NULL DEFAULT 'manual', visibility TEXT NOT NULL DEFAULT 'unpublished',
        core_locked INTEGER NOT NULL DEFAULT 0, core_version INTEGER NOT NULL DEFAULT 1, story_version INTEGER NOT NULL DEFAULT 1,
        coordinates_json TEXT NOT NULL DEFAULT '{}', core_json TEXT NOT NULL DEFAULT '{}', story_text TEXT NOT NULL DEFAULT '',
        summary TEXT NOT NULL DEFAULT '', metadata_json TEXT NOT NULL DEFAULT '{}', product_json TEXT NOT NULL DEFAULT '{}',
        checks_json TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS story_character_refs (
        id TEXT PRIMARY KEY, story_id TEXT NOT NULL, character_id TEXT NOT NULL, character_name TEXT NOT NULL,
        asset_level TEXT NOT NULL, story_weight TEXT NOT NULL, is_observer INTEGER NOT NULL DEFAULT 0,
        snapshot_summary TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL,
        UNIQUE(story_id, character_id), FOREIGN KEY(story_id) REFERENCES story_projects(id) ON DELETE CASCADE,
        FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE RESTRICT
      );
      CREATE TABLE IF NOT EXISTS character_impacts (
        id TEXT PRIMARY KEY, story_id TEXT NOT NULL, character_id TEXT NOT NULL, character_name TEXT NOT NULL,
        experience TEXT NOT NULL DEFAULT '', before_state TEXT NOT NULL DEFAULT '', after_state TEXT NOT NULL DEFAULT '',
        cognition_change TEXT NOT NULL DEFAULT '', action_change TEXT NOT NULL DEFAULT '', relationship_change TEXT NOT NULL DEFAULT '',
        new_memory TEXT NOT NULL DEFAULT '', unresolved TEXT NOT NULL DEFAULT '', public_info_change TEXT NOT NULL DEFAULT '',
        continuity_constraints TEXT NOT NULL DEFAULT '', confirmed INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(story_id, character_id),
        FOREIGN KEY(story_id) REFERENCES story_projects(id) ON DELETE CASCADE, FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE RESTRICT
      );
      CREATE TABLE IF NOT EXISTS storyboards (
        id TEXT PRIMARY KEY, story_id TEXT NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT 'drafting', version INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL, FOREIGN KEY(story_id) REFERENCES story_projects(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS storyboard_shots (
        id TEXT PRIMARY KEY, storyboard_id TEXT NOT NULL, "order" INTEGER NOT NULL, shotNumber TEXT NOT NULL, startTime REAL NOT NULL,
        duration REAL NOT NULL, visual TEXT NOT NULL, scene TEXT NOT NULL, characters TEXT NOT NULL, action TEXT NOT NULL,
        expression TEXT NOT NULL, shotSize TEXT NOT NULL, cameraMovement TEXT NOT NULL, dialogue TEXT NOT NULL, narration TEXT NOT NULL,
        ambience TEXT NOT NULL, soundEffect TEXT NOT NULL, musicState TEXT NOT NULL, musicChange TEXT NOT NULL, transition TEXT NOT NULL,
        productAppears INTEGER NOT NULL DEFAULT 0, productMethod TEXT NOT NULL, requiredAssets TEXT NOT NULL, productionNotes TEXT NOT NULL,
        FOREIGN KEY(storyboard_id) REFERENCES storyboards(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS story_versions (
        id TEXT PRIMARY KEY, story_id TEXT NOT NULL, kind TEXT NOT NULL, version INTEGER NOT NULL, source TEXT NOT NULL,
        content_json TEXT NOT NULL, created_at TEXT NOT NULL, FOREIGN KEY(story_id) REFERENCES story_projects(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS production_handoffs (
        id TEXT PRIMARY KEY, story_id TEXT NOT NULL, version INTEGER NOT NULL, content_json TEXT NOT NULL, created_at TEXT NOT NULL,
        FOREIGN KEY(story_id) REFERENCES story_projects(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS ai_generation_records (
        id TEXT PRIMARY KEY, story_id TEXT NOT NULL, task_type TEXT NOT NULL, provider_name TEXT NOT NULL, model TEXT NOT NULL,
        prompt_version TEXT NOT NULL, success INTEGER NOT NULL, accepted INTEGER NOT NULL DEFAULT 0, written INTEGER NOT NULL DEFAULT 0,
        raw_output TEXT NOT NULL DEFAULT '', error_message TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL,
        FOREIGN KEY(story_id) REFERENCES story_projects(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS prompt_templates (
        task_type TEXT PRIMARY KEY, version INTEGER NOT NULL, content TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS prompt_template_versions (
        id TEXT PRIMARY KEY, task_type TEXT NOT NULL, version INTEGER NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL,
        UNIQUE(task_type, version)
      );
      CREATE TABLE IF NOT EXISTS story_ai_task_routes (
        task_type TEXT PRIMARY KEY, profile_id TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS world_stages (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, description TEXT NOT NULL DEFAULT '', "order" INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS narrative_chapters (id TEXT PRIMARY KEY, world_stage_id TEXT, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', "order" INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS campaigns (id TEXT PRIMARY KEY, name TEXT NOT NULL, planned_publish_at TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '');
      CREATE INDEX IF NOT EXISTS idx_story_updated ON story_projects(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_story_refs_character ON story_character_refs(character_id);
      CREATE INDEX IF NOT EXISTS idx_impacts_character ON character_impacts(character_id, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_story_versions_story ON story_versions(story_id, kind, version DESC);
    `)
    const insert = this.db.prepare('INSERT OR IGNORE INTO prompt_templates (task_type, version, content, updated_at) VALUES (?, 1, ?, ?)')
    const timestamp = now()
    const insertVersion = this.db.prepare('INSERT OR IGNORE INTO prompt_template_versions (id, task_type, version, content, created_at) VALUES (?, ?, 1, ?, ?)')
    for (const [task, content] of Object.entries(DEFAULT_PROMPTS)) {
      insert.run(task, content, timestamp)
      insertVersion.run(randomUUID(), task, content, timestamp)
    }
  }

  private nextStoryNumber(): string {
    const prefix = `JJ-${localDateKey()}-`
    const row = this.db.prepare('SELECT COUNT(*) AS count FROM story_projects WHERE story_number LIKE ?').get(`${prefix}%`) as { count: number }
    return `${prefix}${String(Number(row.count) + 1).padStart(3, '0')}`
  }

  createStory(input: CreateStoryInput): StoryRecord {
    const id = randomUUID()
    const timestamp = now()
    const coordinates = {
      ...EMPTY_STORY_COORDINATES,
      initialIdea: input.initialIdea ?? '', activityType: input.activityType ?? '', plannedPublishAt: input.plannedPublishAt ?? '',
      targetAudience: input.targetAudience ?? '', desiredEmotion: input.desiredEmotion ?? ''
    }
    const status = input.entryType === 'task' ? 'coordinates' : 'inspiration'
    this.transact(() => {
      this.db.prepare(`INSERT INTO story_projects
        (id, story_number, title, entry_type, status, creation_mode, visibility, core_locked, core_version, story_version,
         coordinates_json, core_json, story_text, summary, metadata_json, product_json, checks_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'manual', 'unpublished', 0, 1, 1, ?, ?, '', '', ?, ?, '[]', ?, ?)`).run(
        id, this.nextStoryNumber(), input.title.trim(), input.entryType, status, JSON.stringify(coordinates), JSON.stringify(EMPTY_STORY_CORE),
        JSON.stringify(EMPTY_STORY_METADATA), JSON.stringify(EMPTY_PRODUCT_ASSOCIATION), timestamp, timestamp
      )
      const boardId = randomUUID()
      this.db.prepare("INSERT INTO storyboards (id, story_id, status, version, updated_at) VALUES (?, ?, 'drafting', 1, ?)").run(boardId, id, timestamp)
      for (const [index, characterId] of (input.characterIds ?? []).entries()) {
        const character = this.characterDb.getCharacter(characterId)
        this.db.prepare(`INSERT INTO story_character_refs
          (id, story_id, character_id, character_name, asset_level, story_weight, is_observer, snapshot_summary, created_at)
          VALUES (?, ?, ?, ?, 'unclassified', ?, 0, ?, ?)`).run(
          randomUUID(), id, character.id, character.name, index === 0 ? 'lead' : 'support', character.summary, timestamp
        )
      }
    })
    return this.getStory(id)
  }

  listStories(filters: StoryFilters = {}): StoryListItem[] {
    const rows = this.db.prepare('SELECT * FROM story_projects ORDER BY updated_at DESC').all() as unknown as StoryRow[]
    return rows.map((row) => this.toListItem(row)).filter((story) => {
      const haystack = `${story.storyNumber} ${story.title} ${story.summary} ${story.primaryCharacter}`.toLowerCase()
      if (filters.query && !haystack.includes(filters.query.toLowerCase())) return false
      if (filters.brandStage && story.brandStage !== filters.brandStage) return false
      if (filters.chapter && story.chapter !== filters.chapter) return false
      if (filters.campaign && story.campaign !== filters.campaign) return false
      if (filters.character && !story.primaryCharacter.includes(filters.character)) return false
      if (filters.assetLevel) {
        const match = this.db.prepare('SELECT 1 AS yes FROM story_character_refs WHERE story_id = ? AND asset_level = ? LIMIT 1').get(story.id, filters.assetLevel)
        if (!match) return false
      }
      if (filters.status && story.status !== filters.status) return false
      if (filters.storyboard === 'confirmed' && !story.storyboardConfirmed) return false
      if (filters.storyboard === 'unconfirmed' && story.storyboardConfirmed) return false
      if (filters.handoff === 'yes' && !story.hasHandoff) return false
      if (filters.handoff === 'no' && story.hasHandoff) return false
      if (filters.product === 'yes' && !story.hasProduct) return false
      if (filters.product === 'no' && story.hasProduct) return false
      if (filters.createdFrom && story.createdAt.slice(0, 10) < filters.createdFrom) return false
      if (filters.createdTo && story.createdAt.slice(0, 10) > filters.createdTo) return false
      if (filters.publishFrom && (!story.plannedPublishAt || story.plannedPublishAt < filters.publishFrom)) return false
      if (filters.publishTo && (!story.plannedPublishAt || story.plannedPublishAt > filters.publishTo)) return false
      return true
    })
  }

  overview(): StoryOverview {
    const stories = this.listStories()
    const growth = this.db.prepare('SELECT COUNT(DISTINCT character_id) AS count FROM character_impacts WHERE confirmed = 1').get() as { count: number }
    return {
      total: stories.length,
      active: stories.filter((s) => !['archived', 'in_production'].includes(s.status)).length,
      archived: stories.filter((s) => s.status === 'archived').length,
      storyboardConfirmed: stories.filter((s) => s.storyboardConfirmed).length,
      inProduction: stories.filter((s) => s.status === 'in_production').length,
      charactersWithGrowth: Number(growth.count)
    }
  }

  private toListItem(row: StoryRow): StoryListItem {
    const coordinates = parseJson(row.coordinates_json, EMPTY_STORY_COORDINATES)
    const product = parseJson(row.product_json, EMPTY_PRODUCT_ASSOCIATION)
    const primary = this.db.prepare(`SELECT character_name FROM story_character_refs WHERE story_id = ? AND is_observer = 0
      ORDER BY CASE story_weight WHEN 'lead' THEN 0 WHEN 'co_lead' THEN 1 ELSE 2 END LIMIT 1`).get(row.id) as { character_name: string } | undefined
    const board = this.db.prepare('SELECT status FROM storyboards WHERE story_id = ?').get(row.id) as { status: string } | undefined
    const handoff = this.db.prepare('SELECT 1 AS yes FROM production_handoffs WHERE story_id = ? LIMIT 1').get(row.id) as { yes: number } | undefined
    return {
      id: row.id, storyNumber: row.story_number, title: row.title, entryType: row.entry_type, status: row.status,
      creationMode: row.creation_mode, visibility: row.visibility, summary: row.summary, brandStage: coordinates.brandStage,
      chapter: coordinates.chapter, campaign: coordinates.campaign, primaryCharacter: primary?.character_name ?? '未指定',
      coreLocked: Boolean(row.core_locked), storyboardConfirmed: board?.status === 'confirmed', hasHandoff: Boolean(handoff),
      hasProduct: Boolean(product.product || product.series), plannedPublishAt: coordinates.plannedPublishAt,
      createdAt: row.created_at, updatedAt: row.updated_at
    }
  }

  getStory(id: string): StoryRecord {
    const row = this.db.prepare('SELECT * FROM story_projects WHERE id = ?').get(id) as StoryRow | undefined
    if (!row) throw new Error('找不到该故事项目。')
    const list = this.toListItem(row)
    const refs = this.db.prepare('SELECT * FROM story_character_refs WHERE story_id = ? ORDER BY created_at').all(id) as unknown as CharacterRefRow[]
    const impacts = this.db.prepare('SELECT * FROM character_impacts WHERE story_id = ? ORDER BY created_at').all(id) as unknown as ImpactRow[]
    const boardRow = this.db.prepare('SELECT * FROM storyboards WHERE story_id = ?').get(id) as unknown as BoardRow
    const shotRows = this.db.prepare('SELECT * FROM storyboard_shots WHERE storyboard_id = ? ORDER BY "order"').all(boardRow.id) as unknown as ShotRow[]
    const latestHandoff = this.db.prepare('SELECT * FROM production_handoffs WHERE story_id = ? ORDER BY version DESC LIMIT 1').get(id) as HandoffRow | undefined
    const versionRows = this.db.prepare('SELECT * FROM story_versions WHERE story_id = ? ORDER BY created_at DESC').all(id) as unknown as JsonVersionRow[]
    const aiRows = this.db.prepare('SELECT * FROM ai_generation_records WHERE story_id = ? ORDER BY created_at DESC').all(id) as unknown as AiRecordRow[]
    return {
      ...list,
      coordinates: parseJson(row.coordinates_json, EMPTY_STORY_COORDINATES),
      core: parseJson(row.core_json, EMPTY_STORY_CORE), coreVersion: row.core_version, storyText: row.story_text,
      storyVersion: row.story_version, metadata: parseJson(row.metadata_json, EMPTY_STORY_METADATA),
      characters: refs.map((ref) => ({ id: ref.id, storyId: ref.story_id, characterId: ref.character_id,
        characterName: ref.character_name, assetLevel: ref.asset_level, storyWeight: ref.story_weight,
        isObserver: Boolean(ref.is_observer), snapshotSummary: ref.snapshot_summary, createdAt: ref.created_at })),
      impacts: impacts.map((impact) => this.mapImpact(impact)),
      productAssociation: parseJson(row.product_json, EMPTY_PRODUCT_ASSOCIATION), checks: parseJson(row.checks_json, []),
      storyboard: { id: boardRow.id, storyId: id, status: boardRow.status, version: boardRow.version,
        shots: shotRows.map((shot) => ({ ...shot, productAppears: Boolean(shot.productAppears) })), updatedAt: boardRow.updated_at },
      handoff: latestHandoff ? { id: latestHandoff.id, storyId: id, version: latestHandoff.version,
        content: parseJson(latestHandoff.content_json, {}), createdAt: latestHandoff.created_at } : null,
      versions: versionRows.map((v) => ({ id: v.id, storyId: v.story_id, kind: v.kind, version: v.version,
        source: v.source, content: parseJson(v.content_json, null), createdAt: v.created_at })),
      aiRecords: aiRows.map((record) => this.mapAiRecord(record)), readOnly: row.status === 'in_production'
    }
  }

  saveStory(input: SaveStoryInput): StoryRecord {
    const existing = this.db.prepare('SELECT * FROM story_projects WHERE id = ?').get(input.id) as StoryRow | undefined
    if (!existing) throw new Error('找不到要保存的故事。')
    if (existing.status === 'in_production') throw new Error('项目已进入制作，当前档案为只读；请复制版本后继续修改。')
    const timestamp = now()
    const coreJson = JSON.stringify(input.core)
    const coreChanged = existing.core_json !== coreJson
    const storyChanged = existing.story_text !== input.storyText
    const coreVersion = existing.core_version + (coreChanged ? 1 : 0)
    const storyVersion = existing.story_version + (storyChanged ? 1 : 0)
    const checks = input.checks.length ? input.checks : runLocalStoryChecks(input.storyText, input.core, input.productAssociation)
    this.transact(() => {
      if (coreChanged) this.insertVersion(input.id, 'core', coreVersion, input.versionSource ?? 'user', input.core)
      if (storyChanged) this.insertVersion(input.id, 'story', storyVersion, input.versionSource ?? 'user', { text: input.storyText, summary: input.summary })
      this.db.prepare(`UPDATE story_projects SET title = ?, status = ?, creation_mode = ?, visibility = ?, core_locked = ?,
        core_version = ?, story_version = ?, coordinates_json = ?, core_json = ?, story_text = ?, summary = ?, metadata_json = ?,
        product_json = ?, checks_json = ?, updated_at = ? WHERE id = ?`).run(
        input.title.trim(), input.status, input.creationMode, input.visibility, input.coreLocked ? 1 : 0, coreVersion, storyVersion,
        JSON.stringify(input.coordinates), coreJson, input.storyText, input.summary, JSON.stringify(input.metadata),
        JSON.stringify(input.productAssociation), JSON.stringify(checks), timestamp, input.id
      )
      this.db.prepare('DELETE FROM story_character_refs WHERE story_id = ?').run(input.id)
      const insertRef = this.db.prepare(`INSERT INTO story_character_refs
        (id, story_id, character_id, character_name, asset_level, story_weight, is_observer, snapshot_summary, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      for (const ref of input.characters) insertRef.run(randomUUID(), input.id, ref.characterId, ref.characterName, ref.assetLevel,
        ref.storyWeight, ref.isObserver ? 1 : 0, ref.snapshotSummary, timestamp)
    })
    return this.getStory(input.id)
  }

  saveImpact(input: SaveCharacterImpactInput): StoryRecord {
    const story = this.getStory(input.storyId)
    if (story.readOnly) throw new Error('项目已进入制作，角色影响档案为只读。')
    const ref = story.characters.find((character) => character.characterId === input.characterId)
    if (!ref) throw new Error('该角色没有参与当前故事。')
    if (ref.isObserver) throw new Error('看板娘属于观察层，不能写入主线角色成长档案。')
    const existing = this.db.prepare('SELECT * FROM character_impacts WHERE story_id = ? AND character_id = ?')
      .get(input.storyId, input.characterId) as ImpactRow | undefined
    const timestamp = now()
    const id = existing?.id ?? input.id ?? randomUUID()
    const version = (existing?.version ?? 0) + 1
    const content = { ...input, id, version }
    this.transact(() => {
      this.insertVersion(input.storyId, 'impact', version, 'user', content)
      this.db.prepare(`INSERT INTO character_impacts
        (id, story_id, character_id, character_name, experience, before_state, after_state, cognition_change, action_change,
         relationship_change, new_memory, unresolved, public_info_change, continuity_constraints, confirmed, version, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(story_id, character_id) DO UPDATE SET character_name=excluded.character_name, experience=excluded.experience,
        before_state=excluded.before_state, after_state=excluded.after_state, cognition_change=excluded.cognition_change,
        action_change=excluded.action_change, relationship_change=excluded.relationship_change, new_memory=excluded.new_memory,
        unresolved=excluded.unresolved, public_info_change=excluded.public_info_change, continuity_constraints=excluded.continuity_constraints,
        confirmed=excluded.confirmed, version=excluded.version, updated_at=excluded.updated_at`).run(
        id, input.storyId, input.characterId, input.characterName, input.experience, input.beforeState, input.afterState,
        input.cognitionChange, input.actionChange, input.relationshipChange, input.newMemory, input.unresolved,
        input.publicInfoChange, input.continuityConstraints, input.confirmed ? 1 : 0, version, existing?.created_at ?? timestamp, timestamp
      )
      this.db.prepare('UPDATE story_projects SET updated_at = ? WHERE id = ?').run(timestamp, input.storyId)
    })
    return this.getStory(input.storyId)
  }

  private mapImpact(row: ImpactRow): CharacterImpact {
    return { id: row.id, storyId: row.story_id, characterId: row.character_id, characterName: row.character_name,
      experience: row.experience, beforeState: row.before_state, afterState: row.after_state, cognitionChange: row.cognition_change,
      actionChange: row.action_change, relationshipChange: row.relationship_change, newMemory: row.new_memory,
      unresolved: row.unresolved, publicInfoChange: row.public_info_change, continuityConstraints: row.continuity_constraints,
      confirmed: Boolean(row.confirmed), version: row.version, createdAt: row.created_at, updatedAt: row.updated_at }
  }

  saveStoryboard(input: SaveStoryboardInput): StoryRecord {
    const story = this.getStory(input.storyId)
    if (story.readOnly) throw new Error('项目已进入制作，分镜档案为只读。')
    if (!['archived', 'storyboard_drafting', 'storyboard_confirmed', 'handoff_generated'].includes(story.status)) {
      throw new Error('故事正式存档后才能进入分镜设计。')
    }
    const board = story.storyboard
    const timestamp = now()
    let start = 0
    const shots = [...input.shots].sort((a, b) => a.order - b.order).map((shot, index) => {
      const normalized = { ...shot, order: index, shotNumber: String(index + 1).padStart(2, '0'), startTime: Number(start.toFixed(2)) }
      start += shot.duration
      return normalized
    })
    const version = board.version + 1
    this.transact(() => {
      this.insertVersion(input.storyId, 'storyboard', version, input.source ?? 'user', shots)
      this.db.prepare('UPDATE storyboards SET status = ?, version = ?, updated_at = ? WHERE id = ?').run(input.status, version, timestamp, board.id)
      this.db.prepare('DELETE FROM storyboard_shots WHERE storyboard_id = ?').run(board.id)
      const insert = this.db.prepare(`INSERT INTO storyboard_shots
        (id, storyboard_id, "order", shotNumber, startTime, duration, visual, scene, characters, action, expression, shotSize,
         cameraMovement, dialogue, narration, ambience, soundEffect, musicState, musicChange, transition, productAppears,
         productMethod, requiredAssets, productionNotes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      for (const shot of shots) insert.run(shot.id, board.id, shot.order, shot.shotNumber, shot.startTime, shot.duration, shot.visual,
        shot.scene, shot.characters, shot.action, shot.expression, shot.shotSize, shot.cameraMovement, shot.dialogue, shot.narration,
        shot.ambience, shot.soundEffect, shot.musicState, shot.musicChange, shot.transition, shot.productAppears ? 1 : 0,
        shot.productMethod, shot.requiredAssets, shot.productionNotes)
      const status = input.status === 'confirmed' ? 'storyboard_confirmed' : 'storyboard_drafting'
      this.db.prepare('UPDATE story_projects SET status = ?, updated_at = ? WHERE id = ?').run(status, timestamp, input.storyId)
    })
    return this.getStory(input.storyId)
  }

  generateHandoff(storyId: string): StoryRecord {
    const story = this.getStory(storyId)
    if (story.readOnly) return story
    if (story.storyboard.status !== 'confirmed') throw new Error('分镜确认后才能生成制作交接包。')
    const totalDuration = story.storyboard.shots.reduce((sum, shot) => sum + shot.duration, 0)
    const content = {
      projectName: story.title, storyNumber: story.storyNumber, coreStatement: story.core.statement,
      fullStory: story.storyText, summary: story.summary,
      characterReferences: story.characters.filter((c) => !c.isObserver),
      characterStates: story.impacts.map((impact) => ({ character: impact.characterName, before: impact.beforeState, after: impact.afterState,
        continuity: impact.continuityConstraints })),
      storyboard: story.storyboard.shots,
      timeline: story.storyboard.shots.map((shot) => ({ shot: shot.shotNumber, start: shot.startTime, duration: shot.duration })),
      dialogue: story.storyboard.shots.filter((s) => s.dialogue).map((s) => ({ shot: s.shotNumber, text: s.dialogue })),
      narration: story.storyboard.shots.filter((s) => s.narration).map((s) => ({ shot: s.shotNumber, text: s.narration })),
      soundEffects: story.storyboard.shots.filter((s) => s.soundEffect).map((s) => s.soundEffect),
      ambience: story.storyboard.shots.filter((s) => s.ambience).map((s) => s.ambience),
      music: story.storyboard.shots.map((s) => ({ shot: s.shotNumber, state: s.musicState, change: s.musicChange })).filter((s) => s.state || s.change),
      scenes: [...new Set(story.storyboard.shots.map((s) => s.scene).filter(Boolean))],
      characterLooks: story.characters.map((c) => ({ character: c.characterName, reference: c.snapshotSummary })),
      props: story.storyboard.shots.flatMap((s) => s.requiredAssets.split(/[，,\n]/).map((v) => v.trim()).filter(Boolean)),
      productExposure: story.productAssociation,
      requiredAssets: [...new Set(story.storyboard.shots.map((s) => s.requiredAssets).filter(Boolean))],
      videoRatio: story.metadata.videoRatio, targetResolution: story.metadata.targetResolution,
      totalDuration, productionNotes: story.metadata.productionNotes
    }
    const previous = this.db.prepare('SELECT MAX(version) AS version FROM production_handoffs WHERE story_id = ?').get(storyId) as { version: number | null }
    const version = Number(previous.version ?? 0) + 1
    const timestamp = now()
    this.transact(() => {
      this.db.prepare('INSERT INTO production_handoffs (id, story_id, version, content_json, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(randomUUID(), storyId, version, JSON.stringify(content), timestamp)
      this.db.prepare("UPDATE story_projects SET status = 'in_production', updated_at = ? WHERE id = ?").run(timestamp, storyId)
    })
    return this.getStory(storyId)
  }

  restoreVersion(storyId: string, versionId: string): StoryRecord {
    const story = this.getStory(storyId)
    if (story.readOnly) throw new Error('已进入制作的档案不能原地恢复；请复制该版本为新项目。')
    const version = story.versions.find((item) => item.id === versionId)
    if (!version) throw new Error('找不到要恢复的版本。')
    const common: SaveStoryInput = {
      id: story.id, title: story.title, status: story.status, creationMode: story.creationMode, visibility: story.visibility,
      coordinates: story.coordinates, core: story.core, coreLocked: story.coreLocked, storyText: story.storyText,
      summary: story.summary, metadata: story.metadata,
      characters: story.characters.map(({ characterId, characterName, assetLevel, storyWeight, isObserver, snapshotSummary }) => ({ characterId, characterName, assetLevel, storyWeight, isObserver, snapshotSummary })),
      productAssociation: story.productAssociation, checks: story.checks, versionSource: 'restore'
    }
    if (version.kind === 'core') return this.saveStory({ ...common, core: version.content as StoryRecord['core'], coreLocked: false, status: 'core_drafting' })
    if (version.kind === 'story') {
      const content = version.content as { text?: string; summary?: string }
      return this.saveStory({ ...common, storyText: content.text ?? '', summary: content.summary ?? '', status: 'story_draft' })
    }
    if (version.kind === 'storyboard') return this.saveStoryboard({ storyId, status: 'drafting', shots: version.content as StoryboardShot[], source: 'restore' })
    if (version.kind === 'impact') return this.saveImpact(version.content as SaveCharacterImpactInput)
    throw new Error('该版本类型暂不支持在故事项目中恢复。')
  }

  copyVersion(storyId: string, versionId: string): StoryRecord {
    const source = this.getStory(storyId)
    const version = source.versions.find((item) => item.id === versionId)
    if (!version) throw new Error('找不到要复制的版本。')
    const copy = this.createStory({ title: `${source.title} · 版本副本`, entryType: source.entryType,
      initialIdea: source.coordinates.initialIdea, characterIds: source.characters.map((character) => character.characterId) })
    let next = this.saveStory({
      id: copy.id, title: copy.title, status: version.kind === 'storyboard' ? 'archived' : 'story_draft',
      creationMode: source.creationMode, visibility: 'unpublished', coordinates: source.coordinates,
      core: version.kind === 'core' ? version.content as StoryRecord['core'] : source.core, coreLocked: false,
      storyText: version.kind === 'story' ? (version.content as { text?: string }).text ?? '' : source.storyText,
      summary: version.kind === 'story' ? (version.content as { summary?: string }).summary ?? '' : source.summary,
      metadata: source.metadata,
      characters: source.characters.map(({ characterId, characterName, assetLevel, storyWeight, isObserver, snapshotSummary }) => ({ characterId, characterName, assetLevel, storyWeight, isObserver, snapshotSummary })),
      productAssociation: source.productAssociation, checks: source.checks, versionSource: 'restore'
    })
    if (version.kind === 'storyboard') next = this.saveStoryboard({ storyId: copy.id, status: 'drafting', shots: version.content as StoryboardShot[], source: 'restore' })
    return next
  }

  deleteStory(id: string): void {
    const story = this.getStory(id)
    if (story.readOnly) throw new Error('已进入制作的档案不能删除。')
    this.db.prepare('DELETE FROM story_projects WHERE id = ?').run(id)
  }

  private insertVersion(storyId: string, kind: StoryVersion['kind'], version: number, source: StoryVersion['source'], content: unknown): void {
    this.db.prepare('INSERT INTO story_versions (id, story_id, kind, version, source, content_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(randomUUID(), storyId, kind, version, source, JSON.stringify(content), now())
  }

  getPrompt(taskType: StoryAiTask): { version: number; content: string } {
    const row = this.db.prepare('SELECT version, content FROM prompt_templates WHERE task_type = ?').get(taskType) as { version: number; content: string }
    return row
  }

  listPrompts(): PromptTemplateRecord[] {
    const rows = this.db.prepare('SELECT task_type, version, content, updated_at FROM prompt_templates ORDER BY task_type').all() as unknown as Array<{ task_type: StoryAiTask; version: number; content: string; updated_at: string }>
    const versions = this.db.prepare('SELECT id, task_type, version, content, created_at FROM prompt_template_versions ORDER BY task_type, version DESC').all() as unknown as Array<{ id: string; task_type: StoryAiTask; version: number; content: string; created_at: string }>
    return rows.map((row) => ({ taskType: row.task_type, version: row.version, content: row.content, updatedAt: row.updated_at,
      versions: versions.filter((item) => item.task_type === row.task_type).map((item) => ({ id: item.id, taskType: item.task_type, version: item.version, content: item.content, createdAt: item.created_at })) }))
  }

  savePrompt(taskType: StoryAiTask, content: string): PromptTemplateRecord {
    const current = this.getPrompt(taskType)
    const version = current.version + 1
    const timestamp = now()
    this.transact(() => {
      this.db.prepare('UPDATE prompt_templates SET version = ?, content = ?, updated_at = ? WHERE task_type = ?').run(version, content.trim(), timestamp, taskType)
      this.db.prepare('INSERT INTO prompt_template_versions (id, task_type, version, content, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(randomUUID(), taskType, version, content.trim(), timestamp)
    })
    return this.listPrompts().find((prompt) => prompt.taskType === taskType)!
  }

  listRoutes(): StoryTaskRoute[] {
    return this.db.prepare('SELECT task_type AS taskType, profile_id AS profileId FROM story_ai_task_routes ORDER BY task_type').all() as unknown as StoryTaskRoute[]
  }

  saveRoute(route: StoryTaskRoute): void {
    this.db.prepare(`INSERT INTO story_ai_task_routes (task_type, profile_id, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(task_type) DO UPDATE SET profile_id=excluded.profile_id, updated_at=excluded.updated_at`).run(route.taskType, route.profileId, now())
  }

  profileForTask(taskType: StoryAiTask): string {
    const row = this.db.prepare('SELECT profile_id FROM story_ai_task_routes WHERE task_type = ?').get(taskType) as { profile_id: string } | undefined
    return row?.profile_id ?? ''
  }

  saveAiRecord(input: Omit<AiGenerationRecord, 'id' | 'createdAt'>): AiGenerationRecord {
    const record: AiGenerationRecord = { ...input, id: randomUUID(), createdAt: now() }
    this.db.prepare(`INSERT INTO ai_generation_records
      (id, story_id, task_type, provider_name, model, prompt_version, success, accepted, written, raw_output, error_message, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      record.id, record.storyId, record.taskType, record.providerName, record.model, record.promptVersion,
      record.success ? 1 : 0, record.accepted ? 1 : 0, record.written ? 1 : 0,
      record.rawOutput.slice(0, 200_000), record.errorMessage.slice(0, 10_000), record.createdAt
    )
    return record
  }

  setAiDecision(id: string, accepted: boolean, written: boolean): void {
    this.db.prepare('UPDATE ai_generation_records SET accepted = ?, written = ? WHERE id = ?').run(accepted ? 1 : 0, written ? 1 : 0, id)
  }

  private mapAiRecord(row: AiRecordRow): AiGenerationRecord {
    return { id: row.id, storyId: row.story_id, taskType: row.task_type, providerName: row.provider_name,
      model: row.model, promptVersion: row.prompt_version, success: Boolean(row.success), accepted: Boolean(row.accepted),
      written: Boolean(row.written), rawOutput: row.raw_output, errorMessage: row.error_message, createdAt: row.created_at }
  }
}
