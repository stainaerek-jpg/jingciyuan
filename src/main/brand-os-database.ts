import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import type { BrandOsAiRun, BrandOsCoreProposal, BrandOsKnowledgeFile, BrandOsProposalStatus, BrandOsTaskType } from '../shared/brand-os-types'

function now(): string { return new Date().toISOString() }
function parseJson<T>(value: string, fallback: T): T { try { return JSON.parse(value) as T } catch { return fallback } }

export class BrandOsDatabase {
  private readonly db: DatabaseSync
  constructor(readonly path: string) {
    this.db = new DatabaseSync(path, { timeout: 5000 })
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
    this.migrate()
  }
  close(): void { this.db.close() }
  private transact<T>(action: () => T): T {
    this.db.exec('BEGIN IMMEDIATE')
    try { const value = action(); this.db.exec('COMMIT'); return value } catch (error) { this.db.exec('ROLLBACK'); throw error }
  }
  private migrate(): void {
    this.transact(() => this.db.exec(`
      CREATE TABLE IF NOT EXISTS brand_os_documents (
        path TEXT PRIMARY KEY, title TEXT NOT NULL, kind TEXT NOT NULL, priority TEXT NOT NULL,
        hash TEXT NOT NULL, byte_size INTEGER NOT NULL, read_only INTEGER NOT NULL DEFAULT 0,
        valid INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL, warnings_json TEXT NOT NULL DEFAULT '[]', indexed_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS brand_os_core_proposals (
        id TEXT PRIMARY KEY, section_id TEXT NOT NULL, path TEXT NOT NULL, original_hash TEXT NOT NULL,
        original_content TEXT NOT NULL, proposed_content TEXT NOT NULL, reason TEXT NOT NULL,
        status TEXT NOT NULL, created_at TEXT NOT NULL, decided_at TEXT NOT NULL DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS brand_os_ai_runs (
        id TEXT PRIMARY KEY, task_type TEXT NOT NULL, prompt TEXT NOT NULL, provider_name TEXT NOT NULL,
        model TEXT NOT NULL, context_files_json TEXT NOT NULL, result_json TEXT NOT NULL DEFAULT '',
        raw_output TEXT NOT NULL DEFAULT '', success INTEGER NOT NULL, error_message TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS brand_os_settings (key TEXT PRIMARY KEY, value_json TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS idx_brand_os_documents_kind ON brand_os_documents(kind, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_brand_os_proposals_status ON brand_os_core_proposals(status, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_brand_os_ai_runs_created ON brand_os_ai_runs(created_at DESC);
    `))
  }
  replaceDocuments(files: BrandOsKnowledgeFile[]): void {
    this.transact(() => {
      this.db.exec('DELETE FROM brand_os_documents')
      const insert = this.db.prepare(`INSERT INTO brand_os_documents
        (path,title,kind,priority,hash,byte_size,read_only,valid,updated_at,warnings_json,indexed_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
      const indexedAt = now()
      for (const file of files) insert.run(file.path, file.title, file.kind, file.priority, file.hash, file.byteSize, file.readOnly ? 1 : 0, file.valid ? 1 : 0, file.updatedAt, JSON.stringify(file.warnings), indexedAt)
      this.setSettingInner('last_indexed_at', indexedAt)
    })
  }
  getSetting<T>(key: string, fallback: T): T {
    const row = this.db.prepare('SELECT value_json FROM brand_os_settings WHERE key=?').get(key) as { value_json: string } | undefined
    return row ? parseJson(row.value_json, fallback) : fallback
  }
  setSetting(key: string, value: unknown): void { this.transact(() => this.setSettingInner(key, value)) }
  private setSettingInner(key: string, value: unknown): void {
    this.db.prepare(`INSERT INTO brand_os_settings (key,value_json,updated_at) VALUES (?,?,?)
      ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_at=excluded.updated_at`).run(key, JSON.stringify(value), now())
  }
  createProposal(input: Omit<BrandOsCoreProposal, 'id' | 'status' | 'createdAt'>): BrandOsCoreProposal {
    const proposal: BrandOsCoreProposal = { ...input, id: randomUUID(), status: 'pending', createdAt: now() }
    this.transact(() => this.db.prepare(`INSERT INTO brand_os_core_proposals
      (id,section_id,path,original_hash,original_content,proposed_content,reason,status,created_at,decided_at) VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(proposal.id, proposal.sectionId, proposal.path, proposal.originalHash, proposal.originalContent, proposal.proposedContent, proposal.reason, proposal.status, proposal.createdAt, ''))
    return proposal
  }
  proposals(): BrandOsCoreProposal[] {
    const rows = this.db.prepare('SELECT * FROM brand_os_core_proposals ORDER BY created_at DESC').all() as unknown as Array<Record<string, string>>
    return rows.map((row) => ({ id: row.id, sectionId: row.section_id, path: row.path, originalHash: row.original_hash, originalContent: row.original_content, proposedContent: row.proposed_content, reason: row.reason, status: row.status as BrandOsProposalStatus, createdAt: row.created_at, decidedAt: row.decided_at || undefined }))
  }
  proposal(id: string): BrandOsCoreProposal {
    const result = this.proposals().find((item) => item.id === id)
    if (!result) throw new Error('找不到该 Core 修改提案。')
    return result
  }
  decideProposal(id: string, status: Extract<BrandOsProposalStatus, 'approved' | 'rejected'>): BrandOsCoreProposal {
    const decidedAt = now()
    this.transact(() => this.db.prepare("UPDATE brand_os_core_proposals SET status=?,decided_at=? WHERE id=? AND status='pending'").run(status, decidedAt, id))
    return this.proposal(id)
  }
  saveAiRun(input: Omit<BrandOsAiRun, 'id' | 'createdAt'>): BrandOsAiRun {
    const run: BrandOsAiRun = { ...input, id: randomUUID(), createdAt: now() }
    this.transact(() => this.db.prepare(`INSERT INTO brand_os_ai_runs
      (id,task_type,prompt,provider_name,model,context_files_json,result_json,raw_output,success,error_message,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
      .run(run.id, run.taskType, run.prompt, run.providerName, run.model, JSON.stringify(run.contextFiles), run.result ? JSON.stringify(run.result) : '', run.rawOutput, run.success ? 1 : 0, run.errorMessage, run.createdAt))
    return run
  }
  aiRuns(limit = 50): BrandOsAiRun[] {
    const rows = this.db.prepare('SELECT * FROM brand_os_ai_runs ORDER BY created_at DESC LIMIT ?').all(limit) as unknown as Array<Record<string, string | number>>
    return rows.map((row) => ({ id: String(row.id), taskType: row.task_type as BrandOsTaskType, prompt: String(row.prompt), providerName: String(row.provider_name), model: String(row.model), contextFiles: parseJson(String(row.context_files_json), []), result: row.result_json ? parseJson(String(row.result_json), undefined) : undefined, rawOutput: String(row.raw_output), success: Boolean(row.success), errorMessage: String(row.error_message), createdAt: String(row.created_at) }))
  }
  aiRun(id: string): BrandOsAiRun {
    const run = this.aiRuns(500).find((item) => item.id === id)
    if (!run) throw new Error('找不到该 AI 运行记录。')
    return run
  }
}
