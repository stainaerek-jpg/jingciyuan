import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import type {
  VosArchiveFilters, VosArchiveInput, VosArchiveObjectType, VosArchiveRecord, VosAssetFilters, VosBrandStandardSection, VosBrandStandardVersion, VosCreateBrandStandardVersionInput,
  VosCreateProductionRecordInput, VosCreateTemplateInput, VosPhotographyTemplate, VosProductionRecord,
  VosPhotographyVersion, VosSavePhotographyTemplateInput, VosSaveVisualRuleInput, VosTemplateVersion, VosUpdateAssetInput, VosUpdateTemplateInput,
  VosVisualAsset, VosVisualRule, VosVisualTemplate
} from '../shared/vos-types'

function now(): string { return new Date().toISOString() }
function parse<T>(value: unknown, fallback: T): T { try { return JSON.parse(String(value)) as T } catch { return fallback } }

type Row = Record<string, string | number | null>

export class VosDatabase {
  private readonly db: DatabaseSync

  static needsMigration(path: string): boolean {
    const db = new DatabaseSync(path, { readOnly: true, timeout: 5000 })
    try { return !db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='vos_assets'").get() }
    finally { db.close() }
  }

  constructor(readonly path: string) {
    this.db = new DatabaseSync(path, { timeout: 5000 })
    try {
      this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
      this.migrate()
    } catch (error) { this.db.close(); throw error }
  }

  close(): void { this.db.close() }

  private transact<T>(action: () => T): T {
    this.db.exec('BEGIN IMMEDIATE')
    try { const value = action(); this.db.exec('COMMIT'); return value } catch (error) { this.db.exec('ROLLBACK'); throw error }
  }

  private hasColumn(table: string, column: string): boolean {
    return (this.db.prepare(`PRAGMA table_info(${table})`).all() as unknown as Array<{ name: string }>).some((item) => item.name === column)
  }

  private addColumn(table: string, definition: string): void {
    const column = definition.trim().split(/\s+/)[0]
    if (!this.hasColumn(table, column)) this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${definition}`)
  }

  private migrate(): void {
    this.transact(() => this.db.exec(`
      CREATE TABLE IF NOT EXISTS vos_assets (
        asset_id TEXT PRIMARY KEY, hub_asset_id TEXT NOT NULL, campaign_id TEXT NOT NULL,
        asset_name TEXT NOT NULL, asset_type TEXT NOT NULL, product_id TEXT NOT NULL DEFAULT '',
        character_id TEXT NOT NULL DEFAULT '', template_id TEXT NOT NULL DEFAULT '', shot_type TEXT NOT NULL DEFAULT '',
        source_type TEXT NOT NULL, status TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '', published_at TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        FOREIGN KEY (hub_asset_id) REFERENCES assets(id)
      );
      CREATE TABLE IF NOT EXISTS vos_visual_rules (
        campaign_id TEXT PRIMARY KEY, visual_keywords_json TEXT NOT NULL DEFAULT '[]', visual_goal TEXT NOT NULL DEFAULT '',
        visual_motifs_json TEXT NOT NULL DEFAULT '[]', color_palette_json TEXT NOT NULL DEFAULT '[]',
        typography_notes TEXT NOT NULL DEFAULT '', layout_notes TEXT NOT NULL DEFAULT '', photography_notes TEXT NOT NULL DEFAULT '',
        prohibited_elements_json TEXT NOT NULL DEFAULT '[]', notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS vos_templates (
        template_id TEXT PRIMARY KEY, template_name TEXT NOT NULL, template_type TEXT NOT NULL, template_scope TEXT NOT NULL,
        campaign_id TEXT NOT NULL DEFAULT '', parent_template_id TEXT NOT NULL DEFAULT '', ratio TEXT NOT NULL DEFAULT '',
        canvas_width INTEGER NOT NULL DEFAULT 0, canvas_height INTEGER NOT NULL DEFAULT 0, layout_description TEXT NOT NULL DEFAULT '',
        title_area TEXT NOT NULL DEFAULT '', product_area TEXT NOT NULL DEFAULT '', copy_area TEXT NOT NULL DEFAULT '', logo_area TEXT NOT NULL DEFAULT '',
        typography_rule TEXT NOT NULL DEFAULT '', spacing_rule TEXT NOT NULL DEFAULT '', visual_example_asset_id TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'active', version INTEGER NOT NULL DEFAULT 1, last_change_note TEXT NOT NULL DEFAULT '初始版本', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS vos_template_versions (
        id TEXT PRIMARY KEY, template_id TEXT NOT NULL, version INTEGER NOT NULL, snapshot_json TEXT NOT NULL,
        change_summary TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(template_id, version)
      );
      CREATE TABLE IF NOT EXISTS vos_photography_templates (
        photography_template_id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL DEFAULT '', shot_type TEXT NOT NULL,
        camera_angle TEXT NOT NULL DEFAULT '', background TEXT NOT NULL DEFAULT '', lighting TEXT NOT NULL DEFAULT '', distance TEXT NOT NULL DEFAULT '',
        composition TEXT NOT NULL DEFAULT '', required_details_json TEXT NOT NULL DEFAULT '[]', example_asset_id TEXT NOT NULL DEFAULT '',
        correct_example_asset_ids_json TEXT NOT NULL DEFAULT '[]', incorrect_example_asset_ids_json TEXT NOT NULL DEFAULT '[]',
        notes TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'active', version INTEGER NOT NULL DEFAULT 1,
        last_change_note TEXT NOT NULL DEFAULT '初始版本', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS vos_photography_versions (
        id TEXT PRIMARY KEY, photography_template_id TEXT NOT NULL, version INTEGER NOT NULL, snapshot_json TEXT NOT NULL,
        change_note TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(photography_template_id, version)
      );
      CREATE TABLE IF NOT EXISTS vos_brand_standard_versions (
        id TEXT PRIMARY KEY, section TEXT NOT NULL, title TEXT NOT NULL, rules_json TEXT NOT NULL,
        object_id TEXT NOT NULL DEFAULT '', asset_references_json TEXT NOT NULL DEFAULT '[]', application_examples_json TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'active', version INTEGER NOT NULL, change_summary TEXT NOT NULL,
        created_at TEXT NOT NULL, UNIQUE(section, version)
      );
      CREATE TABLE IF NOT EXISTS vos_archives (
        record_id TEXT PRIMARY KEY, object_type TEXT NOT NULL, object_id TEXT NOT NULL, object_version INTEGER NOT NULL DEFAULT 1,
        object_name TEXT NOT NULL, archive_type TEXT NOT NULL, reason TEXT NOT NULL, previous_status TEXT NOT NULL,
        archived_at TEXT NOT NULL, restored_at TEXT NOT NULL DEFAULT '', restore_note TEXT NOT NULL DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS vos_production_records (
        record_id TEXT PRIMARY KEY, asset_id TEXT NOT NULL, production_method TEXT NOT NULL, model_name TEXT NOT NULL DEFAULT '',
        prompt TEXT NOT NULL DEFAULT '', parameters_json TEXT NOT NULL DEFAULT '{}', input_assets_json TEXT NOT NULL DEFAULT '[]',
        notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, FOREIGN KEY (asset_id) REFERENCES vos_assets(asset_id)
      );
      CREATE INDEX IF NOT EXISTS idx_vos_assets_campaign ON vos_assets(campaign_id, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_vos_assets_product ON vos_assets(product_id, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_vos_assets_filters ON vos_assets(asset_type, source_type, status);
      CREATE INDEX IF NOT EXISTS idx_vos_templates_scope ON vos_templates(template_scope, campaign_id, status);
      CREATE INDEX IF NOT EXISTS idx_vos_records_asset ON vos_production_records(asset_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_vos_archives_lookup ON vos_archives(archive_type,object_type,archived_at DESC);
    `))
    this.transact(() => {
      this.addColumn('vos_templates', "last_change_note TEXT NOT NULL DEFAULT '初始版本'")
      this.addColumn('vos_photography_templates', "correct_example_asset_ids_json TEXT NOT NULL DEFAULT '[]'")
      this.addColumn('vos_photography_templates', "incorrect_example_asset_ids_json TEXT NOT NULL DEFAULT '[]'")
      this.addColumn('vos_photography_templates', 'version INTEGER NOT NULL DEFAULT 1')
      this.addColumn('vos_photography_templates', "last_change_note TEXT NOT NULL DEFAULT '初始版本'")
      this.addColumn('vos_brand_standard_versions', "object_id TEXT NOT NULL DEFAULT ''")
      this.addColumn('vos_brand_standard_versions', "application_examples_json TEXT NOT NULL DEFAULT '[]'")
      this.addColumn('vos_brand_standard_versions', "status TEXT NOT NULL DEFAULT 'active'")
      this.db.exec(`
        UPDATE vos_assets SET status='active' WHERE status IN ('draft','approved','published');
        UPDATE vos_assets SET status='archive' WHERE status='archived';
        UPDATE vos_templates SET status='archive' WHERE status='archived';
        UPDATE vos_photography_templates SET status='archive' WHERE status='archived';
        UPDATE vos_brand_standard_versions SET object_id=section WHERE object_id='';
      `)
      const sections = this.db.prepare('SELECT DISTINCT section FROM vos_brand_standard_versions').all() as unknown as Array<{ section: string }>
      for (const { section } of sections) {
        this.db.prepare("UPDATE vos_brand_standard_versions SET status='archive' WHERE section=?").run(section)
        this.db.prepare("UPDATE vos_brand_standard_versions SET status='active' WHERE id=(SELECT id FROM vos_brand_standard_versions WHERE section=? ORDER BY version DESC LIMIT 1)").run(section)
      }
    })
  }

  createAsset(input: Omit<VosVisualAsset, 'assetId' | 'assetNo' | 'previewFileId' | 'fileReference' | 'currentVersion' | 'versionCount' | 'createdAt' | 'updatedAt'>): VosVisualAsset {
    const assetId = randomUUID(); const stamp = now()
    this.transact(() => this.db.prepare(`INSERT INTO vos_assets
      (asset_id,hub_asset_id,campaign_id,asset_name,asset_type,product_id,character_id,template_id,shot_type,source_type,status,notes,published_at,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(assetId, input.hubAssetId, input.campaignId, input.assetName, input.assetType, input.productId,
      input.characterId, input.templateId, input.shotType, input.sourceType, input.status, input.notes, '', stamp, stamp))
    return this.asset(assetId)
  }

  assets(filters: VosAssetFilters = {}): VosVisualAsset[] {
    const clauses = ['a.deleted_at IS NULL']; const params: Array<string | number> = []
    if (filters.campaignId) { clauses.push('v.campaign_id=?'); params.push(filters.campaignId) }
    if (filters.assetType) { clauses.push('v.asset_type=?'); params.push(filters.assetType) }
    if (filters.productId) { clauses.push('v.product_id=?'); params.push(filters.productId) }
    if (filters.sourceType) { clauses.push('v.source_type=?'); params.push(filters.sourceType) }
    if (filters.status) { clauses.push('v.status=?'); params.push(filters.status) }
    else if (filters.status === undefined) clauses.push("v.status='active'")
    if (filters.query) { const query = `%${filters.query}%`; clauses.push('(v.asset_name LIKE ? OR v.asset_id LIKE ? OR a.asset_no LIKE ?)'); params.push(query, query, query) }
    params.push(filters.limit ?? 500)
    const rows = this.db.prepare(`${this.assetSelect()} WHERE ${clauses.join(' AND ')} ORDER BY v.updated_at DESC LIMIT ?`).all(...params) as unknown as Row[]
    return rows.map((row) => this.mapAsset(row))
  }

  asset(assetId: string): VosVisualAsset {
    const row = this.db.prepare(`${this.assetSelect()} WHERE v.asset_id=?`).get(assetId) as Row | undefined
    if (!row) throw new Error('找不到该 VOS 视觉资产。')
    return this.mapAsset(row)
  }

  private assetSelect(): string {
    return `SELECT v.*, a.asset_no,
      (SELECT af.id FROM asset_files af JOIN asset_versions av ON av.id=af.version_id WHERE af.asset_id=v.hub_asset_id AND af.role IN ('thumbnail','preview') ORDER BY av.is_best DESC,CASE af.role WHEN 'thumbnail' THEN 0 ELSE 1 END,av.version_number DESC LIMIT 1) AS preview_file_id,
      (SELECT COALESCE(af.relative_path,af.absolute_path,af.filename) FROM asset_files af JOIN asset_versions av ON av.id=af.version_id WHERE af.asset_id=v.hub_asset_id AND af.role='original' ORDER BY av.is_best DESC,av.version_number DESC LIMIT 1) AS file_reference,
      (SELECT COALESCE(MAX(av.version_number),1) FROM asset_versions av WHERE av.asset_id=v.hub_asset_id) AS current_version,
      (SELECT COUNT(*) FROM asset_versions av WHERE av.asset_id=v.hub_asset_id) AS version_count
      FROM vos_assets v JOIN assets a ON a.id=v.hub_asset_id`
  }

  private mapAsset(row: Row): VosVisualAsset {
    return {
      assetId: String(row.asset_id), hubAssetId: String(row.hub_asset_id), assetNo: String(row.asset_no), campaignId: String(row.campaign_id),
      assetName: String(row.asset_name), assetType: String(row.asset_type) as VosVisualAsset['assetType'], productId: String(row.product_id),
      characterId: String(row.character_id), templateId: String(row.template_id), shotType: String(row.shot_type) as VosVisualAsset['shotType'],
      sourceType: String(row.source_type) as VosVisualAsset['sourceType'], status: String(row.status) as VosVisualAsset['status'], notes: String(row.notes),
      publishedAt: String(row.published_at), previewFileId: row.preview_file_id ? String(row.preview_file_id) : undefined,
      fileReference: String(row.file_reference ?? ''), currentVersion: Number(row.current_version || 1), versionCount: Number(row.version_count), createdAt: String(row.created_at), updatedAt: String(row.updated_at)
    }
  }

  updateAsset(input: VosUpdateAssetInput): VosVisualAsset {
    const fields: string[] = []; const values: Array<string | number> = []
    const mapping: Array<[keyof VosUpdateAssetInput, string]> = [['assetName','asset_name'],['assetType','asset_type'],['productId','product_id'],['characterId','character_id'],['templateId','template_id'],['shotType','shot_type'],['sourceType','source_type'],['status','status'],['notes','notes']]
    for (const [key, column] of mapping) if (input[key] !== undefined) { fields.push(`${column}=?`); values.push(input[key] as string) }
    if (fields.length) { fields.push('updated_at=?'); values.push(now(), input.assetId); this.transact(() => this.db.prepare(`UPDATE vos_assets SET ${fields.join(',')} WHERE asset_id=?`).run(...values)) }
    return this.asset(input.assetId)
  }

  visualRule(campaignId: string): VosVisualRule | undefined {
    const row = this.db.prepare('SELECT * FROM vos_visual_rules WHERE campaign_id=?').get(campaignId) as Row | undefined
    return row ? this.mapRule(row) : undefined
  }

  saveVisualRule(input: VosSaveVisualRuleInput): VosVisualRule {
    const stamp = now(); const exists = this.visualRule(input.campaignId)
    this.transact(() => this.db.prepare(`INSERT INTO vos_visual_rules
      (campaign_id,visual_keywords_json,visual_goal,visual_motifs_json,color_palette_json,typography_notes,layout_notes,photography_notes,prohibited_elements_json,notes,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(campaign_id) DO UPDATE SET visual_keywords_json=excluded.visual_keywords_json,visual_goal=excluded.visual_goal,
      visual_motifs_json=excluded.visual_motifs_json,color_palette_json=excluded.color_palette_json,typography_notes=excluded.typography_notes,
      layout_notes=excluded.layout_notes,photography_notes=excluded.photography_notes,prohibited_elements_json=excluded.prohibited_elements_json,notes=excluded.notes,updated_at=excluded.updated_at`)
      .run(input.campaignId, JSON.stringify(input.visualKeywords), input.visualGoal, JSON.stringify(input.visualMotifs), JSON.stringify(input.colorPalette), input.typographyNotes,
        input.layoutNotes, input.photographyNotes, JSON.stringify(input.prohibitedElements), input.notes, exists?.createdAt ?? stamp, stamp))
    return this.visualRule(input.campaignId)!
  }

  private mapRule(row: Row): VosVisualRule {
    return { campaignId: String(row.campaign_id), visualKeywords: parse(row.visual_keywords_json, []), visualGoal: String(row.visual_goal), visualMotifs: parse(row.visual_motifs_json, []),
      colorPalette: parse(row.color_palette_json, []), typographyNotes: String(row.typography_notes), layoutNotes: String(row.layout_notes), photographyNotes: String(row.photography_notes),
      prohibitedElements: parse(row.prohibited_elements_json, []), notes: String(row.notes), createdAt: String(row.created_at), updatedAt: String(row.updated_at) }
  }

  templates(scope?: string, campaignId?: string): VosVisualTemplate[] {
    const clauses: string[] = ["status='active'"]; const params: string[] = []
    if (scope) { clauses.push('template_scope=?'); params.push(scope) }
    if (campaignId) { clauses.push("(template_scope='global' OR campaign_id=?)"); params.push(campaignId) }
    const rows = this.db.prepare(`SELECT * FROM vos_templates${clauses.length ? ` WHERE ${clauses.join(' AND ')}` : ''} ORDER BY template_scope DESC,updated_at DESC`).all(...params) as unknown as Row[]
    return rows.map((row) => this.mapTemplate(row))
  }

  template(id: string): VosVisualTemplate {
    const row = this.db.prepare('SELECT * FROM vos_templates WHERE template_id=?').get(id) as Row | undefined
    if (!row) throw new Error('找不到该视觉模板。')
    return this.mapTemplate(row)
  }

  createTemplate(input: VosCreateTemplateInput): VosVisualTemplate {
    const templateId = input.templateId || `tpl-${randomUUID()}`; const stamp = now()
    this.transact(() => this.db.prepare(`INSERT INTO vos_templates
      (template_id,template_name,template_type,template_scope,campaign_id,parent_template_id,ratio,canvas_width,canvas_height,layout_description,title_area,product_area,copy_area,logo_area,typography_rule,spacing_rule,visual_example_asset_id,status,version,last_change_note,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?)`).run(templateId, input.templateName, input.templateType, input.templateScope, input.campaignId,
      input.parentTemplateId ?? '', input.ratio, input.canvasWidth, input.canvasHeight, input.layoutDescription, input.titleArea, input.productArea, input.copyArea,
      input.logoArea, input.typographyRule, input.spacingRule, input.visualExampleAssetId, input.status, input.changeNote, stamp, stamp))
    return this.template(templateId)
  }

  updateTemplate(input: VosUpdateTemplateInput): VosVisualTemplate {
    const current = this.template(input.templateId); const snapshot = JSON.stringify(current); const nextVersion = current.version + 1
    if (current.status !== 'active') throw new Error('已归档模板必须先恢复，才能升级版本。')
    const fields: string[] = []; const values: Array<string | number> = []
    const mapping: Array<[keyof VosUpdateTemplateInput, string]> = [['templateName','template_name'],['templateType','template_type'],['ratio','ratio'],['canvasWidth','canvas_width'],['canvasHeight','canvas_height'],['layoutDescription','layout_description'],['titleArea','title_area'],['productArea','product_area'],['copyArea','copy_area'],['logoArea','logo_area'],['typographyRule','typography_rule'],['spacingRule','spacing_rule'],['visualExampleAssetId','visual_example_asset_id']]
    for (const [key, column] of mapping) if (input[key] !== undefined) { fields.push(`${column}=?`); values.push(input[key] as string | number) }
    this.transact(() => {
      this.db.prepare('INSERT INTO vos_template_versions (id,template_id,version,snapshot_json,change_summary,created_at) VALUES (?,?,?,?,?,?)').run(randomUUID(), current.templateId, current.version, snapshot, input.changeNote, now())
      this.insertArchive('template_version', current.templateId, current.version, current.templateName, 'normal', `升级至 v${nextVersion}：${input.changeNote}`, current.status)
      this.db.prepare(`UPDATE vos_templates SET ${fields.length ? `${fields.join(',')},` : ''}version=?,last_change_note=?,updated_at=? WHERE template_id=?`).run(...values, nextVersion, input.changeNote, now(), current.templateId)
    })
    return this.template(current.templateId)
  }

  private mapTemplate(row: Row): VosVisualTemplate {
    return { templateId: String(row.template_id), templateName: String(row.template_name), templateType: String(row.template_type) as VosVisualTemplate['templateType'],
      templateScope: String(row.template_scope) as VosVisualTemplate['templateScope'], campaignId: String(row.campaign_id), parentTemplateId: String(row.parent_template_id), ratio: String(row.ratio),
      canvasWidth: Number(row.canvas_width), canvasHeight: Number(row.canvas_height), layoutDescription: String(row.layout_description), titleArea: String(row.title_area),
      productArea: String(row.product_area), copyArea: String(row.copy_area), logoArea: String(row.logo_area), typographyRule: String(row.typography_rule), spacingRule: String(row.spacing_rule),
      visualExampleAssetId: String(row.visual_example_asset_id), status: String(row.status) as VosVisualTemplate['status'], version: Number(row.version), changeNote: String(row.last_change_note || '初始版本'), createdAt: String(row.created_at), updatedAt: String(row.updated_at) }
  }

  templateHistory(templateId: string): VosTemplateVersion[] {
    const current = this.template(templateId)
    const previous = (this.db.prepare('SELECT * FROM vos_template_versions WHERE template_id=? ORDER BY version DESC').all(templateId) as unknown as Row[]).map((row) => ({
      id: String(row.id), templateId, version: Number(row.version), snapshot: parse(row.snapshot_json, current), changeNote: String(row.change_summary), current: false, createdAt: String(row.created_at)
    }))
    return [{ id: `current-${templateId}`, templateId, version: current.version, snapshot: current, changeNote: current.changeNote, current: true, createdAt: current.updatedAt }, ...previous]
  }

  photographyTemplates(): VosPhotographyTemplate[] {
    return (this.db.prepare("SELECT * FROM vos_photography_templates WHERE status='active' ORDER BY name").all() as unknown as Row[]).map((row) => this.mapPhotography(row))
  }

  savePhotographyTemplate(input: VosSavePhotographyTemplateInput): VosPhotographyTemplate {
    const id = input.photographyTemplateId || `photo-${randomUUID()}`; const stamp = now()
    const current = input.photographyTemplateId ? this.photographyTemplate(id) : undefined
    if (current?.status !== undefined && current.status !== 'active') throw new Error('已归档摄影规范必须先恢复，才能升级版本。')
    this.transact(() => {
      if (current) {
        this.db.prepare('INSERT INTO vos_photography_versions (id,photography_template_id,version,snapshot_json,change_note,created_at) VALUES (?,?,?,?,?,?)')
          .run(randomUUID(), id, current.version, JSON.stringify(current), input.changeNote, stamp)
        this.insertArchive('photography_standard_version', id, current.version, current.name, 'normal', `升级至 v${current.version + 1}：${input.changeNote}`, current.status)
      }
      this.db.prepare(`INSERT INTO vos_photography_templates
        (photography_template_id,name,category,shot_type,camera_angle,background,lighting,distance,composition,required_details_json,example_asset_id,correct_example_asset_ids_json,incorrect_example_asset_ids_json,notes,status,version,last_change_note,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(photography_template_id) DO UPDATE SET name=excluded.name,category=excluded.category,shot_type=excluded.shot_type,
        camera_angle=excluded.camera_angle,background=excluded.background,lighting=excluded.lighting,distance=excluded.distance,composition=excluded.composition,
        required_details_json=excluded.required_details_json,correct_example_asset_ids_json=excluded.correct_example_asset_ids_json,
        incorrect_example_asset_ids_json=excluded.incorrect_example_asset_ids_json,notes=excluded.notes,status='active',version=excluded.version,last_change_note=excluded.last_change_note,updated_at=excluded.updated_at`)
        .run(id, input.name, input.category, input.shotType, input.cameraAngle, input.background, input.lighting, input.distance, input.composition,
          JSON.stringify(input.requiredDetails), input.correctExampleAssetIds[0] ?? '', JSON.stringify(input.correctExampleAssetIds), JSON.stringify(input.incorrectExampleAssetIds),
          input.notes, 'active', current ? current.version + 1 : 1, input.changeNote, current?.createdAt ?? stamp, stamp)
    })
    return this.photographyTemplates().find((item) => item.photographyTemplateId === id)!
  }

  photographyTemplate(id: string): VosPhotographyTemplate {
    const row = this.db.prepare('SELECT * FROM vos_photography_templates WHERE photography_template_id=?').get(id) as Row | undefined
    if (!row) throw new Error('找不到该摄影规范。')
    return this.mapPhotography(row)
  }

  private mapPhotography(row: Row): VosPhotographyTemplate {
    return { photographyTemplateId: String(row.photography_template_id), name: String(row.name), category: String(row.category), shotType: String(row.shot_type) as VosPhotographyTemplate['shotType'],
      cameraAngle: String(row.camera_angle), background: String(row.background), lighting: String(row.lighting), distance: String(row.distance), composition: String(row.composition),
      requiredDetails: parse(row.required_details_json, []), correctExampleAssetIds: parse(row.correct_example_asset_ids_json, String(row.example_asset_id) ? [String(row.example_asset_id)] : []),
      incorrectExampleAssetIds: parse(row.incorrect_example_asset_ids_json, []), notes: String(row.notes), status: String(row.status) as VosPhotographyTemplate['status'],
      version: Number(row.version || 1), changeNote: String(row.last_change_note || '初始版本'), createdAt: String(row.created_at), updatedAt: String(row.updated_at) }
  }

  photographyHistory(id: string): VosPhotographyVersion[] {
    const current = this.photographyTemplate(id)
    const previous = (this.db.prepare('SELECT * FROM vos_photography_versions WHERE photography_template_id=? ORDER BY version DESC').all(id) as unknown as Row[]).map((row) => ({
      id: String(row.id), photographyTemplateId: id, version: Number(row.version), snapshot: parse(row.snapshot_json, current), changeNote: String(row.change_note), current: false, createdAt: String(row.created_at)
    }))
    return [{ id: `current-${id}`, photographyTemplateId: id, version: current.version, snapshot: current, changeNote: current.changeNote, current: true, createdAt: current.updatedAt }, ...previous]
  }

  createStandardVersion(input: VosCreateBrandStandardVersionInput): VosBrandStandardVersion {
    const row = this.db.prepare('SELECT COALESCE(MAX(version),0) AS version FROM vos_brand_standard_versions WHERE section=?').get(input.section) as { version: number }
    const current = this.latestStandards().find((item) => item.section === input.section)
    const item: VosBrandStandardVersion = { ...input, id: randomUUID(), objectId: input.section, status: 'active', version: Number(row.version) + 1, createdAt: now() }
    this.transact(() => {
      if (current) {
        this.db.prepare("UPDATE vos_brand_standard_versions SET status='archive' WHERE id=?").run(current.id)
        this.insertArchive('brand_standard_version', current.objectId, current.version, current.title, 'normal', `升级至 v${item.version}：${input.changeSummary}`, current.status)
      }
      this.db.prepare(`INSERT INTO vos_brand_standard_versions (id,section,title,rules_json,object_id,asset_references_json,application_examples_json,status,version,change_summary,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
        .run(item.id, item.section, item.title, JSON.stringify(item.rules), item.objectId, JSON.stringify(item.assetReferences), JSON.stringify(item.applicationExampleAssetIds), item.status, item.version, item.changeSummary, item.createdAt)
    })
    return item
  }

  standardHistory(section?: VosBrandStandardSection): VosBrandStandardVersion[] {
    const rows = this.db.prepare(`SELECT * FROM vos_brand_standard_versions${section ? ' WHERE section=?' : ''} ORDER BY section,version DESC`).all(...(section ? [section] : [])) as unknown as Row[]
    return rows.map((row) => ({ id: String(row.id), objectId: String(row.object_id || row.section), section: String(row.section) as VosBrandStandardSection, title: String(row.title), rules: parse(row.rules_json, []),
      assetReferences: parse(row.asset_references_json, []), applicationExampleAssetIds: parse(row.application_examples_json, []), status: String(row.status) as VosBrandStandardVersion['status'],
      version: Number(row.version), changeSummary: String(row.change_summary), createdAt: String(row.created_at) }))
  }

  latestStandards(): VosBrandStandardVersion[] {
    return this.standardHistory().filter((item) => item.status === 'active').filter((item, index, all) => all.findIndex((candidate) => candidate.section === item.section) === index)
  }

  private insertArchive(objectType: VosArchiveObjectType, objectId: string, objectVersion: number, objectName: string, archiveType: 'normal' | 'error', reason: string, previousStatus: 'active' | 'archive'): VosArchiveRecord {
    const item: VosArchiveRecord = {
      recordId: randomUUID(), objectType, objectId, objectVersion, objectName, archiveType, reason,
      previousStatus, archivedAt: now(), restoredAt: '', restoreNote: ''
    }
    this.db.prepare(`INSERT INTO vos_archives
      (record_id,object_type,object_id,object_version,object_name,archive_type,reason,previous_status,archived_at,restored_at,restore_note)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(item.recordId, item.objectType, item.objectId, item.objectVersion, item.objectName, item.archiveType, item.reason, item.previousStatus, item.archivedAt, '', '')
    return item
  }

  archive(input: VosArchiveInput): VosArchiveRecord {
    let record: VosArchiveRecord | undefined
    this.transact(() => {
      if (input.objectType === 'asset') {
        const item = this.asset(input.objectId)
        if (item.status !== 'active') throw new Error('该视觉资产已经归档。')
        this.db.prepare("UPDATE vos_assets SET status='archive',updated_at=? WHERE asset_id=?").run(now(), item.assetId)
        record = this.insertArchive('asset', item.assetId, item.currentVersion, item.assetName, input.archiveType, input.reason, item.status)
      } else if (input.objectType === 'template') {
        const item = this.template(input.objectId)
        if (item.status !== 'active') throw new Error('该模板已经归档。')
        this.db.prepare("UPDATE vos_templates SET status='archive',updated_at=? WHERE template_id=?").run(now(), item.templateId)
        record = this.insertArchive('template', item.templateId, item.version, item.templateName, input.archiveType, input.reason, item.status)
      } else if (input.objectType === 'brand_standard') {
        const item = this.latestStandards().find((candidate) => candidate.objectId === input.objectId)
        if (!item) throw new Error('找不到当前 Active 品牌视觉规范。')
        this.db.prepare("UPDATE vos_brand_standard_versions SET status='archive' WHERE id=?").run(item.id)
        record = this.insertArchive('brand_standard', item.objectId, item.version, item.title, input.archiveType, input.reason, item.status)
      } else {
        const item = this.photographyTemplate(input.objectId)
        if (item.status !== 'active') throw new Error('该摄影规范已经归档。')
        this.db.prepare("UPDATE vos_photography_templates SET status='archive',updated_at=? WHERE photography_template_id=?").run(now(), item.photographyTemplateId)
        record = this.insertArchive('photography_standard', item.photographyTemplateId, item.version, item.name, input.archiveType, input.reason, item.status)
      }
    })
    return record!
  }

  archives(filters: VosArchiveFilters = {}): VosArchiveRecord[] {
    const clauses: string[] = []; const params: Array<string | number> = []
    if (filters.archiveType) { clauses.push('archive_type=?'); params.push(filters.archiveType) }
    if (filters.objectType) { clauses.push('object_type=?'); params.push(filters.objectType) }
    if (!filters.includeRestored) clauses.push("restored_at=''")
    if (filters.query) { const query = `%${filters.query}%`; clauses.push('(object_name LIKE ? OR object_id LIKE ? OR reason LIKE ?)'); params.push(query, query, query) }
    const rows = this.db.prepare(`SELECT * FROM vos_archives${clauses.length ? ` WHERE ${clauses.join(' AND ')}` : ''} ORDER BY archived_at DESC`).all(...params) as unknown as Row[]
    return rows.map((row) => ({
      recordId: String(row.record_id), objectType: String(row.object_type) as VosArchiveObjectType, objectId: String(row.object_id), objectVersion: Number(row.object_version),
      objectName: String(row.object_name), archiveType: String(row.archive_type) as VosArchiveRecord['archiveType'], reason: String(row.reason),
      previousStatus: String(row.previous_status) as VosArchiveRecord['previousStatus'], archivedAt: String(row.archived_at), restoredAt: String(row.restored_at), restoreNote: String(row.restore_note)
    }))
  }

  restoreArchive(recordId: string): VosArchiveRecord {
    const record = this.archives({ includeRestored: true }).find((item) => item.recordId === recordId)
    if (!record) throw new Error('找不到该归档记录。')
    if (record.restoredAt) throw new Error('该归档记录已经恢复。')
    const restoreNote = `从 ${record.archiveType === 'normal' ? '正常' : '异常'}归档恢复 v${record.objectVersion}`
    if (record.objectType === 'asset') {
      this.transact(() => this.db.prepare("UPDATE vos_assets SET status='active',updated_at=? WHERE asset_id=?").run(now(), record.objectId))
    } else if (record.objectType === 'template') {
      this.transact(() => this.db.prepare("UPDATE vos_templates SET status='active',updated_at=? WHERE template_id=?").run(now(), record.objectId))
    } else if (record.objectType === 'template_version') {
      const version = this.templateHistory(record.objectId).find((item) => item.version === record.objectVersion)
      if (!version) throw new Error('归档对应的模板版本快照不存在。')
      const snapshot = version.snapshot
      this.updateTemplate({ templateId: record.objectId, templateName: snapshot.templateName, templateType: snapshot.templateType, ratio: snapshot.ratio, canvasWidth: snapshot.canvasWidth,
        canvasHeight: snapshot.canvasHeight, layoutDescription: snapshot.layoutDescription, titleArea: snapshot.titleArea, productArea: snapshot.productArea, copyArea: snapshot.copyArea,
        logoArea: snapshot.logoArea, typographyRule: snapshot.typographyRule, spacingRule: snapshot.spacingRule, visualExampleAssetId: snapshot.visualExampleAssetId, changeNote: restoreNote })
    } else if (record.objectType === 'brand_standard' || record.objectType === 'brand_standard_version') {
      const source = this.standardHistory(record.objectId as VosBrandStandardSection).find((item) => item.version === record.objectVersion)
      if (!source) throw new Error('归档对应的品牌视觉规范版本不存在。')
      this.createStandardVersion({ section: source.section, title: source.title, rules: source.rules, assetReferences: source.assetReferences, applicationExampleAssetIds: source.applicationExampleAssetIds, changeSummary: restoreNote })
    } else if (record.objectType === 'photography_standard') {
      this.transact(() => this.db.prepare("UPDATE vos_photography_templates SET status='active',updated_at=? WHERE photography_template_id=?").run(now(), record.objectId))
    } else {
      const source = this.photographyHistory(record.objectId).find((item) => item.version === record.objectVersion)
      if (!source) throw new Error('归档对应的摄影规范版本不存在。')
      this.savePhotographyTemplate({ ...source.snapshot, photographyTemplateId: record.objectId, status: 'active', changeNote: restoreNote })
    }
    const restoredAt = now()
    this.transact(() => this.db.prepare('UPDATE vos_archives SET restored_at=?,restore_note=? WHERE record_id=?').run(restoredAt, restoreNote, record.recordId))
    return { ...record, restoredAt, restoreNote }
  }

  createRecord(input: VosCreateProductionRecordInput): VosProductionRecord {
    this.asset(input.assetId)
    const item: VosProductionRecord = { ...input, recordId: randomUUID(), createdAt: now() }
    this.transact(() => this.db.prepare(`INSERT INTO vos_production_records (record_id,asset_id,production_method,model_name,prompt,parameters_json,input_assets_json,notes,created_at) VALUES (?,?,?,?,?,?,?,?,?)`)
      .run(item.recordId, item.assetId, item.productionMethod, item.modelName, item.prompt, JSON.stringify(item.parameters), JSON.stringify(item.inputAssets), item.notes, item.createdAt))
    return item
  }

  records(assetId?: string, campaignId?: string): VosProductionRecord[] {
    const clauses: string[] = []; const params: string[] = []
    if (assetId) { clauses.push('r.asset_id=?'); params.push(assetId) }
    if (campaignId) { clauses.push('v.campaign_id=?'); params.push(campaignId) }
    const rows = this.db.prepare(`SELECT r.* FROM vos_production_records r JOIN vos_assets v ON v.asset_id=r.asset_id${clauses.length ? ` WHERE ${clauses.join(' AND ')}` : ''} ORDER BY r.created_at DESC`).all(...params) as unknown as Row[]
    return rows.map((row) => ({ recordId: String(row.record_id), assetId: String(row.asset_id), productionMethod: String(row.production_method), modelName: String(row.model_name),
      prompt: String(row.prompt), parameters: parse(row.parameters_json, {}), inputAssets: parse(row.input_assets_json, []), notes: String(row.notes), createdAt: String(row.created_at) }))
  }

  countsByCampaign(campaignId: string): Array<{ type: VosVisualAsset['assetType']; count: number }> {
    return (this.db.prepare("SELECT asset_type AS type,COUNT(*) AS count FROM vos_assets WHERE campaign_id=? AND status='active' GROUP BY asset_type ORDER BY count DESC").all(campaignId) as unknown as Array<{ type: VosVisualAsset['assetType']; count: number }>)
      .map((item) => ({ type: item.type, count: Number(item.count) }))
  }
}
