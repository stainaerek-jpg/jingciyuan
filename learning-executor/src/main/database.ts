import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type {
  AppOverview,
  AtomicCapabilityStatus,
  CapabilityAssessmentResult,
  CapabilityGuidedCoursePackage,
  CapabilitySystemPackage,
  CompleteTaskInput,
  CompleteReviewInput,
  FeedbackMode,
  FocusMode,
  FocusSessionSnapshot,
  GuidedCompletionResult,
  GuidedCourseProgress,
  GuidedFeedbackInput,
  GuidedFeedbackResult,
  GuidedSessionItem,
  ImportablePackage,
  ImportPreview,
  LearningPlanPackage,
  LearningCockpit,
  LearningRecordItem,
  PlanListItem,
  PlanPauseState,
  PlanWorkspace,
  ReviewFeedback,
  ReviewItem,
  ReviewWorkspace,
  SchedulePreview,
  TaskExecutionItem,
  TaskStatus,
  TodayWorkspace
} from '../shared/types'

const json = (value: unknown): string => JSON.stringify(value ?? {})
const now = (): string => new Date().toISOString()
const localDate = (): string => {
  const value = new Date()
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const isLocalDate = (value: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).valueOf())
const addDays = (value: string, offset: number): string => {
  const date = new Date(`${value}T12:00:00`)
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const differenceInDays = (from: string, to: string): number => Math.max(0, Math.round(
  (new Date(`${to}T12:00:00`).valueOf() - new Date(`${from}T12:00:00`).valueOf()) / 86_400_000
))
const weekday = (value: string): number => {
  const day = new Date(`${value}T12:00:00`).getDay()
  return day === 0 ? 7 : day
}
const weekStart = (value: string): string => addDays(value, -(weekday(value) - 1))
const parseArray = <T>(value: string | null | undefined): T[] => {
  if (!value) return []
  const parsed = JSON.parse(value) as unknown
  return Array.isArray(parsed) ? parsed as T[] : []
}
const isCapabilitySystemPackage = (value: ImportablePackage): value is CapabilitySystemPackage =>
  typeof value.capabilitySystem === 'object' && value.capabilitySystem !== null
const isCapabilityGuidedCoursePackage = (value: ImportablePackage): value is CapabilityGuidedCoursePackage =>
  'executionMode' in value && value.executionMode === 'capability_guided' && 'course' in value

export interface ImportRunRecord {
  id: string
  status: string
  normalizedJson: string | null
  previewJson: string
  sourceRevisionId: string
}

export class LearningDatabase {
  private readonly db: DatabaseSync
  private readonly schedulePreviews = new Map<string, SchedulePreview>()

  constructor(databasePath: string) {
    mkdirSync(dirname(databasePath), { recursive: true })
    this.db = new DatabaseSync(databasePath)
    this.db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;')
    this.migrate()
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TEXT NOT NULL
      );
    `)
    const version = this.db.prepare('SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations').get() as { version: number }
    if (version.version < 1) {
      this.db.exec('BEGIN IMMEDIATE')
      try {
      this.db.exec(`
        CREATE TABLE app_settings (
          key TEXT PRIMARY KEY,
          value_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE sources (
          id TEXT PRIMARY KEY,
          kind TEXT NOT NULL,
          display_name TEXT NOT NULL,
          locator_json TEXT NOT NULL,
          authorized_root TEXT,
          last_checked_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE source_revisions (
          id TEXT PRIMARY KEY,
          source_id TEXT NOT NULL REFERENCES sources(id),
          sha256 TEXT NOT NULL,
          modified_at TEXT,
          size_bytes INTEGER NOT NULL,
          snapshot_relative_path TEXT NOT NULL,
          detected_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}',
          UNIQUE(source_id, sha256)
        );

        CREATE TABLE import_runs (
          id TEXT PRIMARY KEY,
          source_revision_id TEXT NOT NULL REFERENCES source_revisions(id),
          mode TEXT NOT NULL,
          parser_version TEXT NOT NULL,
          status TEXT NOT NULL CHECK(status IN ('previewed', 'confirmed', 'rejected', 'failed')),
          normalized_json TEXT,
          preview_json TEXT NOT NULL,
          warnings_json TEXT NOT NULL DEFAULT '[]',
          errors_json TEXT NOT NULL DEFAULT '[]',
          created_at TEXT NOT NULL,
          confirmed_at TEXT,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE capability_status_definitions (
          id TEXT PRIMARY KEY,
          key TEXT NOT NULL UNIQUE,
          label TEXT NOT NULL,
          sort_order INTEGER NOT NULL,
          is_system_default INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE capability_systems (
          id TEXT PRIMARY KEY,
          active_version_id TEXT,
          name TEXT NOT NULL,
          description TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          archived_at TEXT,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE capability_system_versions (
          id TEXT PRIMARY KEY,
          system_id TEXT NOT NULL REFERENCES capability_systems(id),
          version TEXT NOT NULL,
          source_revision_id TEXT REFERENCES source_revisions(id),
          normalized_json TEXT NOT NULL,
          imported_at TEXT NOT NULL,
          created_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}',
          UNIQUE(system_id, version)
        );

        CREATE TABLE learning_plans (
          id TEXT PRIMARY KEY,
          active_version_id TEXT,
          name TEXT NOT NULL,
          description TEXT NOT NULL,
          purpose TEXT NOT NULL,
          start_date TEXT NOT NULL,
          expected_end_date TEXT NOT NULL,
          total_weeks INTEGER,
          weekly_study_days INTEGER NOT NULL,
          study_weekdays_json TEXT NOT NULL DEFAULT '[]',
          suggested_daily_minutes INTEGER NOT NULL,
          priority TEXT NOT NULL,
          status TEXT NOT NULL CHECK(status IN ('waiting', 'active', 'paused', 'completed', 'archived')),
          color TEXT,
          final_outcomes_json TEXT NOT NULL,
          tags_json TEXT NOT NULL DEFAULT '[]',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          archived_at TEXT,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE plan_versions (
          id TEXT PRIMARY KEY,
          plan_id TEXT NOT NULL REFERENCES learning_plans(id),
          version TEXT NOT NULL,
          source_revision_id TEXT REFERENCES source_revisions(id),
          normalized_json TEXT NOT NULL,
          imported_at TEXT NOT NULL,
          created_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}',
          UNIQUE(plan_id, version)
        );

        CREATE TABLE capability_level_definitions (
          id TEXT PRIMARY KEY,
          plan_id TEXT REFERENCES learning_plans(id),
          capability_id TEXT,
          key TEXT NOT NULL,
          label TEXT NOT NULL,
          description TEXT,
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE capabilities (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          category TEXT,
          parent_id TEXT REFERENCES capabilities(id),
          current_status TEXT,
          current_level TEXT,
          purpose TEXT NOT NULL,
          tags_json TEXT NOT NULL DEFAULT '[]',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          archived_at TEXT,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE plan_capabilities (
          plan_id TEXT NOT NULL REFERENCES learning_plans(id),
          capability_id TEXT NOT NULL REFERENCES capabilities(id),
          PRIMARY KEY(plan_id, capability_id)
        );

        CREATE TABLE capability_system_items (
          system_id TEXT NOT NULL REFERENCES capability_systems(id),
          capability_id TEXT NOT NULL REFERENCES capabilities(id),
          PRIMARY KEY(system_id, capability_id)
        );

        CREATE TABLE stages (
          id TEXT PRIMARY KEY,
          plan_id TEXT NOT NULL REFERENCES learning_plans(id),
          name TEXT NOT NULL,
          description TEXT,
          purpose TEXT NOT NULL,
          start_week INTEGER NOT NULL,
          end_week INTEGER NOT NULL,
          estimated_minutes INTEGER,
          outcomes_json TEXT NOT NULL,
          completion_criteria_json TEXT NOT NULL,
          source_version_id TEXT NOT NULL REFERENCES plan_versions(id),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          archived_at TEXT,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE stage_capabilities (
          stage_id TEXT NOT NULL REFERENCES stages(id),
          capability_id TEXT NOT NULL REFERENCES capabilities(id),
          PRIMARY KEY(stage_id, capability_id)
        );

        CREATE TABLE plan_weeks (
          id TEXT PRIMARY KEY,
          plan_id TEXT NOT NULL REFERENCES learning_plans(id),
          stage_id TEXT REFERENCES stages(id),
          week_index INTEGER NOT NULL,
          name TEXT NOT NULL,
          objectives_json TEXT NOT NULL,
          source_version_id TEXT NOT NULL REFERENCES plan_versions(id),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          archived_at TEXT,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE tasks (
          id TEXT PRIMARY KEY,
          plan_id TEXT NOT NULL REFERENCES learning_plans(id),
          stage_id TEXT REFERENCES stages(id),
          week_id TEXT REFERENCES plan_weeks(id),
          name TEXT NOT NULL,
          description TEXT,
          purpose TEXT NOT NULL,
          type TEXT NOT NULL,
          estimated_minutes INTEGER NOT NULL,
          suggested_date TEXT,
          current_date TEXT,
          due_date TEXT,
          priority TEXT,
          status TEXT NOT NULL CHECK(status IN ('not_started', 'in_progress', 'completed', 'deferred', 'skipped')),
          operation_requirements_json TEXT NOT NULL,
          completion_criteria_json TEXT NOT NULL,
          outcome_requirements_json TEXT NOT NULL,
          materials_json TEXT NOT NULL DEFAULT '[]',
          source_version_id TEXT NOT NULL REFERENCES plan_versions(id),
          completed_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          archived_at TEXT,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE INDEX idx_tasks_current_date ON tasks("current_date");
        CREATE INDEX idx_tasks_plan_status ON tasks(plan_id, status);

        CREATE TABLE task_capabilities (
          task_id TEXT NOT NULL REFERENCES tasks(id),
          capability_id TEXT NOT NULL REFERENCES capabilities(id),
          PRIMARY KEY(task_id, capability_id)
        );

        CREATE TABLE review_rules (
          id TEXT PRIMARY KEY,
          plan_id TEXT REFERENCES learning_plans(id),
          task_id TEXT REFERENCES tasks(id),
          offsets_days_json TEXT NOT NULL,
          forms_json TEXT NOT NULL,
          source TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE focus_sessions (
          id TEXT PRIMARY KEY,
          task_id TEXT NOT NULL REFERENCES tasks(id),
          mode TEXT NOT NULL,
          planned_seconds INTEGER NOT NULL,
          started_at TEXT NOT NULL,
          ended_at TEXT,
          paused_total_seconds INTEGER NOT NULL DEFAULT 0,
          pause_count INTEGER NOT NULL DEFAULT 0,
          actual_seconds INTEGER,
          state TEXT NOT NULL,
          normal_end INTEGER,
          end_reason TEXT,
          recovery_marker TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE focus_pauses (
          id TEXT PRIMARY KEY,
          focus_session_id TEXT NOT NULL REFERENCES focus_sessions(id),
          started_at TEXT NOT NULL,
          ended_at TEXT,
          created_at TEXT NOT NULL
        );

        CREATE TABLE review_items (
          id TEXT PRIMARY KEY,
          task_id TEXT NOT NULL REFERENCES tasks(id),
          rule_id TEXT NOT NULL REFERENCES review_rules(id),
          sequence INTEGER NOT NULL,
          due_date TEXT NOT NULL,
          status TEXT NOT NULL CHECK(status IN ('pending', 'completed', 'deferred', 'cancelled')),
          completed_at TEXT,
          feedback TEXT,
          next_due_date TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}',
          UNIQUE(task_id, rule_id, sequence)
        );

        CREATE TABLE evidence (
          id TEXT PRIMARY KEY,
          kind TEXT NOT NULL,
          title TEXT,
          text_content TEXT,
          uri TEXT,
          attachment_id TEXT,
          self_rating TEXT,
          current_problem TEXT,
          improvement_direction TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE evidence_links (
          evidence_id TEXT NOT NULL REFERENCES evidence(id),
          entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL,
          PRIMARY KEY(evidence_id, entity_type, entity_id)
        );

        CREATE TABLE notes (
          id TEXT PRIMARY KEY,
          entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL,
          kind TEXT NOT NULL,
          content TEXT NOT NULL,
          occurred_at TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE timeline_events (
          id TEXT PRIMARY KEY,
          event_type TEXT NOT NULL,
          title TEXT NOT NULL,
          description TEXT,
          occurred_at TEXT NOT NULL,
          significance TEXT NOT NULL,
          source_kind TEXT NOT NULL,
          source_entity_id TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE daily_task_order (
          local_date TEXT NOT NULL,
          task_id TEXT NOT NULL REFERENCES tasks(id),
          position INTEGER NOT NULL,
          updated_at TEXT NOT NULL,
          PRIMARY KEY(local_date, task_id)
        );

        CREATE TABLE plan_pauses (
          id TEXT PRIMARY KEY,
          plan_id TEXT NOT NULL REFERENCES learning_plans(id),
          paused_at TEXT NOT NULL,
          planned_resume_date TEXT,
          resumed_at TEXT,
          shift_days INTEGER,
          pause_reviews INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE update_proposals (
          id TEXT PRIMARY KEY,
          plan_id TEXT NOT NULL REFERENCES learning_plans(id),
          from_version_id TEXT NOT NULL REFERENCES plan_versions(id),
          to_import_run_id TEXT NOT NULL REFERENCES import_runs(id),
          status TEXT NOT NULL,
          summary_json TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE update_changes (
          id TEXT PRIMARY KEY,
          proposal_id TEXT NOT NULL REFERENCES update_proposals(id),
          entity_type TEXT NOT NULL,
          entity_external_id TEXT NOT NULL,
          change_type TEXT NOT NULL,
          before_json TEXT,
          after_json TEXT,
          default_action TEXT NOT NULL,
          user_action TEXT,
          reason TEXT,
          created_at TEXT NOT NULL,
          extensions_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE audit_events (
          id TEXT PRIMARY KEY,
          action TEXT NOT NULL,
          entity_type TEXT NOT NULL,
          entity_id TEXT,
          payload_json TEXT NOT NULL,
          occurred_at TEXT NOT NULL
        );
      `)

      const timestamp = now()
      const statuses = [
        ['not_started', '未开始', 0],
        ['learning', '正在学习', 1],
        ['basic_use', '可以基础使用', 2],
        ['independent_use', '可以独立应用', 3],
        ['personal_method', '已形成个人方法', 4],
        ['paused', '暂停', 5],
        ['needs_review', '需要复习', 6]
      ] as const
      const insertStatus = this.db.prepare(`
        INSERT INTO capability_status_definitions
        (id, key, label, sort_order, is_system_default, created_at, updated_at)
        VALUES (?, ?, ?, ?, 1, ?, ?)
      `)
      for (const [key, label, order] of statuses) insertStatus.run(randomUUID(), key, label, order, timestamp, timestamp)
      this.db.prepare('INSERT INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)')
        .run('dailyLearningBudgetMinutes', '120', timestamp)
      this.db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (1, ?)').run(timestamp)
        this.db.exec('COMMIT')
      } catch (error) {
        this.db.exec('ROLLBACK')
        throw error
      }
    }

    const afterV1 = this.db.prepare('SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations').get() as { version: number }
    if (afterV1.version < 2) {
      this.db.exec('BEGIN IMMEDIATE')
      try {
        this.db.exec(`
          ALTER TABLE focus_sessions ADD COLUMN review_item_id TEXT REFERENCES review_items(id);
          CREATE INDEX idx_review_items_due_status ON review_items(due_date, status);
          CREATE INDEX idx_focus_sessions_review ON focus_sessions(review_item_id);
          CREATE INDEX idx_plan_pauses_active ON plan_pauses(plan_id, resumed_at);
        `)
        this.db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (2, ?)').run(now())
        this.db.exec('COMMIT')
      } catch (error) {
        this.db.exec('ROLLBACK')
        throw error
      }
    }

    const afterV2 = this.db.prepare('SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations').get() as { version: number }
    if (afterV2.version < 3) {
      this.db.exec('PRAGMA foreign_keys = OFF')
      this.db.exec('BEGIN IMMEDIATE')
      try {
        this.db.exec(`
          ALTER TABLE learning_plans ADD COLUMN schema_version TEXT NOT NULL DEFAULT '1.0.0';
          ALTER TABLE learning_plans ADD COLUMN execution_mode TEXT NOT NULL DEFAULT 'legacy_task';
          ALTER TABLE learning_plans ADD COLUMN domain_id TEXT;
          ALTER TABLE learning_plans ADD COLUMN weekly_cycles INTEGER;
          ALTER TABLE learning_plans ADD COLUMN rotation_weight REAL NOT NULL DEFAULT 1;
          ALTER TABLE learning_plans ADD COLUMN preferred_days_json TEXT NOT NULL DEFAULT '[]';
          ALTER TABLE learning_plans ADD COLUMN daily_cycle_limit INTEGER;
          ALTER TABLE learning_plans ADD COLUMN minimum_cycles_per_week INTEGER;
          ALTER TABLE learning_plans ADD COLUMN maximum_cycles_per_week INTEGER;
          ALTER TABLE learning_plans ADD COLUMN review_intervals_json TEXT NOT NULL DEFAULT '[1,3,7,14,30]';

          CREATE TABLE domains (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            extensions_json TEXT NOT NULL DEFAULT '{}'
          );

          CREATE TABLE capability_groups (
            id TEXT PRIMARY KEY,
            plan_id TEXT NOT NULL REFERENCES learning_plans(id),
            name TEXT NOT NULL,
            description TEXT,
            sequence INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            extensions_json TEXT NOT NULL DEFAULT '{}',
            UNIQUE(plan_id, sequence)
          );

          CREATE TABLE atomic_capabilities (
            id TEXT PRIMARY KEY,
            group_id TEXT NOT NULL REFERENCES capability_groups(id),
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            use_context TEXT NOT NULL,
            pass_criteria_json TEXT NOT NULL,
            weight REAL NOT NULL CHECK(weight > 0),
            status TEXT NOT NULL CHECK(status IN ('not_started','learning','practicing','validation_pending','mastered','review_due','reinforcement_needed','paused')),
            mastery_result TEXT,
            mastered_at TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            extensions_json TEXT NOT NULL DEFAULT '{}'
          );

          CREATE TABLE atomic_capability_prerequisites (
            capability_id TEXT NOT NULL REFERENCES atomic_capabilities(id),
            prerequisite_id TEXT NOT NULL REFERENCES atomic_capabilities(id),
            PRIMARY KEY(capability_id, prerequisite_id),
            CHECK(capability_id <> prerequisite_id)
          );

          CREATE TABLE learning_units (
            id TEXT PRIMARY KEY,
            capability_id TEXT NOT NULL REFERENCES atomic_capabilities(id),
            title TEXT NOT NULL,
            objective TEXT NOT NULL,
            context TEXT NOT NULL,
            required_knowledge_json TEXT NOT NULL,
            sequence INTEGER NOT NULL,
            pass_criteria_json TEXT NOT NULL,
            remediation_unit_id TEXT REFERENCES learning_units(id),
            next_unit_id TEXT REFERENCES learning_units(id),
            review_intervals_json TEXT NOT NULL DEFAULT '[]',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            extensions_json TEXT NOT NULL DEFAULT '{}',
            UNIQUE(capability_id, sequence)
          );

          CREATE TABLE learning_sessions (
            id TEXT PRIMARY KEY,
            unit_id TEXT NOT NULL REFERENCES learning_units(id),
            title TEXT NOT NULL,
            objective TEXT NOT NULL,
            session_type TEXT NOT NULL,
            duration_minutes INTEGER NOT NULL CHECK(duration_minutes BETWEEN 1 AND 480),
            material_json TEXT NOT NULL,
            instructions_json TEXT NOT NULL,
            output_requirement_json TEXT NOT NULL,
            sequence INTEGER NOT NULL,
            next_session_id TEXT REFERENCES learning_sessions(id),
            is_required INTEGER NOT NULL DEFAULT 1,
            is_validation INTEGER NOT NULL DEFAULT 0,
            is_extension INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            extensions_json TEXT NOT NULL DEFAULT '{}',
            UNIQUE(unit_id, sequence)
          );

          CREATE TABLE feedback_definitions (
            id TEXT PRIMARY KEY,
            session_id TEXT NOT NULL UNIQUE REFERENCES learning_sessions(id),
            mode TEXT NOT NULL CHECK(mode IN ('objective','checklist','model_answer','self_assessment','external_ai')),
            criteria_json TEXT NOT NULL,
            correct_answer_json TEXT,
            reference_answer TEXT,
            rubric_json TEXT,
            result_mapping_json TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            extensions_json TEXT NOT NULL DEFAULT '{}'
          );

          DROP INDEX IF EXISTS idx_review_items_due_status;
          DROP INDEX IF EXISTS idx_focus_sessions_review;
          ALTER TABLE focus_pauses RENAME TO focus_pauses_v2;
          ALTER TABLE focus_sessions RENAME TO focus_sessions_v2;
          ALTER TABLE review_items RENAME TO review_items_v2;

          CREATE TABLE review_items (
            id TEXT PRIMARY KEY,
            task_id TEXT REFERENCES tasks(id),
            atomic_capability_id TEXT REFERENCES atomic_capabilities(id),
            learning_session_id TEXT REFERENCES learning_sessions(id),
            rule_id TEXT REFERENCES review_rules(id),
            sequence INTEGER NOT NULL,
            due_date TEXT NOT NULL,
            duration_minutes INTEGER NOT NULL DEFAULT 10,
            status TEXT NOT NULL CHECK(status IN ('pending', 'completed', 'deferred', 'cancelled')),
            completed_at TEXT,
            feedback TEXT,
            next_due_date TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            extensions_json TEXT NOT NULL DEFAULT '{}',
            CHECK(task_id IS NOT NULL OR atomic_capability_id IS NOT NULL),
            UNIQUE(task_id, rule_id, sequence)
          );

          INSERT INTO review_items
            (id, task_id, rule_id, sequence, due_date, status, completed_at, feedback, next_due_date, created_at, updated_at, extensions_json)
          SELECT id, task_id, rule_id, sequence, due_date, status, completed_at, feedback, next_due_date, created_at, updated_at, extensions_json
          FROM review_items_v2;

          CREATE TABLE learning_queue_items (
            id TEXT PRIMARY KEY,
            plan_id TEXT NOT NULL REFERENCES learning_plans(id),
            session_id TEXT REFERENCES learning_sessions(id),
            review_item_id TEXT REFERENCES review_items(id),
            scheduled_date TEXT NOT NULL,
            priority_bucket INTEGER NOT NULL,
            priority INTEGER NOT NULL DEFAULT 0,
            queue_order INTEGER NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('queued','claimed','in_progress','awaiting_feedback','completed','deferred','skipped','cancelled')),
            source_reason TEXT NOT NULL CHECK(source_reason IN ('mandatory_review','required_validation','unit_continuation','weekly_quota_deficit','normal_sequence','deferred_session','extension')),
            manual_override INTEGER NOT NULL DEFAULT 0,
            generation_key TEXT NOT NULL UNIQUE,
            started_at TEXT,
            completed_at TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            extensions_json TEXT NOT NULL DEFAULT '{}',
            CHECK(session_id IS NOT NULL OR review_item_id IS NOT NULL)
          );

          CREATE TABLE focus_sessions (
            id TEXT PRIMARY KEY,
            task_id TEXT REFERENCES tasks(id),
            review_item_id TEXT REFERENCES review_items(id),
            learning_session_id TEXT REFERENCES learning_sessions(id),
            queue_item_id TEXT REFERENCES learning_queue_items(id),
            mode TEXT NOT NULL,
            planned_seconds INTEGER NOT NULL,
            started_at TEXT NOT NULL,
            ended_at TEXT,
            paused_total_seconds INTEGER NOT NULL DEFAULT 0,
            pause_count INTEGER NOT NULL DEFAULT 0,
            actual_seconds INTEGER,
            state TEXT NOT NULL,
            normal_end INTEGER,
            end_reason TEXT,
            recovery_marker TEXT,
            completion_token TEXT UNIQUE,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            extensions_json TEXT NOT NULL DEFAULT '{}',
            CHECK(task_id IS NOT NULL OR learning_session_id IS NOT NULL)
          );

          INSERT INTO focus_sessions
            (id, task_id, review_item_id, mode, planned_seconds, started_at, ended_at, paused_total_seconds, pause_count,
             actual_seconds, state, normal_end, end_reason, recovery_marker, created_at, updated_at, extensions_json)
          SELECT id, task_id, review_item_id, mode, planned_seconds, started_at, ended_at, paused_total_seconds, pause_count,
                 actual_seconds, state, normal_end, end_reason, recovery_marker, created_at, updated_at, extensions_json
          FROM focus_sessions_v2;

          CREATE TABLE focus_pauses (
            id TEXT PRIMARY KEY,
            focus_session_id TEXT NOT NULL REFERENCES focus_sessions(id),
            started_at TEXT NOT NULL,
            ended_at TEXT,
            created_at TEXT NOT NULL
          );

          INSERT INTO focus_pauses (id, focus_session_id, started_at, ended_at, created_at)
          SELECT id, focus_session_id, started_at, ended_at, created_at FROM focus_pauses_v2;

          CREATE TABLE capability_assessments (
            id TEXT PRIMARY KEY,
            capability_id TEXT NOT NULL REFERENCES atomic_capabilities(id),
            session_id TEXT NOT NULL REFERENCES learning_sessions(id),
            queue_item_id TEXT REFERENCES learning_queue_items(id),
            result TEXT NOT NULL CHECK(result IN ('mastered','passed_with_hint','needs_reinforcement','failed','skipped')),
            score REAL,
            evidence_id TEXT REFERENCES evidence(id),
            attempted_at TEXT NOT NULL,
            feedback_json TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL
          );

          DROP TABLE focus_pauses_v2;
          DROP TABLE focus_sessions_v2;
          DROP TABLE review_items_v2;

          CREATE INDEX idx_review_items_due_status ON review_items(due_date, status);
          CREATE INDEX idx_focus_sessions_review ON focus_sessions(review_item_id);
          CREATE INDEX idx_focus_sessions_guided ON focus_sessions(learning_session_id, queue_item_id);
          CREATE INDEX idx_queue_date_status_order ON learning_queue_items(scheduled_date, status, queue_order);
          CREATE INDEX idx_atomic_capability_status ON atomic_capabilities(status);
        `)
        this.db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (3, ?)').run(now())
        this.db.exec('COMMIT')
      } catch (error) {
        this.db.exec('ROLLBACK')
        this.db.exec('PRAGMA foreign_keys = ON')
        throw error
      }
      this.db.exec('PRAGMA foreign_keys = ON')
      const broken = this.db.prepare('PRAGMA foreign_key_check').all()
      if (broken.length > 0) throw new Error(`数据库 V3 迁移后外键检查失败：${json(broken)}`)
    }
  }

  createImportRun(input: {
    sourceKind: string
    sourceName: string
    locator: Record<string, unknown>
    authorizedRoot?: string
    hash: string
    sizeBytes: number
    modifiedAt?: string
    snapshotRelativePath: string
    mode: string
    normalizedContent?: ImportablePackage
    preview: ImportPreview
  }): string {
    const timestamp = now()
    const sourceId = randomUUID()
    const revisionId = randomUUID()
    const runId = input.preview.importRunId
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare(`INSERT INTO sources
        (id, kind, display_name, locator_json, authorized_root, last_checked_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(sourceId, input.sourceKind, input.sourceName, json(input.locator), input.authorizedRoot ?? null, timestamp, timestamp, timestamp)
      this.db.prepare(`INSERT INTO source_revisions
        (id, source_id, sha256, modified_at, size_bytes, snapshot_relative_path, detected_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(revisionId, sourceId, input.hash, input.modifiedAt ?? null, input.sizeBytes, input.snapshotRelativePath, timestamp)
      const warnings = input.preview.issues.filter((issue) => issue.severity === 'warning')
      const errors = input.preview.issues.filter((issue) => issue.severity === 'error')
      this.db.prepare(`INSERT INTO import_runs
        (id, source_revision_id, mode, parser_version, status, normalized_json, preview_json, warnings_json, errors_json, created_at)
        VALUES (?, ?, ?, '1.0.0', 'previewed', ?, ?, ?, ?, ?)`)
        .run(runId, revisionId, input.mode, input.normalizedContent ? json(input.normalizedContent) : null, json(input.preview), json(warnings), json(errors), timestamp)
      this.db.exec('COMMIT')
      return runId
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }

  getExistingIdentity(kind: 'plan' | 'capability' | 'capability_system', id: string): { id: string; name: string } | undefined {
    const table = kind === 'plan' ? 'learning_plans' : kind === 'capability' ? 'capabilities' : 'capability_systems'
    return this.db.prepare(`SELECT id, name FROM ${table} WHERE id = ?`).get(id) as { id: string; name: string } | undefined
  }

  getScheduledMinutesByDate(): Map<string, number> {
    const rows = this.db.prepare(`
      SELECT "current_date" AS date, SUM(estimated_minutes) AS minutes
      FROM tasks
      WHERE "current_date" IS NOT NULL AND status NOT IN ('completed', 'skipped') AND archived_at IS NULL
      GROUP BY "current_date"
    `).all() as unknown as Array<{ date: string; minutes: number }>
    return new Map(rows.map((row) => [row.date, Number(row.minutes)]))
  }

  getDailyBudgetMinutes(): number {
    const row = this.db.prepare("SELECT value_json AS value FROM app_settings WHERE key = 'dailyLearningBudgetMinutes'").get() as { value: string } | undefined
    return row ? Number(JSON.parse(row.value)) : 120
  }

  confirmImport(importRunId: string): AppOverview {
    const run = this.db.prepare(`
      SELECT id, status, normalized_json AS normalizedJson, preview_json AS previewJson,
             source_revision_id AS sourceRevisionId
      FROM import_runs WHERE id = ?
    `).get(importRunId) as ImportRunRecord | undefined
    if (!run) throw new Error('找不到导入预览。')
    if (run.status !== 'previewed') throw new Error('该导入预览已处理，不能重复确认。')
    if (!run.normalizedJson) throw new Error('导入内容未通过校验，不能确认。')
    const preview = JSON.parse(run.previewJson) as ImportPreview
    if (!preview.valid) throw new Error('导入内容包含阻止性错误。')
    const content = JSON.parse(run.normalizedJson) as ImportablePackage
    if (isCapabilitySystemPackage(content)) return this.confirmCapabilitySystem(importRunId, run, content)
    if (isCapabilityGuidedCoursePackage(content)) return this.confirmGuidedCourse(importRunId, run, content)
    const pkg = content as LearningPlanPackage
    if (this.getExistingIdentity('plan', pkg.plan.id)) throw new Error('相同计划 ID 已存在；版本更新将在阶段五处理。')

    const timestamp = now()
    const versionId = randomUUID()
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare(`INSERT INTO learning_plans
        (id, name, description, purpose, start_date, expected_end_date, total_weeks, weekly_study_days,
         study_weekdays_json, suggested_daily_minutes, priority, status, color, final_outcomes_json,
         tags_json, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(pkg.plan.id, pkg.plan.name, pkg.plan.description, pkg.plan.purpose, pkg.plan.startDate,
          pkg.plan.expectedEndDate, pkg.plan.totalWeeks ?? null, pkg.plan.weeklyStudyDays,
          json(pkg.plan.studyWeekdays ?? []), pkg.plan.suggestedDailyMinutes, pkg.plan.priority,
          pkg.plan.initialStatus ?? 'waiting', pkg.plan.color ?? null, json(pkg.plan.finalOutcomes),
          json(pkg.plan.tags ?? []), timestamp, timestamp, json(pkg.plan.extensions))
      this.db.prepare(`INSERT INTO plan_versions
        (id, plan_id, version, source_revision_id, normalized_json, imported_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(versionId, pkg.plan.id, pkg.plan.version, run.sourceRevisionId, run.normalizedJson, timestamp, timestamp)
      this.db.prepare('UPDATE learning_plans SET active_version_id = ? WHERE id = ?').run(versionId, pkg.plan.id)

      const insertCapability = this.db.prepare(`INSERT INTO capabilities
        (id, name, description, category, parent_id, current_status, current_level, purpose, tags_json,
         created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      const insertLevel = this.db.prepare(`INSERT INTO capability_level_definitions
        (id, plan_id, capability_id, key, label, description, sort_order, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      const insertedCapabilities = new Set<string>()
      for (const capability of pkg.capabilities ?? []) {
        if (!this.getExistingIdentity('capability', capability.id)) {
          insertCapability.run(capability.id, capability.name, capability.description ?? null, capability.category ?? null,
            null, capability.currentStatus ?? 'not_started', capability.currentLevel ?? null,
            capability.purpose, json(capability.tags ?? []), timestamp, timestamp, json(capability.extensions))
          insertedCapabilities.add(capability.id)
          for (const level of capability.levelDefinitions ?? []) {
            insertLevel.run(randomUUID(), pkg.plan.id, capability.id, level.key, level.label,
              level.description ?? null, level.order ?? 0, timestamp, timestamp)
          }
        }
      }
      const updateCapabilityParent = this.db.prepare('UPDATE capabilities SET parent_id = ? WHERE id = ?')
      for (const capability of pkg.capabilities ?? []) {
        if (insertedCapabilities.has(capability.id) && capability.parentId) updateCapabilityParent.run(capability.parentId, capability.id)
      }
      const linkPlanCapability = this.db.prepare('INSERT INTO plan_capabilities (plan_id, capability_id) VALUES (?, ?)')
      for (const capabilityId of pkg.plan.capabilityIds ?? []) linkPlanCapability.run(pkg.plan.id, capabilityId)

      const insertStage = this.db.prepare(`INSERT INTO stages
        (id, plan_id, name, description, purpose, start_week, end_week, estimated_minutes, outcomes_json,
         completion_criteria_json, source_version_id, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      const linkStageCapability = this.db.prepare('INSERT INTO stage_capabilities (stage_id, capability_id) VALUES (?, ?)')
      for (const stage of pkg.stages) {
        insertStage.run(stage.id, stage.planId, stage.name, stage.description ?? null, stage.purpose,
          stage.startWeek, stage.endWeek, stage.estimatedMinutes ?? null, json(stage.outcomes),
          json(stage.completionCriteria), versionId, timestamp, timestamp, json(stage.extensions))
        for (const capabilityId of stage.capabilityIds ?? []) linkStageCapability.run(stage.id, capabilityId)
      }

      const insertWeek = this.db.prepare(`INSERT INTO plan_weeks
        (id, plan_id, stage_id, week_index, name, objectives_json, source_version_id, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      for (const week of pkg.weeks ?? []) {
        insertWeek.run(week.id, week.planId, week.stageId ?? null, week.weekIndex, week.name,
          json(week.objectives), versionId, timestamp, timestamp, json(week.extensions))
      }

      const insertTask = this.db.prepare(`INSERT INTO tasks
        (id, plan_id, stage_id, week_id, name, description, purpose, type, estimated_minutes, suggested_date,
         current_date, due_date, priority, status, operation_requirements_json, completion_criteria_json,
         outcome_requirements_json, materials_json, source_version_id, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'not_started', ?, ?, ?, ?, ?, ?, ?, ?)`)
      const linkTaskCapability = this.db.prepare('INSERT INTO task_capabilities (task_id, capability_id) VALUES (?, ?)')
      for (const task of pkg.tasks) {
        insertTask.run(task.id, task.planId, task.stageId ?? null, task.weekId ?? null, task.name,
          task.description ?? null, task.purpose, task.type, task.estimatedMinutes, task.suggestedDate ?? null,
          task.suggestedDate ?? null, task.dueDate ?? null, task.priority ?? null, json(task.operationRequirements),
          json(task.completionCriteria), json(task.outcomeRequirements), json(task.materials ?? []), versionId,
          timestamp, timestamp, json(task.extensions))
        for (const capabilityId of task.capabilityIds ?? []) linkTaskCapability.run(task.id, capabilityId)
      }

      const insertRule = this.db.prepare(`INSERT INTO review_rules
        (id, plan_id, task_id, offsets_days_json, forms_json, source, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      if ((pkg.reviewRules ?? []).length === 0) {
        insertRule.run(randomUUID(), pkg.plan.id, null, json([1, 3, 7, 14, 30]),
          json(['reading_review', 'recall']), 'system_default', timestamp, timestamp, '{}')
      } else {
        for (const rule of pkg.reviewRules ?? []) {
          insertRule.run(rule.id, rule.planId, rule.taskId ?? null, json(rule.offsetDays), json(rule.forms),
            'imported', timestamp, timestamp, json(rule.extensions))
        }
      }

      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
        VALUES (?, 'plan_imported', 'learning_plan', ?, ?, ?)`)
        .run(randomUUID(), pkg.plan.id, json({ importRunId, version: pkg.plan.version }), timestamp)
      this.db.prepare("UPDATE import_runs SET status = 'confirmed', confirmed_at = ? WHERE id = ?").run(timestamp, importRunId)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.getOverview()
  }

  private confirmGuidedCourse(importRunId: string, run: ImportRunRecord, pkg: CapabilityGuidedCoursePackage): AppOverview {
    if (this.getExistingIdentity('plan', pkg.course.id)) throw new Error('相同课程 ID 已存在；不能作为新课程重复导入。')
    const timestamp = now()
    const versionId = randomUUID()
    const totalDays = differenceInDays(pkg.course.startDate, pkg.course.expectedEndDate) + 1
    const totalWeeks = Math.max(1, Math.ceil(totalDays / 7))
    const averageDuration = Math.round(pkg.learningSessions.reduce((sum, item) => sum + item.durationMinutes, 0) / Math.max(1, pkg.learningSessions.length))
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare(`INSERT INTO domains (id, name, description, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET name = excluded.name, description = excluded.description, updated_at = excluded.updated_at`)
        .run(pkg.course.domain.id, pkg.course.domain.name, pkg.course.domain.description ?? null, timestamp, timestamp, json(pkg.course.domain.extensions))
      this.db.prepare(`INSERT INTO learning_plans
        (id, name, description, purpose, start_date, expected_end_date, total_weeks, weekly_study_days,
         study_weekdays_json, suggested_daily_minutes, priority, status, color, final_outcomes_json, tags_json,
         schema_version, execution_mode, domain_id, weekly_cycles, rotation_weight, preferred_days_json,
         daily_cycle_limit, minimum_cycles_per_week, maximum_cycles_per_week, review_intervals_json,
         created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'waiting', ?, ?, ?, ?, 'capability_guided', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(pkg.course.id, pkg.course.name, pkg.course.description, pkg.course.purpose, pkg.course.startDate,
          pkg.course.expectedEndDate, totalWeeks, pkg.course.preferredDays.length, json(pkg.course.preferredDays),
          Math.max(1, averageDuration * Math.max(1, pkg.course.dailyCycleLimit)), pkg.course.priority,
          pkg.course.color ?? null, json([pkg.course.purpose]), json(pkg.course.tags ?? []), pkg.schemaVersion,
          pkg.course.domain.id, pkg.course.weeklyCycles, pkg.course.rotationWeight, json(pkg.course.preferredDays),
          pkg.course.dailyCycleLimit, pkg.course.minimumCyclesPerWeek, pkg.course.maximumCyclesPerWeek,
          json(pkg.course.reviewIntervals), timestamp, timestamp, json(pkg.course.extensions))
      this.db.prepare(`INSERT INTO plan_versions
        (id, plan_id, version, source_revision_id, normalized_json, imported_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(versionId, pkg.course.id, pkg.course.version, run.sourceRevisionId, run.normalizedJson, timestamp, timestamp)
      this.db.prepare('UPDATE learning_plans SET active_version_id = ? WHERE id = ?').run(versionId, pkg.course.id)

      const insertGroup = this.db.prepare(`INSERT INTO capability_groups
        (id, plan_id, name, description, sequence, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      for (const group of pkg.capabilityGroups) insertGroup.run(group.id, pkg.course.id, group.name, group.description ?? null, group.sequence, timestamp, timestamp, json(group.extensions))

      const insertCapability = this.db.prepare(`INSERT INTO atomic_capabilities
        (id, group_id, name, description, use_context, pass_criteria_json, weight, status, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      for (const capability of pkg.atomicCapabilities) insertCapability.run(capability.id, capability.groupId, capability.name,
        capability.description, capability.useContext, json(capability.passCriteria), capability.weight,
        capability.initialStatus ?? 'not_started', timestamp, timestamp, json(capability.extensions))
      const linkPrerequisite = this.db.prepare('INSERT INTO atomic_capability_prerequisites (capability_id, prerequisite_id) VALUES (?, ?)')
      for (const capability of pkg.atomicCapabilities) for (const prerequisite of capability.prerequisiteIds) linkPrerequisite.run(capability.id, prerequisite)

      const insertUnit = this.db.prepare(`INSERT INTO learning_units
        (id, capability_id, title, objective, context, required_knowledge_json, sequence, pass_criteria_json,
         review_intervals_json, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      for (const unit of pkg.learningUnits) insertUnit.run(unit.id, unit.capabilityId, unit.title, unit.objective, unit.context,
        json(unit.requiredKnowledge), unit.sequence, json(unit.passCriteria), json(unit.reviewIntervals ?? []), timestamp, timestamp, json(unit.extensions))
      const updateUnitLinks = this.db.prepare('UPDATE learning_units SET remediation_unit_id = ?, next_unit_id = ? WHERE id = ?')
      for (const unit of pkg.learningUnits) updateUnitLinks.run(unit.remediationUnitId ?? null, unit.nextUnitId ?? null, unit.id)

      const insertSession = this.db.prepare(`INSERT INTO learning_sessions
        (id, unit_id, title, objective, session_type, duration_minutes, material_json, instructions_json,
         output_requirement_json, sequence, is_required, is_validation, is_extension, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      for (const session of pkg.learningSessions) insertSession.run(session.id, session.unitId, session.title, session.objective,
        session.sessionType, session.durationMinutes, json(session.material), json(session.instructions), json(session.outputRequirement),
        session.sequence, session.required === false ? 0 : 1, session.validation ? 1 : 0, session.extension ? 1 : 0,
        timestamp, timestamp, json(session.extensions))
      const updateSessionLink = this.db.prepare('UPDATE learning_sessions SET next_session_id = ? WHERE id = ?')
      for (const session of pkg.learningSessions) if (session.nextSessionId) updateSessionLink.run(session.nextSessionId, session.id)

      const insertFeedback = this.db.prepare(`INSERT INTO feedback_definitions
        (id, session_id, mode, criteria_json, correct_answer_json, reference_answer, rubric_json,
         result_mapping_json, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      for (const definition of pkg.feedbackDefinitions) insertFeedback.run(definition.id, definition.sessionId, definition.mode,
        json(definition.criteria), definition.correctAnswer === undefined ? null : json(definition.correctAnswer),
        definition.referenceAnswer ?? null, definition.rubric ? json(definition.rubric) : null,
        json(definition.resultMapping ?? {}), timestamp, timestamp, json(definition.extensions))

      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
        VALUES (?, 'guided_course_imported', 'learning_plan', ?, ?, ?)`)
        .run(randomUUID(), pkg.course.id, json({ importRunId, version: pkg.course.version, sessions: pkg.learningSessions.length }), timestamp)
      this.db.prepare("UPDATE import_runs SET status = 'confirmed', confirmed_at = ? WHERE id = ?").run(timestamp, importRunId)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.getOverview()
  }

  private confirmCapabilitySystem(importRunId: string, run: ImportRunRecord, pkg: CapabilitySystemPackage): AppOverview {
    const existingSystem = this.db.prepare('SELECT id FROM capability_systems WHERE id = ?').get(pkg.capabilitySystem.id)
    if (existingSystem) throw new Error('相同能力系统 ID 已存在；版本更新将在阶段五处理。')
    const timestamp = now()
    const versionId = randomUUID()
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare(`INSERT INTO capability_systems
        (id, name, description, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?)`)
        .run(pkg.capabilitySystem.id, pkg.capabilitySystem.name, pkg.capabilitySystem.description ?? null,
          timestamp, timestamp, json(pkg.capabilitySystem.extensions))
      this.db.prepare(`INSERT INTO capability_system_versions
        (id, system_id, version, source_revision_id, normalized_json, imported_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(versionId, pkg.capabilitySystem.id, pkg.capabilitySystem.version, run.sourceRevisionId,
          run.normalizedJson!, timestamp, timestamp)
      this.db.prepare('UPDATE capability_systems SET active_version_id = ? WHERE id = ?')
        .run(versionId, pkg.capabilitySystem.id)

      const inserted = new Set<string>()
      const insertCapability = this.db.prepare(`INSERT INTO capabilities
        (id, name, description, category, parent_id, current_status, current_level, purpose, tags_json,
         created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)`)
      const insertLevel = this.db.prepare(`INSERT INTO capability_level_definitions
        (id, plan_id, capability_id, key, label, description, sort_order, created_at, updated_at)
        VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?)`)
      for (const capability of pkg.capabilities) {
        if (!this.getExistingIdentity('capability', capability.id)) {
          insertCapability.run(capability.id, capability.name, capability.description ?? null, capability.category ?? null,
            capability.currentStatus ?? 'not_started', capability.currentLevel ?? null, capability.purpose,
            json(capability.tags ?? []), timestamp, timestamp, json(capability.extensions))
          inserted.add(capability.id)
          for (const level of capability.levelDefinitions ?? []) {
            insertLevel.run(randomUUID(), capability.id, level.key, level.label, level.description ?? null,
              level.order ?? 0, timestamp, timestamp)
          }
        }
      }
      const updateParent = this.db.prepare('UPDATE capabilities SET parent_id = ? WHERE id = ?')
      for (const capability of pkg.capabilities) {
        if (inserted.has(capability.id) && capability.parentId) updateParent.run(capability.parentId, capability.id)
      }
      const link = this.db.prepare('INSERT INTO capability_system_items (system_id, capability_id) VALUES (?, ?)')
      for (const capability of pkg.capabilities) link.run(pkg.capabilitySystem.id, capability.id)
      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
        VALUES (?, 'capability_system_imported', 'capability_system', ?, ?, ?)`)
        .run(randomUUID(), pkg.capabilitySystem.id, json({ importRunId, version: pkg.capabilitySystem.version }), timestamp)
      this.db.prepare("UPDATE import_runs SET status = 'confirmed', confirmed_at = ? WHERE id = ?").run(timestamp, importRunId)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.getOverview()
  }

  getOverview(): AppOverview {
    const counts = this.db.prepare(`
      SELECT
        (SELECT COUNT(*) FROM capability_systems WHERE archived_at IS NULL) AS capabilitySystemCount,
        (SELECT COUNT(*) FROM learning_plans WHERE archived_at IS NULL) AS planCount,
        (SELECT COUNT(*) FROM tasks WHERE archived_at IS NULL) + (SELECT COUNT(*) FROM learning_sessions) AS taskCount,
        (SELECT COUNT(*) FROM capabilities WHERE archived_at IS NULL) + (SELECT COUNT(*) FROM atomic_capabilities) AS capabilityCount
    `).get() as { capabilitySystemCount: number; planCount: number; taskCount: number; capabilityCount: number }
    const plans = this.db.prepare(`
      SELECT p.id, p.name, v.version, p.status, p.execution_mode AS executionMode, p.start_date AS startDate,
             p.expected_end_date AS expectedEndDate, v.imported_at AS importedAt,
             (SELECT COUNT(*) FROM stages s WHERE s.plan_id = p.id AND s.archived_at IS NULL) AS stageCount,
             (SELECT COUNT(*) FROM tasks t WHERE t.plan_id = p.id AND t.archived_at IS NULL) +
             (SELECT COUNT(*) FROM learning_sessions ls JOIN learning_units lu ON lu.id = ls.unit_id
                JOIN atomic_capabilities ac ON ac.id = lu.capability_id JOIN capability_groups cg ON cg.id = ac.group_id
                WHERE cg.plan_id = p.id) AS taskCount,
             (SELECT COUNT(*) FROM plan_capabilities pc WHERE pc.plan_id = p.id) +
             (SELECT COUNT(*) FROM atomic_capabilities ac JOIN capability_groups cg ON cg.id = ac.group_id WHERE cg.plan_id = p.id) AS capabilityCount
      FROM learning_plans p
      JOIN plan_versions v ON v.id = p.active_version_id
      WHERE p.archived_at IS NULL
      ORDER BY v.imported_at DESC
    `).all() as unknown as PlanListItem[]
    return {
      planCount: Number(counts.planCount),
      taskCount: Number(counts.taskCount),
      capabilityCount: Number(counts.capabilityCount),
      capabilitySystemCount: Number(counts.capabilitySystemCount),
      plans: plans.map((plan) => ({
        ...plan,
        stageCount: Number(plan.stageCount),
        taskCount: Number(plan.taskCount),
        capabilityCount: Number(plan.capabilityCount)
      }))
    }
  }

  private taskRow(taskId: string): TaskExecutionItem {
    const row = this.db.prepare(`
      SELECT t.id, t.plan_id AS planId, p.name AS planName, p.color AS planColor,
             t.stage_id AS stageId, s.name AS stageName, t.week_id AS weekId, w.name AS weekName,
             t.name, t.description, t.purpose, t.type, t.estimated_minutes AS estimatedMinutes,
             t.suggested_date AS suggestedDate, t.current_date AS currentDate, t.due_date AS dueDate,
             t.priority, t.status, t.operation_requirements_json AS operationRequirementsJson,
             t.completion_criteria_json AS completionCriteriaJson,
             t.outcome_requirements_json AS outcomeRequirementsJson, t.materials_json AS materialsJson,
             t.completed_at AS completedAt,
             COALESCE((SELECT SUM(fs.actual_seconds) FROM focus_sessions fs
                       WHERE fs.task_id = t.id AND fs.review_item_id IS NULL AND fs.state = 'finished'), 0) AS actualFocusSeconds
      FROM tasks t
      JOIN learning_plans p ON p.id = t.plan_id
      LEFT JOIN stages s ON s.id = t.stage_id
      LEFT JOIN plan_weeks w ON w.id = t.week_id
      WHERE t.id = ? AND t.archived_at IS NULL
    `).get(taskId) as Record<string, unknown> | undefined
    if (!row) throw new Error('找不到学习任务。')
    const capabilities = this.db.prepare(`
      SELECT c.id, c.name FROM task_capabilities tc
      JOIN capabilities c ON c.id = tc.capability_id
      WHERE tc.task_id = ? AND c.archived_at IS NULL
      ORDER BY c.name
    `).all(taskId) as unknown as Array<{ id: string; name: string }>
    const actualFocusSeconds = Number(row.actualFocusSeconds)
    const estimatedMinutes = Number(row.estimatedMinutes)
    return {
      id: String(row.id),
      planId: String(row.planId),
      planName: String(row.planName),
      planColor: row.planColor ? String(row.planColor) : undefined,
      stageId: row.stageId ? String(row.stageId) : undefined,
      stageName: row.stageName ? String(row.stageName) : undefined,
      weekId: row.weekId ? String(row.weekId) : undefined,
      weekName: row.weekName ? String(row.weekName) : undefined,
      name: String(row.name),
      description: row.description ? String(row.description) : undefined,
      purpose: String(row.purpose),
      type: String(row.type),
      estimatedMinutes,
      actualFocusSeconds,
      remainingEstimatedMinutes: Math.max(0, estimatedMinutes - Math.floor(actualFocusSeconds / 60)),
      suggestedDate: row.suggestedDate ? String(row.suggestedDate) : undefined,
      currentDate: row.currentDate ? String(row.currentDate) : undefined,
      dueDate: row.dueDate ? String(row.dueDate) : undefined,
      priority: row.priority ? String(row.priority) : undefined,
      status: String(row.status) as TaskStatus,
      operationRequirements: parseArray<string>(String(row.operationRequirementsJson)),
      completionCriteria: parseArray<string>(String(row.completionCriteriaJson)),
      outcomeRequirements: parseArray<string>(String(row.outcomeRequirementsJson)),
      materials: parseArray(String(row.materialsJson)),
      capabilities,
      completedAt: row.completedAt ? String(row.completedAt) : undefined
    }
  }

  private listTasks(whereSql: string, parameters: Array<string | number | null>): TaskExecutionItem[] {
    const rows = this.db.prepare(`
      SELECT t.id FROM tasks t
      JOIN learning_plans p ON p.id = t.plan_id
      LEFT JOIN daily_task_order dto ON dto.task_id = t.id AND dto.local_date = t.current_date
      WHERE t.archived_at IS NULL AND p.archived_at IS NULL AND ${whereSql}
      ORDER BY COALESCE(dto.position, 999999),
               CASE t.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 WHEN 'low' THEN 2 ELSE 3 END,
               t.current_date, t.created_at
    `).all(...parameters) as unknown as Array<{ id: string }>
    return rows.map((row) => this.taskRow(row.id))
  }

  getToday(requestedDate = localDate()): TodayWorkspace {
    if (!isLocalDate(requestedDate)) throw new Error('日期格式无效。')
    const tasks = this.listTasks("t.current_date = ? AND t.status <> 'skipped' AND (p.status <> 'paused' OR t.status = 'completed')", [requestedDate])
    const overdueTasks = this.listTasks("t.current_date < ? AND t.status NOT IN ('completed', 'skipped') AND p.status <> 'paused'", [requestedDate])
    const upcomingTasks = this.listTasks("t.current_date > ? AND t.status NOT IN ('completed', 'skipped') AND p.status <> 'paused'", [requestedDate]).slice(0, 6)
    const reviews = this.getReviews(requestedDate)
    const activeFocus = this.getActiveFocus()
    const planResumeNotices = (this.db.prepare(`
      SELECT pp.plan_id AS planId, p.name AS planName, pp.planned_resume_date AS plannedResumeDate
      FROM plan_pauses pp JOIN learning_plans p ON p.id = pp.plan_id
      WHERE pp.resumed_at IS NULL AND pp.planned_resume_date IS NOT NULL AND pp.planned_resume_date <= ?
      ORDER BY pp.planned_resume_date, p.name
    `).all(requestedDate) as unknown as Array<Record<string, unknown>>).map((row) => ({
      planId: String(row.planId), planName: String(row.planName), plannedResumeDate: String(row.plannedResumeDate)
    }))
    const reviewCount = reviews.today.length + reviews.overdue.length
    return {
      localDate: requestedDate,
      tasks,
      overdueTasks,
      upcomingTasks,
      dueReviews: reviews.today,
      overdueReviews: reviews.overdue,
      planResumeNotices,
      activeFocus,
      totals: {
        taskCount: tasks.length + reviewCount,
        completedCount: tasks.filter((task) => task.status === 'completed').length,
        estimatedMinutes: tasks.reduce((sum, task) => sum + task.estimatedMinutes, 0) + reviewCount * 10,
        focusedSeconds: tasks.reduce((sum, task) => sum + task.actualFocusSeconds, 0)
          + [...reviews.today, ...reviews.overdue].reduce((sum, item) => sum + item.focusedSeconds, 0)
      }
    }
  }

  private reviewRow(reviewItemId: string): ReviewItem {
    const row = this.db.prepare(`
      SELECT ri.id, ri.task_id AS taskId, ri.sequence, ri.due_date AS dueDate, ri.status,
             ri.completed_at AS completedAt, ri.feedback, ri.extensions_json AS extensionsJson,
             t.name AS taskName, t.purpose AS taskPurpose, p.id AS planId, p.name AS planName,
             p.color AS planColor, rr.forms_json AS formsJson,
             (SELECT n.content FROM notes n WHERE n.entity_type = 'task' AND n.entity_id = t.id
                AND n.kind = 'completion_summary' ORDER BY n.occurred_at DESC LIMIT 1) AS summary,
             (SELECT e.text_content FROM evidence_links el JOIN evidence e ON e.id = el.evidence_id
                WHERE el.entity_type = 'task' AND el.entity_id = t.id ORDER BY e.created_at DESC LIMIT 1) AS evidence,
             COALESCE((SELECT SUM(fs.actual_seconds) FROM focus_sessions fs
                WHERE fs.review_item_id = ri.id AND fs.state = 'finished'), 0) AS focusedSeconds
      FROM review_items ri
      JOIN tasks t ON t.id = ri.task_id
      JOIN learning_plans p ON p.id = t.plan_id
      JOIN review_rules rr ON rr.id = ri.rule_id
      WHERE ri.id = ?
    `).get(reviewItemId) as Record<string, unknown> | undefined
    if (!row) throw new Error('找不到复习项目。')
    let extensions: Record<string, unknown> = {}
    try { extensions = JSON.parse(String(row.extensionsJson)) as Record<string, unknown> } catch { extensions = {} }
    return {
      id: String(row.id), taskId: String(row.taskId), taskName: String(row.taskName), taskPurpose: String(row.taskPurpose),
      planId: String(row.planId), planName: String(row.planName), planColor: row.planColor ? String(row.planColor) : undefined,
      sequence: Number(row.sequence), dueDate: String(row.dueDate), status: String(row.status) as ReviewItem['status'],
      forms: parseArray<string>(String(row.formsJson)), summary: row.summary ? String(row.summary) : undefined,
      evidence: row.evidence ? String(row.evidence) : undefined,
      feedback: row.feedback ? String(row.feedback) as ReviewFeedback : undefined,
      completedAt: row.completedAt ? String(row.completedAt) : undefined,
      focusedSeconds: Number(row.focusedSeconds), remedial: Boolean(extensions.remedial)
    }
  }

  getReviews(requestedDate = localDate()): ReviewWorkspace {
    if (!isLocalDate(requestedDate)) throw new Error('日期格式无效。')
    const availablePending = `ri.status IN ('pending', 'deferred') AND NOT EXISTS (
      SELECT 1 FROM plan_pauses pp WHERE pp.plan_id = t.plan_id AND pp.resumed_at IS NULL AND pp.pause_reviews = 1
    )`
    const ids = (whereSql: string, parameters: Array<string | number> = []) => (this.db.prepare(`
      SELECT ri.id FROM review_items ri JOIN tasks t ON t.id = ri.task_id
      WHERE ${whereSql} ORDER BY ri.due_date, ri.sequence
    `).all(...parameters) as unknown as Array<{ id: string }>).map((row) => this.reviewRow(row.id))
    return {
      localDate: requestedDate,
      overdue: ids(`${availablePending} AND ri.due_date < ?`, [requestedDate]),
      today: ids(`${availablePending} AND ri.due_date = ?`, [requestedDate]),
      upcoming: ids(`${availablePending} AND ri.due_date > ?`, [requestedDate]).slice(0, 30),
      completed: ids("ri.status = 'completed'").reverse().slice(0, 50)
    }
  }

  deferReview(reviewItemId: string, dueDate: string): ReviewWorkspace {
    if (!isLocalDate(dueDate) || dueDate < localDate()) throw new Error('复习日期不能早于今天。')
    const item = this.reviewRow(reviewItemId)
    if (!['pending', 'deferred'].includes(item.status)) throw new Error('该复习项目不能延期。')
    let target = dueDate
    while (this.db.prepare(`SELECT 1 FROM review_items WHERE task_id = ? AND id <> ? AND due_date = ?
      AND status IN ('pending', 'deferred')`).get(item.taskId, reviewItemId, target)) target = addDays(target, 1)
    const timestamp = now()
    this.db.prepare("UPDATE review_items SET due_date = ?, status = 'deferred', updated_at = ? WHERE id = ?")
      .run(target, timestamp, reviewItemId)
    this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
      VALUES (?, 'review_deferred', 'review_item', ?, ?, ?)`).run(randomUUID(), reviewItemId, json({ from: item.dueDate, to: target }), timestamp)
    return this.getReviews()
  }

  startReviewFocus(reviewItemId: string, plannedMinutes: number): FocusSessionSnapshot {
    if (!Number.isInteger(plannedMinutes) || plannedMinutes < 1 || plannedMinutes > 120) throw new Error('复习时长必须为1至120分钟。')
    if (this.getActiveFocus()) throw new Error('已有正在进行的专注，请先结束它。')
    const review = this.reviewRow(reviewItemId)
    if (!['pending', 'deferred'].includes(review.status)) throw new Error('该复习项目已经结束。')
    const paused = this.db.prepare(`SELECT 1 FROM plan_pauses WHERE plan_id = ? AND resumed_at IS NULL AND pause_reviews = 1`)
      .get(review.planId)
    if (paused) throw new Error('该计划的复习已暂停。')
    const timestamp = now()
    const id = randomUUID()
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare(`INSERT INTO focus_sessions
        (id, task_id, review_item_id, mode, planned_seconds, started_at, paused_total_seconds, pause_count, state, created_at, updated_at)
        VALUES (?, ?, ?, 'custom', ?, ?, 0, 0, 'running', ?, ?)`)
        .run(id, review.taskId, reviewItemId, plannedMinutes * 60, timestamp, timestamp, timestamp)
      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
        VALUES (?, 'review_focus_started', 'review_item', ?, ?, ?)`).run(randomUUID(), reviewItemId, json({ plannedMinutes }), timestamp)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.focusSnapshot(id)
  }

  completeReview(input: CompleteReviewInput): ReviewWorkspace {
    const note = input.note.trim()
    if (!note) throw new Error('请至少写一句复习记录。')
    if (!['mastered', 'basic', 'vague', 'forgot', 'relearn'].includes(input.feedback)) throw new Error('复习反馈无效。')
    const item = this.reviewRow(input.reviewItemId)
    if (item.status === 'completed') return this.getReviews()
    if (!['pending', 'deferred'].includes(item.status)) throw new Error('该复习项目不能完成。')
    if (this.getActiveFocus()?.reviewItemId === input.reviewItemId) throw new Error('请先结束当前复习专注。')
    const timestamp = now()
    const completedDate = localDate()
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare("UPDATE review_items SET status = 'completed', completed_at = ?, feedback = ?, updated_at = ? WHERE id = ?")
        .run(timestamp, input.feedback, timestamp, input.reviewItemId)
      this.db.prepare(`INSERT INTO notes (id, entity_type, entity_id, kind, content, occurred_at, created_at, updated_at, extensions_json)
        VALUES (?, 'review', ?, 'review_result', ?, ?, ?, ?, ?)`).run(randomUUID(), input.reviewItemId, note, timestamp, timestamp, timestamp, json({ feedback: input.feedback }))
      const next = this.db.prepare(`SELECT id, due_date AS dueDate FROM review_items WHERE task_id = ?
        AND status IN ('pending', 'deferred') ORDER BY due_date, sequence LIMIT 1`).get(item.taskId) as { id: string; dueDate: string } | undefined
      if (input.feedback === 'mastered' && next) {
        this.db.prepare("UPDATE review_items SET status = 'cancelled', updated_at = ? WHERE id = ?").run(timestamp, next.id)
      } else if (input.feedback === 'vague' || input.feedback === 'forgot') {
        const offset = input.feedback === 'vague' ? 3 : 1
        let target = addDays(completedDate, offset)
        const targetId = next?.id ?? randomUUID()
        while (this.db.prepare(`SELECT 1 FROM review_items WHERE task_id = ? AND id <> ? AND due_date = ?
          AND status IN ('pending', 'deferred')`).get(item.taskId, targetId, target)) target = addDays(target, 1)
        if (next) this.db.prepare("UPDATE review_items SET due_date = ?, status = 'pending', updated_at = ? WHERE id = ?").run(target, timestamp, next.id)
        else {
          const sequence = this.db.prepare('SELECT COALESCE(MAX(sequence), 0) + 1 AS value FROM review_items WHERE task_id = ?').get(item.taskId) as { value: number }
          const rule = this.db.prepare('SELECT rule_id AS ruleId FROM review_items WHERE id = ?').get(item.id) as { ruleId: string }
          this.db.prepare(`INSERT INTO review_items (id, task_id, rule_id, sequence, due_date, status, created_at, updated_at, extensions_json)
            VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?)`).run(targetId, item.taskId, rule.ruleId, sequence.value, target, timestamp, timestamp, json({ remedial: true, feedback: input.feedback }))
        }
      } else if (input.feedback === 'relearn') {
        let target = addDays(completedDate, 1)
        while (this.db.prepare(`SELECT 1 FROM review_items WHERE task_id = ? AND due_date = ? AND status IN ('pending', 'deferred')`)
          .get(item.taskId, target)) target = addDays(target, 1)
        const sequence = this.db.prepare('SELECT COALESCE(MAX(sequence), 0) + 1 AS value FROM review_items WHERE task_id = ?').get(item.taskId) as { value: number }
        const rule = this.db.prepare('SELECT rule_id AS ruleId FROM review_items WHERE id = ?').get(item.id) as { ruleId: string }
        this.db.prepare(`INSERT INTO review_items (id, task_id, rule_id, sequence, due_date, status, created_at, updated_at, extensions_json)
          VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?)`).run(randomUUID(), item.taskId, rule.ruleId, sequence.value, target, timestamp, timestamp, json({ remedial: true, form: 'relearn' }))
      }
      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
        VALUES (?, 'review_completed', 'review_item', ?, ?, ?)`).run(randomUUID(), item.id, json({ feedback: input.feedback }), timestamp)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.getReviews()
  }

  getPlanWorkspace(planId: string): PlanWorkspace {
    const plan = this.db.prepare(`
      SELECT id, name, purpose, status, start_date AS startDate, expected_end_date AS expectedEndDate,
             weekly_study_days AS weeklyStudyDays, study_weekdays_json AS studyWeekdaysJson,
             color, final_outcomes_json AS finalOutcomesJson
      FROM learning_plans WHERE id = ? AND archived_at IS NULL
    `).get(planId) as Record<string, unknown> | undefined
    if (!plan) throw new Error('找不到学习计划。')
    const stageRows = this.db.prepare(`
      SELECT id, name, purpose, start_week AS startWeek, end_week AS endWeek,
             outcomes_json AS outcomesJson, completion_criteria_json AS completionCriteriaJson
      FROM stages WHERE plan_id = ? AND archived_at IS NULL ORDER BY start_week, created_at
    `).all(planId) as unknown as Array<Record<string, unknown>>
    const weekRows = this.db.prepare(`
      SELECT id, stage_id AS stageId, week_index AS weekIndex, name, objectives_json AS objectivesJson
      FROM plan_weeks WHERE plan_id = ? AND archived_at IS NULL ORDER BY week_index
    `).all(planId) as unknown as Array<Record<string, unknown>>
    return {
      id: String(plan.id),
      name: String(plan.name),
      purpose: String(plan.purpose),
      status: String(plan.status),
      startDate: String(plan.startDate),
      expectedEndDate: String(plan.expectedEndDate),
      weeklyStudyDays: Number(plan.weeklyStudyDays),
      studyWeekdays: parseArray<number>(String(plan.studyWeekdaysJson)),
      color: plan.color ? String(plan.color) : undefined,
      finalOutcomes: parseArray<string>(String(plan.finalOutcomesJson)),
      pause: this.getPlanPause(planId),
      stages: stageRows.map((stage) => ({
        id: String(stage.id),
        name: String(stage.name),
        purpose: String(stage.purpose),
        startWeek: Number(stage.startWeek),
        endWeek: Number(stage.endWeek),
        outcomes: parseArray<string>(String(stage.outcomesJson)),
        completionCriteria: parseArray<string>(String(stage.completionCriteriaJson)),
        weeks: weekRows.filter((week) => week.stageId === stage.id).map((week) => ({
          id: String(week.id),
          weekIndex: Number(week.weekIndex),
          name: String(week.name),
          objectives: parseArray<string>(String(week.objectivesJson)),
          tasks: this.listTasks('t.week_id = ?', [String(week.id)])
        }))
      }))
    }
  }

  moveTask(taskId: string, requestedDate: string): TodayWorkspace {
    if (!isLocalDate(requestedDate)) throw new Error('日期格式无效。')
    const task = this.taskRow(taskId)
    if (task.status === 'completed' || task.status === 'skipped') throw new Error('已结束的任务不能重新排期。')
    if (this.planSchedule(task.planId).status === 'paused') throw new Error('该学习计划已暂停，请恢复后再调整任务。')
    const timestamp = now()
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare(`UPDATE tasks SET current_date = ?, status = CASE WHEN status = 'deferred' THEN 'not_started' ELSE status END,
                       updated_at = ? WHERE id = ?`).run(requestedDate, timestamp, taskId)
      const nextPosition = this.db.prepare(`SELECT COALESCE(MAX(position), -1) + 1 AS position FROM daily_task_order WHERE local_date = ?`)
        .get(requestedDate) as { position: number }
      this.db.prepare(`INSERT INTO daily_task_order (local_date, task_id, position, updated_at)
                       VALUES (?, ?, ?, ?) ON CONFLICT(local_date, task_id) DO UPDATE SET position = excluded.position, updated_at = excluded.updated_at`)
        .run(requestedDate, taskId, Number(nextPosition.position), timestamp)
      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
                       VALUES (?, 'task_moved', 'task', ?, ?, ?)`)
        .run(randomUUID(), taskId, json({ from: task.currentDate, to: requestedDate }), timestamp)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.getToday(requestedDate)
  }

  skipTask(taskId: string): void {
    const task = this.taskRow(taskId)
    if (task.status === 'completed') throw new Error('已完成任务不能跳过。')
    if (this.getActiveFocus()?.taskId === taskId) throw new Error('请先结束当前专注。')
    const timestamp = now()
    this.db.prepare("UPDATE tasks SET status = 'skipped', updated_at = ? WHERE id = ?").run(timestamp, taskId)
    this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
                     VALUES (?, 'task_skipped', 'task', ?, '{}', ?)`)
      .run(randomUUID(), taskId, timestamp)
  }

  private planSchedule(planId: string): {
    id: string; name: string; status: string; startDate: string; expectedEndDate: string; studyWeekdays: number[]; weeklyStudyDays: number
  } {
    const row = this.db.prepare(`SELECT id, name, status, start_date AS startDate, expected_end_date AS expectedEndDate,
      study_weekdays_json AS studyWeekdaysJson, weekly_study_days AS weeklyStudyDays
      FROM learning_plans WHERE id = ? AND archived_at IS NULL`).get(planId) as Record<string, unknown> | undefined
    if (!row) throw new Error('找不到学习计划。')
    const configured = parseArray<number>(String(row.studyWeekdaysJson)).filter((item) => item >= 1 && item <= 7)
    const fallback = Array.from({ length: Math.min(7, Math.max(1, Number(row.weeklyStudyDays))) }, (_, index) => index + 1)
    return {
      id: String(row.id), name: String(row.name), status: String(row.status), startDate: String(row.startDate),
      expectedEndDate: String(row.expectedEndDate), studyWeekdays: configured.length ? configured : fallback,
      weeklyStudyDays: Number(row.weeklyStudyDays)
    }
  }

  private nextStudyDate(planId: string, fromDate: string): string {
    const plan = this.planSchedule(planId)
    for (let offset = 1; offset <= 14; offset += 1) {
      const candidate = addDays(fromDate, offset)
      if (plan.studyWeekdays.includes(weekday(candidate))) return candidate
    }
    throw new Error('无法计算下一个学习日。')
  }

  moveTaskToNextStudyDay(taskId: string, fromDate: string): TodayWorkspace {
    if (!isLocalDate(fromDate)) throw new Error('日期格式无效。')
    const task = this.taskRow(taskId)
    if (this.planSchedule(task.planId).status === 'paused') throw new Error('计划已暂停，不能重新排期。')
    return this.moveTask(taskId, this.nextStudyDate(task.planId, fromDate))
  }

  previewRedistributeOverdue(planId: string, requestedDate: string): SchedulePreview {
    if (!isLocalDate(requestedDate)) throw new Error('日期格式无效。')
    const plan = this.planSchedule(planId)
    if (plan.status === 'paused') throw new Error('计划已暂停，不能自动均摊。')
    const tasks = this.listTasks("t.plan_id = ? AND t.current_date < ? AND t.status NOT IN ('completed', 'skipped')", [planId, requestedDate])
    if (!tasks.length) throw new Error('该计划没有需要均摊的逾期任务。')
    const weekEnd = addDays(requestedDate, 7 - weekday(requestedDate))
    const candidates: string[] = []
    for (let cursor = requestedDate; cursor <= weekEnd; cursor = addDays(cursor, 1)) {
      if (plan.studyWeekdays.includes(weekday(cursor))) candidates.push(cursor)
    }
    if (!candidates.length) candidates.push(this.nextStudyDate(planId, weekEnd))
    const loads = new Map(candidates.map((date) => {
      const row = this.db.prepare(`SELECT COALESCE(SUM(estimated_minutes), 0) AS minutes FROM tasks
        WHERE current_date = ? AND status NOT IN ('completed', 'skipped') AND archived_at IS NULL`).get(date) as { minutes: number }
      return [date, Number(row.minutes)] as const
    }))
    let minimumIndex = 0
    const moves = tasks.map((task) => {
      let chosenIndex = minimumIndex
      for (let index = minimumIndex; index < candidates.length; index += 1) {
        if ((loads.get(candidates[index]) ?? 0) < (loads.get(candidates[chosenIndex]) ?? 0)) chosenIndex = index
      }
      minimumIndex = chosenIndex
      const toDate = candidates[chosenIndex]
      loads.set(toDate, (loads.get(toDate) ?? 0) + task.estimatedMinutes)
      return { entityKind: 'task' as const, entityId: task.id, name: task.name, fromDate: task.currentDate ?? '', toDate, estimatedMinutes: task.estimatedMinutes }
    })
    const preview: SchedulePreview = { id: randomUUID(), kind: 'redistribute_overdue', planId, planName: plan.name, createdAt: now(), moves }
    this.schedulePreviews.set(preview.id, preview)
    return preview
  }

  getPlanPause(planId: string): PlanPauseState | undefined {
    const row = this.db.prepare(`SELECT id, plan_id AS planId, paused_at AS pausedAt,
      planned_resume_date AS plannedResumeDate, pause_reviews AS pauseReviews, extensions_json AS extensionsJson
      FROM plan_pauses WHERE plan_id = ? AND resumed_at IS NULL ORDER BY paused_at DESC LIMIT 1`).get(planId) as Record<string, unknown> | undefined
    if (!row) return undefined
    let extensions: Record<string, unknown> = {}
    try { extensions = JSON.parse(String(row.extensionsJson)) as Record<string, unknown> } catch { extensions = {} }
    return {
      id: String(row.id), planId: String(row.planId), pausedAt: String(row.pausedAt),
      pausedDate: typeof extensions.pausedDate === 'string' ? extensions.pausedDate : String(row.pausedAt).slice(0, 10),
      plannedResumeDate: row.plannedResumeDate ? String(row.plannedResumeDate) : undefined,
      pauseReviews: Boolean(row.pauseReviews)
    }
  }

  pausePlan(planId: string, plannedResumeDate: string | undefined, pauseReviews: boolean): PlanWorkspace {
    if (plannedResumeDate && (!isLocalDate(plannedResumeDate) || plannedResumeDate < localDate())) throw new Error('预计恢复日期不能早于今天。')
    const plan = this.planSchedule(planId)
    if (['completed', 'archived'].includes(plan.status)) throw new Error('该计划不能暂停。')
    if (plan.status === 'paused') return this.getPlanWorkspace(planId)
    const active = this.getActiveFocus()
    if (active?.taskId && this.taskRow(active.taskId).planId === planId) throw new Error('请先结束该计划当前正在进行的专注。')
    if (active?.queueItemId) {
      const guidedPlan = this.db.prepare('SELECT plan_id AS planId FROM learning_queue_items WHERE id = ?').get(active.queueItemId) as { planId: string } | undefined
      if (guidedPlan?.planId === planId) throw new Error('请先结束该计划当前正在进行的专注。')
    }
    const timestamp = now()
    const pausedDate = localDate()
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare(`INSERT INTO plan_pauses
        (id, plan_id, paused_at, planned_resume_date, pause_reviews, created_at, updated_at, extensions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(randomUUID(), planId, timestamp, plannedResumeDate ?? null,
          pauseReviews ? 1 : 0, timestamp, timestamp, json({ previousStatus: plan.status, pausedDate }))
      this.db.prepare("UPDATE learning_plans SET status = 'paused', updated_at = ? WHERE id = ?").run(timestamp, planId)
      this.db.prepare(`UPDATE learning_queue_items SET status = 'cancelled', updated_at = ?,
        extensions_json = json_set(extensions_json, '$.cancelledForPlanPause', ?)
        WHERE plan_id = ? AND status IN ('queued','deferred') AND scheduled_date >= ?`)
        .run(timestamp, timestamp, planId, pausedDate)
      this.db.prepare(`INSERT INTO timeline_events
        (id, event_type, title, description, occurred_at, significance, source_kind, source_entity_id, created_at, updated_at, extensions_json)
        VALUES (?, 'plan_paused', ?, ?, ?, 'milestone', 'plan', ?, ?, ?, ?)`)
        .run(randomUUID(), `暂停计划｜${plan.name}`, plannedResumeDate ? `预计 ${plannedResumeDate} 恢复` : '未设置恢复日期', timestamp, planId, timestamp, timestamp, json({ pauseReviews }))
      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
        VALUES (?, 'plan_paused', 'plan', ?, ?, ?)`).run(randomUUID(), planId, json({ plannedResumeDate, pauseReviews }), timestamp)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.getPlanWorkspace(planId)
  }

  previewResumePlan(planId: string, resumedDate: string): SchedulePreview {
    if (!isLocalDate(resumedDate)) throw new Error('恢复日期格式无效。')
    const plan = this.planSchedule(planId)
    const pause = this.getPlanPause(planId)
    if (!pause || plan.status !== 'paused') throw new Error('该计划当前没有暂停。')
    if (resumedDate < pause.pausedDate) throw new Error('恢复日期不能早于暂停日期。')
    const shiftDays = differenceInDays(pause.pausedDate, resumedDate)
    const taskRows = this.listTasks("t.plan_id = ? AND t.current_date >= ? AND t.status NOT IN ('completed', 'skipped')", [planId, pause.pausedDate])
    const moves: SchedulePreview['moves'] = taskRows.map((task) => ({ entityKind: 'task' as const, entityId: task.id, name: task.name,
      fromDate: task.currentDate ?? pause.pausedDate, toDate: addDays(task.currentDate ?? pause.pausedDate, shiftDays), estimatedMinutes: task.estimatedMinutes }))
    if (pause.pauseReviews) {
      const reviewRows = this.db.prepare(`SELECT ri.id FROM review_items ri JOIN tasks t ON t.id = ri.task_id
        WHERE t.plan_id = ? AND ri.due_date >= ? AND ri.status IN ('pending', 'deferred') ORDER BY ri.due_date, ri.sequence`)
        .all(planId, pause.pausedDate) as unknown as Array<{ id: string }>
      for (const row of reviewRows) {
        const review = this.reviewRow(row.id)
        moves.push({ entityKind: 'review', entityId: review.id, name: `复习｜${review.taskName}`,
          fromDate: review.dueDate, toDate: addDays(review.dueDate, shiftDays), estimatedMinutes: 10 })
      }
    }
    const preview: SchedulePreview = {
      id: randomUUID(), kind: 'resume_plan', planId, planName: plan.name, createdAt: now(), moves, shiftDays,
      newStartDate: plan.startDate >= pause.pausedDate ? addDays(plan.startDate, shiftDays) : plan.startDate,
      newExpectedEndDate: addDays(plan.expectedEndDate, shiftDays)
    }
    this.schedulePreviews.set(preview.id, preview)
    return preview
  }

  confirmSchedule(previewId: string): void {
    const preview = this.schedulePreviews.get(previewId)
    if (!preview) throw new Error('排期预览不存在或已经失效。')
    if (Date.now() - new Date(preview.createdAt).valueOf() > 30 * 60 * 1000) {
      this.schedulePreviews.delete(previewId)
      throw new Error('排期预览已过期，请重新生成。')
    }
    // Validate before opening the write transaction. The preview is intentionally
    // optimistic: any intervening user change invalidates the whole operation.
    for (const move of preview.moves) {
      if (move.entityKind === 'task') {
        // CURRENT_DATE is a SQLite keyword, so the column must be qualified.
        const row = this.db.prepare('SELECT t.current_date AS currentDate, t.status FROM tasks t WHERE t.id = ?').get(move.entityId) as
          { currentDate: string; status: string } | undefined
        if (!row || row.currentDate !== move.fromDate || ['completed', 'skipped'].includes(row.status)) {
          throw new Error(`任务“${move.name}”已经发生变化，请重新生成预览。`)
        }
      } else {
        const row = this.db.prepare('SELECT due_date, status FROM review_items WHERE id = ?').get(move.entityId) as
          { due_date: string; status: string } | undefined
        if (!row || row.due_date !== move.fromDate || !['pending', 'deferred'].includes(row.status)) {
          throw new Error(`复习“${move.name}”已经发生变化，请重新生成预览。`)
        }
      }
    }
    const timestamp = now()
    this.db.exec('BEGIN IMMEDIATE')
    try {
      for (const move of preview.moves) {
        if (move.entityKind === 'task') {
          const result = this.db.prepare(`UPDATE tasks AS t
            SET current_date = ?, status = CASE WHEN status = 'deferred' THEN 'not_started' ELSE status END, updated_at = ?
            WHERE t.id = ? AND t.current_date = ? AND t.status NOT IN ('completed', 'skipped')`)
            .run(move.toDate, timestamp, move.entityId, move.fromDate)
          if (result.changes !== 1) throw new Error(`任务“${move.name}”已经发生变化，请重新生成预览。`)
          const position = this.db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS value FROM daily_task_order WHERE local_date = ?').get(move.toDate) as { value: number }
          this.db.prepare(`INSERT INTO daily_task_order (local_date, task_id, position, updated_at) VALUES (?, ?, ?, ?)
            ON CONFLICT(local_date, task_id) DO UPDATE SET position = excluded.position, updated_at = excluded.updated_at`)
            .run(move.toDate, move.entityId, position.value, timestamp)
        } else {
          const result = this.db.prepare(`UPDATE review_items SET due_date = ?, updated_at = ?
            WHERE id = ? AND due_date = ? AND status IN ('pending', 'deferred')`)
            .run(move.toDate, timestamp, move.entityId, move.fromDate)
          if (result.changes !== 1) throw new Error(`复习“${move.name}”已经发生变化，请重新生成预览。`)
        }
        this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
          VALUES (?, 'schedule_move_confirmed', ?, ?, ?, ?)`).run(randomUUID(), move.entityKind, move.entityId, json({ from: move.fromDate, to: move.toDate, previewId }), timestamp)
      }
      if (preview.kind === 'resume_plan') {
        const pause = this.getPlanPause(preview.planId)
        if (!pause) throw new Error('计划暂停状态已发生变化，请重新预览。')
        if (!preview.newStartDate || !preview.newExpectedEndDate) throw new Error('恢复计划预览缺少日期。')
        const status = localDate() < preview.newStartDate ? 'waiting' : 'active'
        this.db.prepare('UPDATE learning_plans SET status = ?, start_date = ?, expected_end_date = ?, updated_at = ? WHERE id = ?')
          .run(status, preview.newStartDate, preview.newExpectedEndDate, timestamp, preview.planId)
        this.db.prepare('UPDATE plan_pauses SET resumed_at = ?, shift_days = ?, updated_at = ? WHERE id = ?')
          .run(timestamp, preview.shiftDays ?? 0, timestamp, pause.id)
        this.db.prepare(`INSERT INTO timeline_events
          (id, event_type, title, description, occurred_at, significance, source_kind, source_entity_id, created_at, updated_at, extensions_json)
          VALUES (?, 'plan_resumed', ?, ?, ?, 'milestone', 'plan', ?, ?, ?, ?)`)
          .run(randomUUID(), `恢复计划｜${preview.planName}`, `未来任务顺延 ${preview.shiftDays ?? 0} 天`, timestamp, preview.planId, timestamp, timestamp, json({ previewId }))
      }
      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
        VALUES (?, 'schedule_preview_confirmed', 'plan', ?, ?, ?)`).run(randomUUID(), preview.planId, json({ previewId, kind: preview.kind, moveCount: preview.moves.length }), timestamp)
      this.db.exec('COMMIT')
      this.schedulePreviews.delete(previewId)
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }

  private focusSnapshot(sessionId: string): FocusSessionSnapshot {
    const row = this.db.prepare(`
      SELECT fs.id, fs.task_id AS taskId, fs.review_item_id AS reviewItemId,
             fs.learning_session_id AS learningSessionId, fs.queue_item_id AS queueItemId,
             COALESCE(t.name, ls.title) AS taskName, COALESCE(p.name, gp.name) AS planName, fs.mode,
             fs.planned_seconds AS plannedSeconds, fs.started_at AS startedAt, fs.ended_at AS endedAt,
             fs.paused_total_seconds AS pausedTotalSeconds, fs.pause_count AS pauseCount,
             fs.actual_seconds AS actualSeconds, fs.state, fs.normal_end AS normalEnd,
             fs.end_reason AS endReason,
             (SELECT started_at FROM focus_pauses fp WHERE fp.focus_session_id = fs.id AND fp.ended_at IS NULL LIMIT 1) AS pausedAt
      FROM focus_sessions fs
      LEFT JOIN tasks t ON t.id = fs.task_id
      LEFT JOIN learning_plans p ON p.id = t.plan_id
      LEFT JOIN learning_sessions ls ON ls.id = fs.learning_session_id
      LEFT JOIN learning_units lu ON lu.id = ls.unit_id
      LEFT JOIN atomic_capabilities ac ON ac.id = lu.capability_id
      LEFT JOIN capability_groups cg ON cg.id = ac.group_id
      LEFT JOIN learning_plans gp ON gp.id = cg.plan_id
      WHERE fs.id = ?
    `).get(sessionId) as Record<string, unknown> | undefined
    if (!row) throw new Error('找不到专注记录。')
    const startedMs = new Date(String(row.startedAt)).valueOf()
    const endedMs = row.endedAt ? new Date(String(row.endedAt)).valueOf() : Date.now()
    const openPauseSeconds = row.pausedAt ? Math.max(0, Math.floor((Date.now() - new Date(String(row.pausedAt)).valueOf()) / 1000)) : 0
    const pausedTotalSeconds = Number(row.pausedTotalSeconds) + openPauseSeconds
    const elapsedSeconds = row.actualSeconds == null
      ? Math.max(0, Math.floor((endedMs - startedMs) / 1000) - pausedTotalSeconds)
      : Number(row.actualSeconds)
    const plannedSeconds = Number(row.plannedSeconds)
    return {
      id: String(row.id),
      taskId: row.taskId ? String(row.taskId) : undefined,
      reviewItemId: row.reviewItemId ? String(row.reviewItemId) : undefined,
      learningSessionId: row.learningSessionId ? String(row.learningSessionId) : undefined,
      queueItemId: row.queueItemId ? String(row.queueItemId) : undefined,
      taskName: String(row.taskName),
      planName: String(row.planName),
      mode: String(row.mode) as FocusMode,
      state: String(row.state) as FocusSessionSnapshot['state'],
      plannedSeconds,
      elapsedSeconds,
      remainingSeconds: Math.max(0, plannedSeconds - elapsedSeconds),
      startedAt: String(row.startedAt),
      endedAt: row.endedAt ? String(row.endedAt) : undefined,
      pausedAt: row.pausedAt ? String(row.pausedAt) : undefined,
      pausedTotalSeconds,
      pauseCount: Number(row.pauseCount),
      actualSeconds: row.actualSeconds == null ? undefined : Number(row.actualSeconds),
      normalEnd: row.normalEnd == null ? undefined : Boolean(row.normalEnd),
      endReason: row.endReason ? String(row.endReason) : undefined
    }
  }

  getActiveFocus(): FocusSessionSnapshot | undefined {
    const row = this.db.prepare("SELECT id FROM focus_sessions WHERE state IN ('running', 'paused') ORDER BY started_at DESC LIMIT 1")
      .get() as { id: string } | undefined
    return row ? this.focusSnapshot(row.id) : undefined
  }

  startFocus(taskId: string, mode: FocusMode, plannedMinutes: number): FocusSessionSnapshot {
    if (!['standard', 'deep', 'continuous', 'custom'].includes(mode)) throw new Error('专注模式无效。')
    if (!Number.isInteger(plannedMinutes) || plannedMinutes < 1 || plannedMinutes > 480) throw new Error('本次专注时长必须为1至480分钟。')
    if (this.getActiveFocus()) throw new Error('已有正在进行的专注，请先结束它。')
    const task = this.taskRow(taskId)
    if (task.status === 'completed' || task.status === 'skipped') throw new Error('该任务已经结束，不能开始专注。')
    const plan = this.db.prepare('SELECT status FROM learning_plans WHERE id = ?').get(task.planId) as { status: string } | undefined
    if (plan?.status === 'paused') throw new Error('该学习计划已暂停，请恢复后再开始专注。')
    const timestamp = now()
    const id = randomUUID()
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare(`INSERT INTO focus_sessions
        (id, task_id, mode, planned_seconds, started_at, paused_total_seconds, pause_count, state, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 0, 0, 'running', ?, ?)`)
        .run(id, taskId, mode, plannedMinutes * 60, timestamp, timestamp, timestamp)
      this.db.prepare("UPDATE tasks SET status = 'in_progress', updated_at = ? WHERE id = ?").run(timestamp, taskId)
      this.db.prepare("UPDATE learning_plans SET status = 'active', updated_at = ? WHERE id = ? AND status = 'waiting'")
        .run(timestamp, task.planId)
      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
                       VALUES (?, 'focus_started', 'focus_session', ?, ?, ?)`)
        .run(randomUUID(), id, json({ taskId, mode, plannedMinutes }), timestamp)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.focusSnapshot(id)
  }

  pauseFocus(sessionId: string): FocusSessionSnapshot {
    const session = this.focusSnapshot(sessionId)
    if (session.state !== 'running') throw new Error('当前专注不在运行中。')
    const timestamp = now()
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare('INSERT INTO focus_pauses (id, focus_session_id, started_at, created_at) VALUES (?, ?, ?, ?)')
        .run(randomUUID(), sessionId, timestamp, timestamp)
      this.db.prepare("UPDATE focus_sessions SET state = 'paused', pause_count = pause_count + 1, updated_at = ? WHERE id = ?")
        .run(timestamp, sessionId)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.focusSnapshot(sessionId)
  }

  resumeFocus(sessionId: string): FocusSessionSnapshot {
    const session = this.focusSnapshot(sessionId)
    if (session.state !== 'paused' || !session.pausedAt) throw new Error('当前专注没有暂停。')
    const timestamp = now()
    const addedPauseSeconds = Math.max(0, Math.floor((new Date(timestamp).valueOf() - new Date(session.pausedAt).valueOf()) / 1000))
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare('UPDATE focus_pauses SET ended_at = ? WHERE focus_session_id = ? AND ended_at IS NULL')
        .run(timestamp, sessionId)
      this.db.prepare("UPDATE focus_sessions SET state = 'running', paused_total_seconds = paused_total_seconds + ?, updated_at = ? WHERE id = ?")
        .run(addedPauseSeconds, timestamp, sessionId)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.focusSnapshot(sessionId)
  }

  finishFocus(sessionId: string, normalEnd: boolean, endReason?: string): FocusSessionSnapshot {
    const session = this.focusSnapshot(sessionId)
    if (session.state === 'finished') return session
    const timestamp = now()
    const openPauseSeconds = session.pausedAt
      ? Math.max(0, Math.floor((new Date(timestamp).valueOf() - new Date(session.pausedAt).valueOf()) / 1000))
      : 0
    const totalPausedSeconds = session.pausedTotalSeconds
    const actualSeconds = Math.max(0, Math.floor((new Date(timestamp).valueOf() - new Date(session.startedAt).valueOf()) / 1000) - totalPausedSeconds)
    this.db.exec('BEGIN IMMEDIATE')
    try {
      if (session.pausedAt) {
        this.db.prepare('UPDATE focus_pauses SET ended_at = ? WHERE focus_session_id = ? AND ended_at IS NULL')
          .run(timestamp, sessionId)
      }
      this.db.prepare(`UPDATE focus_sessions SET state = 'finished', ended_at = ?, actual_seconds = ?,
                       paused_total_seconds = paused_total_seconds + ?, normal_end = ?, end_reason = ?, updated_at = ? WHERE id = ?`)
        .run(timestamp, actualSeconds, openPauseSeconds, normalEnd ? 1 : 0, endReason ?? null, timestamp, sessionId)
      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
                       VALUES (?, 'focus_finished', 'focus_session', ?, ?, ?)`)
        .run(randomUUID(), sessionId, json({ actualSeconds, normalEnd, endReason }), timestamp)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.focusSnapshot(sessionId)
  }

  private guidedProgressPercent(planId: string): number {
    const row = this.db.prepare(`
      SELECT COALESCE(SUM(CASE WHEN ac.status = 'mastered' THEN ac.weight ELSE 0 END), 0) AS mastered,
             COALESCE(SUM(ac.weight), 0) AS total
      FROM atomic_capabilities ac JOIN capability_groups cg ON cg.id = ac.group_id
      WHERE cg.plan_id = ?
    `).get(planId) as { mastered: number; total: number }
    return Number(row.total) > 0 ? Math.round(Number(row.mastered) * 100 / Number(row.total)) : 0
  }

  private guidedItem(queueItemId: string): GuidedSessionItem {
    const row = this.db.prepare(`
      SELECT qi.id AS queueItemId, qi.review_item_id AS reviewItemId, qi.plan_id AS courseId, p.name AS courseName, p.color AS courseColor,
             cg.name AS capabilityGroupName, ac.id AS capabilityId, ac.name AS capabilityName, ac.status AS capabilityStatus,
             lu.id AS unitId, lu.title AS unitTitle, ls.id AS sessionId, ls.title AS sessionTitle,
             ls.session_type AS sessionType, ls.objective, ls.duration_minutes AS durationMinutes,
             ls.material_json AS materialJson, ls.instructions_json AS instructionsJson,
             ls.output_requirement_json AS outputRequirementJson, qi.source_reason AS sourceReason,
             qi.queue_order AS queueOrder, qi.status, fd.id AS feedbackId, fd.mode AS feedbackMode,
             fd.criteria_json AS feedbackCriteriaJson, fd.correct_answer_json AS correctAnswerJson,
             fd.reference_answer AS referenceAnswer, fd.rubric_json AS rubricJson,
             fd.result_mapping_json AS resultMappingJson,
             (SELECT COUNT(*) FROM learning_sessions pos WHERE pos.unit_id = ls.unit_id AND pos.sequence <= ls.sequence) AS sessionPosition,
             (SELECT COUNT(*) FROM learning_sessions total WHERE total.unit_id = ls.unit_id) AS sessionTotal
      FROM learning_queue_items qi
      JOIN learning_sessions ls ON ls.id = qi.session_id
      JOIN learning_units lu ON lu.id = ls.unit_id
      JOIN atomic_capabilities ac ON ac.id = lu.capability_id
      JOIN capability_groups cg ON cg.id = ac.group_id
      JOIN learning_plans p ON p.id = qi.plan_id
      LEFT JOIN feedback_definitions fd ON fd.session_id = ls.id
      WHERE qi.id = ?
    `).get(queueItemId) as Record<string, unknown> | undefined
    if (!row) throw new Error('找不到自动学习队列项。')
    const reasonLabels: Record<string, string> = {
      mandatory_review: '到期复习', required_validation: '今日能力验证', unit_continuation: '继续当前单元',
      weekly_quota_deficit: '补齐本周配额', normal_sequence: '课程正常顺序', deferred_session: '延期周期', extension: '拓展学习'
    }
    const feedback = row.feedbackId ? {
      id: String(row.feedbackId),
      sessionId: String(row.sessionId),
      mode: String(row.feedbackMode) as FeedbackMode,
      criteria: parseArray<string>(String(row.feedbackCriteriaJson)),
      correctAnswer: row.correctAnswerJson ? JSON.parse(String(row.correctAnswerJson)) as unknown : undefined,
      referenceAnswer: row.referenceAnswer ? String(row.referenceAnswer) : undefined,
      rubric: row.rubricJson ? JSON.parse(String(row.rubricJson)) as Record<string, unknown> : undefined,
      resultMapping: row.resultMappingJson ? JSON.parse(String(row.resultMappingJson)) as Record<string, CapabilityAssessmentResult> : undefined
    } : undefined
    return {
      queueItemId: String(row.queueItemId), reviewItemId: row.reviewItemId ? String(row.reviewItemId) : undefined,
      courseId: String(row.courseId), courseName: String(row.courseName),
      courseColor: row.courseColor ? String(row.courseColor) : undefined, capabilityGroupName: String(row.capabilityGroupName),
      capabilityId: String(row.capabilityId), capabilityName: String(row.capabilityName), capabilityStatus: String(row.capabilityStatus) as AtomicCapabilityStatus,
      unitId: String(row.unitId), unitTitle: String(row.unitTitle), sessionId: String(row.sessionId), sessionTitle: String(row.sessionTitle),
      sessionType: String(row.sessionType), objective: String(row.objective), durationMinutes: Number(row.durationMinutes),
      material: JSON.parse(String(row.materialJson)) as Record<string, unknown>, instructions: parseArray<string>(String(row.instructionsJson)),
      outputRequirement: JSON.parse(String(row.outputRequirementJson)) as GuidedSessionItem['outputRequirement'], feedback,
      sourceReason: String(row.sourceReason) as GuidedSessionItem['sourceReason'], sourceReasonLabel: reasonLabels[String(row.sourceReason)] ?? String(row.sourceReason),
      queueOrder: Number(row.queueOrder), status: String(row.status) as GuidedSessionItem['status'],
      sessionPosition: Number(row.sessionPosition), sessionTotal: Number(row.sessionTotal)
    }
  }

  private ensureGuidedQueue(date: string): void {
    if (!isLocalDate(date)) throw new Error('日期无效。')
    const timestamp = now()
    const currentMax = this.db.prepare('SELECT COALESCE(MAX(queue_order), -1) AS value FROM learning_queue_items WHERE scheduled_date = ?')
      .get(date) as { value: number }
    let order = Number(currentMax.value) + 1
    const insert = this.db.prepare(`INSERT OR IGNORE INTO learning_queue_items
      (id, plan_id, session_id, review_item_id, scheduled_date, priority_bucket, priority, queue_order, status,
       source_reason, manual_override, generation_key, created_at, updated_at, extensions_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'queued', ?, 0, ?, ?, ?, ?)`)

    const dueReviews = this.db.prepare(`
      SELECT ri.id AS reviewId, cg.plan_id AS planId, ri.learning_session_id AS sessionId
      FROM review_items ri
      JOIN atomic_capabilities ac ON ac.id = ri.atomic_capability_id
      JOIN capability_groups cg ON cg.id = ac.group_id
      JOIN learning_plans p ON p.id = cg.plan_id
      WHERE ri.status IN ('pending','deferred') AND ri.due_date <= ? AND p.status <> 'paused'
        AND ri.learning_session_id IS NOT NULL
      ORDER BY ri.due_date, ri.sequence, ri.id
    `).all(date) as unknown as Array<{ reviewId: string; planId: string; sessionId: string }>
    for (const review of dueReviews) {
      const key = `${date}:review:${review.reviewId}`
      const result = insert.run(randomUUID(), review.planId, review.sessionId, review.reviewId, date, 1, 100, order, 'mandatory_review', key, timestamp, timestamp, json({ explanation: '已到期能力复习' }))
      if (result.changes) order += 1
    }

    const monday = weekStart(date)
    const sunday = addDays(monday, 6)
    const plans = this.db.prepare(`
      SELECT id, priority, weekly_cycles AS weeklyCycles, rotation_weight AS rotationWeight,
             preferred_days_json AS preferredDaysJson, daily_cycle_limit AS dailyCycleLimit,
             minimum_cycles_per_week AS minimumCycles, maximum_cycles_per_week AS maximumCycles
      FROM learning_plans
      WHERE execution_mode = 'capability_guided' AND status NOT IN ('paused','completed','archived')
        AND start_date <= ? AND expected_end_date >= ?
      ORDER BY id
    `).all(date, date) as unknown as Array<Record<string, unknown>>
    const pool: Array<Record<string, unknown>> = []
    for (const plan of plans) {
      const planId = String(plan.id)
      const existingToday = this.db.prepare(`SELECT COUNT(*) AS value FROM learning_queue_items
        WHERE plan_id = ? AND scheduled_date = ? AND status NOT IN ('cancelled','skipped')`).get(planId, date) as { value: number }
      const weeklyCompleted = this.db.prepare(`SELECT COUNT(*) AS value FROM learning_queue_items
        WHERE plan_id = ? AND scheduled_date BETWEEN ? AND ? AND status = 'completed'`).get(planId, monday, sunday) as { value: number }
      const weeklyQueued = this.db.prepare(`SELECT COUNT(*) AS value FROM learning_queue_items
        WHERE plan_id = ? AND scheduled_date BETWEEN ? AND ? AND status NOT IN ('completed','cancelled','skipped')`).get(planId, monday, sunday) as { value: number }
      const weeklyTarget = Math.max(1, Number(plan.weeklyCycles ?? 1))
      const maximum = Math.max(weeklyTarget, Number(plan.maximumCycles ?? weeklyTarget))
      const dailyLimit = Math.max(1, Number(plan.dailyCycleLimit ?? 1))
      const availableToday = Math.max(0, dailyLimit - Number(existingToday.value))
      const availableWeek = Math.max(0, maximum - Number(weeklyCompleted.value) - Number(weeklyQueued.value))
      const preferred = parseArray<number>(String(plan.preferredDaysJson))
      const behindMinimum = Number(weeklyCompleted.value) + Number(weeklyQueued.value) < Number(plan.minimumCycles ?? 0)
      const desired = preferred.includes(weekday(date)) || behindMinimum ? Math.min(availableToday, availableWeek) : 0
      if (desired <= 0) continue
      const candidates = this.db.prepare(`
        SELECT ls.id AS sessionId, ls.is_validation AS isValidation, ls.is_extension AS isExtension,
               ac.status AS capabilityStatus, cg.sequence AS groupSequence, ac.id AS capabilityId,
               lu.sequence AS unitSequence, ls.sequence AS sessionSequence,
               CASE WHEN NOT EXISTS (
                 SELECT 1 FROM learning_sessions prior
                 WHERE prior.unit_id = ls.unit_id AND prior.sequence < ls.sequence
                   AND NOT EXISTS (SELECT 1 FROM learning_queue_items done WHERE done.session_id = prior.id AND done.status = 'completed')
               ) THEN 1 ELSE 0 END AS sequenceReady
        FROM learning_sessions ls
        JOIN learning_units lu ON lu.id = ls.unit_id
        JOIN atomic_capabilities ac ON ac.id = lu.capability_id
        JOIN capability_groups cg ON cg.id = ac.group_id
        WHERE cg.plan_id = ? AND ac.status <> 'mastered' AND ac.status <> 'paused'
          AND NOT EXISTS (
            SELECT 1 FROM atomic_capability_prerequisites ap
            JOIN atomic_capabilities prerequisite ON prerequisite.id = ap.prerequisite_id
            WHERE ap.capability_id = ac.id AND prerequisite.status <> 'mastered'
          )
          AND NOT EXISTS (
            SELECT 1 FROM learning_queue_items existing
            WHERE existing.session_id = ls.id AND existing.status IN ('queued','claimed','in_progress','awaiting_feedback','completed','deferred')
          )
        ORDER BY cg.sequence, ac.id, lu.sequence, ls.sequence, ls.id
        LIMIT ?
      `).all(planId, desired) as unknown as Array<Record<string, unknown>>
      candidates.forEach((candidate, slot) => {
        const status = String(candidate.capabilityStatus)
        const reason = Number(candidate.isValidation) && Number(candidate.sequenceReady) ? 'required_validation'
          : ['learning', 'practicing', 'validation_pending', 'reinforcement_needed'].includes(status) ? 'unit_continuation'
          : Number(weeklyCompleted.value) + Number(weeklyQueued.value) < weeklyTarget ? 'weekly_quota_deficit'
          : Number(candidate.isExtension) ? 'extension' : 'normal_sequence'
        const bucket = reason === 'required_validation' ? 2 : reason === 'unit_continuation' ? 3 : reason === 'weekly_quota_deficit' ? 4 : reason === 'extension' ? 7 : 5
        const priorityValue = String(plan.priority) === 'high' ? 3 : String(plan.priority) === 'low' ? 1 : 2
        pool.push({ ...candidate, planId, reason, bucket, priorityValue,
          fairRatio: (Number(weeklyCompleted.value) + Number(weeklyQueued.value) + slot) / (weeklyTarget * Math.max(0.1, Number(plan.rotationWeight ?? 1))) })
      })
    }
    pool.sort((a, b) => Number(a.bucket) - Number(b.bucket) || Number(a.fairRatio) - Number(b.fairRatio) ||
      Number(b.priorityValue) - Number(a.priorityValue) || String(a.planId).localeCompare(String(b.planId)) ||
      Number(a.groupSequence) - Number(b.groupSequence) || Number(a.unitSequence) - Number(b.unitSequence) || Number(a.sessionSequence) - Number(b.sessionSequence) ||
      String(a.sessionId).localeCompare(String(b.sessionId)))
    for (const candidate of pool) {
      const key = `${date}:session:${String(candidate.sessionId)}:normal`
      const result = insert.run(randomUUID(), String(candidate.planId), String(candidate.sessionId), null, date, Number(candidate.bucket),
        Number(candidate.priorityValue), order, String(candidate.reason), key, timestamp, timestamp,
        json({ fairRatio: candidate.fairRatio, explanation: String(candidate.reason) }))
      if (result.changes) order += 1
    }
  }

  getCockpit(date = localDate()): LearningCockpit {
    this.ensureGuidedQueue(date)
    const routeIds = this.db.prepare(`SELECT qi.id FROM learning_queue_items qi JOIN learning_plans p ON p.id = qi.plan_id
      WHERE qi.scheduled_date = ? AND qi.status IN ('queued','claimed','in_progress','deferred') AND p.status <> 'paused'
      ORDER BY CASE WHEN qi.manual_override = 1 THEN 0 ELSE 1 END, qi.priority_bucket, qi.queue_order, qi.id`)
      .all(date) as unknown as Array<{ id: string }>
    const route = routeIds.map((row) => this.guidedItem(row.id))
    const activeFocus = this.getActiveFocus()
    const planRows = this.db.prepare(`SELECT id, name, color, weekly_cycles AS weeklyCycles
      FROM learning_plans WHERE execution_mode = 'capability_guided' AND status NOT IN ('archived') ORDER BY name, id`)
      .all() as unknown as Array<Record<string, unknown>>
    const monday = weekStart(date)
    const sunday = addDays(monday, 6)
    const courses: GuidedCourseProgress[] = planRows.map((plan) => {
      const planId = String(plan.id)
      const counts = this.db.prepare(`
        SELECT
          (SELECT COUNT(*) FROM learning_sessions ls JOIN learning_units lu ON lu.id = ls.unit_id
            JOIN atomic_capabilities ac ON ac.id = lu.capability_id JOIN capability_groups cg ON cg.id = ac.group_id
            WHERE cg.plan_id = ? AND ls.is_required = 1 AND ls.is_extension = 0) AS executionTotal,
          (SELECT COUNT(DISTINCT qi.session_id) FROM learning_queue_items qi WHERE qi.plan_id = ? AND qi.status = 'completed' AND qi.review_item_id IS NULL) AS executionCompleted,
          (SELECT COUNT(*) FROM atomic_capabilities ac JOIN capability_groups cg ON cg.id = ac.group_id WHERE cg.plan_id = ?) AS capabilityTotal,
          (SELECT COUNT(*) FROM atomic_capabilities ac JOIN capability_groups cg ON cg.id = ac.group_id WHERE cg.plan_id = ? AND ac.status = 'mastered') AS capabilityMastered,
          (SELECT COALESCE(SUM(fs.actual_seconds),0) FROM focus_sessions fs JOIN learning_queue_items qi ON qi.id = fs.queue_item_id WHERE qi.plan_id = ? AND fs.state = 'finished') AS focusedSeconds,
          (SELECT COUNT(*) FROM learning_queue_items qi WHERE qi.plan_id = ? AND qi.scheduled_date BETWEEN ? AND ? AND qi.status = 'completed') AS weeklyCompleted,
          (SELECT COUNT(*) FROM learning_queue_items qi WHERE qi.plan_id = ? AND qi.scheduled_date = ? AND qi.status IN ('queued','claimed','in_progress','deferred')) AS todayRemaining
      `).get(planId, planId, planId, planId, planId, planId, monday, sunday, planId, date) as Record<string, unknown>
      const currentGroup = this.db.prepare(`SELECT cg.id, cg.name,
          COUNT(ac.id) AS total, SUM(CASE WHEN ac.status = 'mastered' THEN 1 ELSE 0 END) AS mastered,
          SUM(ac.weight) AS totalWeight, SUM(CASE WHEN ac.status = 'mastered' THEN ac.weight ELSE 0 END) AS masteredWeight
        FROM capability_groups cg JOIN atomic_capabilities ac ON ac.group_id = cg.id
        WHERE cg.plan_id = ? GROUP BY cg.id ORDER BY CASE WHEN SUM(CASE WHEN ac.status = 'mastered' THEN 1 ELSE 0 END) < COUNT(ac.id) THEN 0 ELSE 1 END, cg.sequence LIMIT 1`)
        .get(planId) as Record<string, unknown> | undefined
      return {
        courseId: planId, courseName: String(plan.name), courseColor: plan.color ? String(plan.color) : undefined,
        currentGroup: currentGroup ? String(currentGroup.name) : '尚未开始', executionCompleted: Number(counts.executionCompleted),
        executionTotal: Number(counts.executionTotal), capabilityMastered: Number(counts.capabilityMastered), capabilityTotal: Number(counts.capabilityTotal),
        capabilityProgressPercent: this.guidedProgressPercent(planId), currentGroupMastered: Number(currentGroup?.mastered ?? 0), currentGroupTotal: Number(currentGroup?.total ?? 0),
        currentGroupProgressPercent: Number(currentGroup?.totalWeight ?? 0) > 0 ? Math.round(Number(currentGroup?.masteredWeight ?? 0) * 100 / Number(currentGroup?.totalWeight)) : 0,
        weeklyCompleted: Number(counts.weeklyCompleted), weeklyTarget: Number(plan.weeklyCycles ?? 0), focusedSeconds: Number(counts.focusedSeconds), todayRemaining: Number(counts.todayRemaining)
      }
    })
    const totals = this.db.prepare(`SELECT
        COUNT(*) AS plannedCycles,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completedCycles,
        SUM(CASE WHEN status = 'deferred' THEN 1 ELSE 0 END) AS deferredCycles,
        SUM(CASE WHEN review_item_id IS NOT NULL AND status <> 'completed' THEN 1 ELSE 0 END) AS reviewCount
      FROM learning_queue_items WHERE scheduled_date = ?`).get(date) as Record<string, unknown>
    const focused = this.db.prepare(`SELECT COALESCE(SUM(actual_seconds),0) AS value FROM focus_sessions
      WHERE state = 'finished' AND substr(ended_at,1,10) = ?`).get(date) as { value: number }
    const studyDates = this.db.prepare(`SELECT DISTINCT substr(ended_at,1,10) AS day FROM focus_sessions
      WHERE state = 'finished' AND actual_seconds > 0 AND ended_at IS NOT NULL ORDER BY day DESC`).all() as unknown as Array<{ day: string }>
    let streakDays = 0
    let cursor = date
    const dates = new Set(studyDates.map((item) => item.day))
    while (dates.has(cursor)) { streakDays += 1; cursor = addDays(cursor, -1) }
    return {
      localDate: date,
      today: { plannedCycles: Number(totals.plannedCycles ?? 0), completedCycles: Number(totals.completedCycles ?? 0),
        focusedSeconds: Number(focused.value), reviewCount: Number(totals.reviewCount ?? 0), streakDays, deferredCycles: Number(totals.deferredCycles ?? 0) },
      courses, nextSession: route[0], route, activeFocus
    }
  }

  startNextGuidedSession(queueItemId?: string): { focus: FocusSessionSnapshot; item: GuidedSessionItem } {
    if (this.getActiveFocus()) throw new Error('已有正在进行的专注，请先结束它。')
    const date = localDate()
    this.ensureGuidedQueue(date)
    const row = queueItemId
      ? this.db.prepare(`SELECT qi.id FROM learning_queue_items qi JOIN learning_plans p ON p.id = qi.plan_id
          WHERE qi.id = ? AND qi.status IN ('queued','deferred') AND p.status <> 'paused'`).get(queueItemId) as { id: string } | undefined
      : this.db.prepare(`SELECT qi.id FROM learning_queue_items qi JOIN learning_plans p ON p.id = qi.plan_id
          WHERE qi.scheduled_date = ? AND qi.status IN ('queued','deferred') AND p.status <> 'paused'
          ORDER BY CASE WHEN qi.manual_override = 1 THEN 0 ELSE 1 END, qi.priority_bucket, qi.queue_order, qi.id LIMIT 1`).get(date) as { id: string } | undefined
    if (!row) throw new Error('今天没有可开始的能力课程周期。')
    const item = this.guidedItem(row.id)
    const timestamp = now()
    const focusId = randomUUID()
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const claim = this.db.prepare(`UPDATE learning_queue_items SET status = 'in_progress', started_at = ?, updated_at = ?
        WHERE id = ? AND status IN ('queued','deferred')`).run(timestamp, timestamp, row.id)
      if (claim.changes !== 1) throw new Error('该学习周期已经被处理，请刷新驾驶舱。')
      this.db.prepare(`INSERT INTO focus_sessions
        (id, learning_session_id, queue_item_id, mode, planned_seconds, started_at, paused_total_seconds, pause_count, state, created_at, updated_at)
        VALUES (?, ?, ?, 'standard', ?, ?, 0, 0, 'running', ?, ?)`)
        .run(focusId, item.sessionId, item.queueItemId, item.durationMinutes * 60, timestamp, timestamp, timestamp)
      this.db.prepare(`UPDATE atomic_capabilities SET status = CASE WHEN status = 'not_started' THEN 'learning' ELSE status END, updated_at = ? WHERE id = ?`)
        .run(timestamp, item.capabilityId)
      this.db.prepare("UPDATE learning_plans SET status = 'active', updated_at = ? WHERE id = ? AND status = 'waiting'").run(timestamp, item.courseId)
      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
        VALUES (?, 'guided_focus_started', 'focus_session', ?, ?, ?)`).run(randomUUID(), focusId, json({ queueItemId: item.queueItemId, sessionId: item.sessionId }), timestamp)
      this.db.exec('COMMIT')
    } catch (error) { this.db.exec('ROLLBACK'); throw error }
    return { focus: this.focusSnapshot(focusId), item: this.guidedItem(row.id) }
  }

  finishGuidedSession(sessionId: string, completionToken: string): GuidedCompletionResult {
    if (!completionToken || completionToken.length > 128) throw new Error('完成令牌无效。')
    let focus = this.focusSnapshot(sessionId)
    if (!focus.learningSessionId || !focus.queueItemId) throw new Error('该专注不是能力课程周期。')
    const queueItemId = focus.queueItemId
    if (focus.state !== 'finished') focus = this.finishFocus(sessionId, true, 'guided_session_complete')
    const existingToken = this.db.prepare('SELECT completion_token AS token FROM focus_sessions WHERE id = ?').get(sessionId) as { token?: string } | undefined
    const item = this.guidedItem(queueItemId)
    const before = this.guidedProgressPercent(item.courseId)
    if (existingToken?.token) {
      const state = this.db.prepare('SELECT status FROM learning_queue_items WHERE id = ?').get(item.queueItemId) as { status: GuidedCompletionResult['status'] }
      return { queueItemId: item.queueItemId, status: state.status, requiresFeedback: state.status === 'awaiting_feedback', progressBefore: before, progressAfter: before, nextSession: this.getCockpit().nextSession }
    }
    const validationRow = this.db.prepare('SELECT is_validation AS value FROM learning_sessions WHERE id = ?').get(item.sessionId) as { value: number }
    const requiresFeedback = item.outputRequirement.required || Boolean(item.feedback) || Boolean(validationRow.value)
    const timestamp = now()
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const tokenUpdate = this.db.prepare('UPDATE focus_sessions SET completion_token = ?, updated_at = ? WHERE id = ? AND completion_token IS NULL')
        .run(completionToken, timestamp, sessionId)
      if (tokenUpdate.changes !== 1) throw new Error('本轮已经存档。')
      this.db.prepare(`UPDATE learning_queue_items SET status = ?, completed_at = CASE WHEN ? = 0 THEN ? ELSE completed_at END, updated_at = ? WHERE id = ?`)
        .run(requiresFeedback ? 'awaiting_feedback' : 'completed', requiresFeedback ? 1 : 0, timestamp, timestamp, item.queueItemId)
      if (!requiresFeedback) this.db.prepare(`UPDATE atomic_capabilities SET status = CASE WHEN status = 'learning' THEN 'practicing' ELSE status END, updated_at = ? WHERE id = ?`)
        .run(timestamp, item.capabilityId)
      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
        VALUES (?, 'guided_session_archived', 'learning_queue_item', ?, ?, ?)`)
        .run(randomUUID(), item.queueItemId, json({ requiresFeedback, actualSeconds: focus.actualSeconds }), timestamp)
      this.db.exec('COMMIT')
    } catch (error) { this.db.exec('ROLLBACK'); throw error }
    const after = this.guidedProgressPercent(item.courseId)
    return { queueItemId: item.queueItemId, status: requiresFeedback ? 'awaiting_feedback' : 'completed', requiresFeedback,
      progressBefore: before, progressAfter: after, nextSession: requiresFeedback ? undefined : this.getCockpit().nextSession }
  }

  submitGuidedFeedback(input: GuidedFeedbackInput): GuidedFeedbackResult {
    const allowed: CapabilityAssessmentResult[] = ['mastered', 'passed_with_hint', 'needs_reinforcement', 'failed', 'skipped']
    if (!allowed.includes(input.result)) throw new Error('反馈结果无效。')
    const item = this.guidedItem(input.queueItemId)
    let result = input.result
    if (item.feedback?.mode === 'objective' && item.feedback.correctAnswer !== undefined) {
      const normalizeAnswer = (value: unknown): string => JSON.stringify(value, (_key, entry) => typeof entry === 'string' ? entry.trim().toLocaleLowerCase() : entry)
      let actual: unknown = input.evidenceText?.trim() ?? ''
      try { actual = JSON.parse(String(actual)) as unknown } catch { /* plain text answers remain strings */ }
      result = normalizeAnswer(actual) === normalizeAnswer(item.feedback.correctAnswer) ? 'mastered' : 'needs_reinforcement'
    }
    if (item.status === 'completed' || item.status === 'skipped') {
      const statusRow = this.db.prepare('SELECT status, mastery_result AS result FROM atomic_capabilities WHERE id = ?').get(item.capabilityId) as { status: AtomicCapabilityStatus; result: CapabilityAssessmentResult }
      return { queueItemId: item.queueItemId, status: item.status, requiresFeedback: false, progressBefore: this.guidedProgressPercent(item.courseId),
        progressAfter: this.guidedProgressPercent(item.courseId), capabilityStatus: statusRow.status, result: statusRow.result, nextSession: this.getCockpit().nextSession }
    }
    if (item.status !== 'awaiting_feedback' && item.status !== 'in_progress') throw new Error('该周期当前不接受反馈。')
    const before = this.guidedProgressPercent(item.courseId)
    const timestamp = now()
    const capabilityStatus: AtomicCapabilityStatus = result === 'mastered' ? 'mastered'
      : result === 'skipped' ? item.capabilityStatus : 'reinforcement_needed'
    this.db.exec('BEGIN IMMEDIATE')
    try {
      let evidenceId: string | undefined
      if (input.evidenceText?.trim()) {
        evidenceId = randomUUID()
        this.db.prepare(`INSERT INTO evidence (id, kind, title, text_content, created_at, updated_at, extensions_json)
          VALUES (?, 'text', ?, ?, ?, ?, ?)`).run(evidenceId, `能力证据｜${item.capabilityName}`, input.evidenceText.trim(), timestamp, timestamp, json({ queueItemId: item.queueItemId }))
        this.db.prepare("INSERT INTO evidence_links (evidence_id, entity_type, entity_id) VALUES (?, 'atomic_capability', ?)").run(evidenceId, item.capabilityId)
        this.db.prepare("INSERT INTO evidence_links (evidence_id, entity_type, entity_id) VALUES (?, 'learning_session', ?)").run(evidenceId, item.sessionId)
      }
      this.db.prepare(`INSERT INTO capability_assessments
        (id, capability_id, session_id, queue_item_id, result, score, evidence_id, attempted_at, feedback_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(randomUUID(), item.capabilityId, item.sessionId, item.queueItemId, result, input.score ?? null, evidenceId ?? null, timestamp, json({ text: input.feedback }), timestamp)
      this.db.prepare(`UPDATE atomic_capabilities SET status = ?, mastery_result = ?, mastered_at = CASE WHEN ? = 'mastered' THEN ? ELSE mastered_at END, updated_at = ? WHERE id = ?`)
        .run(capabilityStatus, result, capabilityStatus, timestamp, timestamp, item.capabilityId)
      this.db.prepare(`UPDATE learning_queue_items SET status = ?, completed_at = ?, updated_at = ? WHERE id = ?`)
        .run(result === 'skipped' ? 'skipped' : 'completed', timestamp, timestamp, item.queueItemId)
      if (item.reviewItemId) {
        this.db.prepare(`UPDATE review_items SET status = 'completed', completed_at = ?, feedback = ?, updated_at = ? WHERE id = ?`)
          .run(timestamp, result, timestamp, item.reviewItemId)
      }
      if (result === 'mastered' && !item.reviewItemId) {
        const intervalsRow = this.db.prepare(`SELECT CASE WHEN lu.review_intervals_json <> '[]' THEN lu.review_intervals_json ELSE p.review_intervals_json END AS intervals
          FROM learning_units lu JOIN atomic_capabilities ac ON ac.id = lu.capability_id JOIN capability_groups cg ON cg.id = ac.group_id
          JOIN learning_plans p ON p.id = cg.plan_id WHERE lu.id = ?`).get(item.unitId) as { intervals: string }
        const insertReview = this.db.prepare(`INSERT INTO review_items
          (id, atomic_capability_id, learning_session_id, sequence, due_date, duration_minutes, status, created_at, updated_at, extensions_json)
          VALUES (?, ?, ?, ?, ?, 10, 'pending', ?, ?, ?)`)
        parseArray<number>(intervalsRow.intervals).forEach((offset, index) => insertReview.run(randomUUID(), item.capabilityId, item.sessionId, index + 1,
          addDays(localDate(), offset), timestamp, timestamp, json({ source: 'capability_mastered' })))
      } else if (result !== 'skipped' && result !== 'mastered') {
        const remedial = this.db.prepare(`SELECT COALESCE(remediation_unit_id, id) AS unitId FROM learning_units WHERE id = ?`).get(item.unitId) as { unitId: string }
        const remedialSession = this.db.prepare('SELECT id FROM learning_sessions WHERE unit_id = ? ORDER BY sequence, id LIMIT 1').get(remedial.unitId) as { id: string } | undefined
        if (remedialSession) this.db.prepare(`INSERT OR IGNORE INTO learning_queue_items
          (id, plan_id, session_id, scheduled_date, priority_bucket, priority, queue_order, status, source_reason, generation_key, created_at, updated_at, extensions_json)
          VALUES (?, ?, ?, ?, 3, 100, 0, 'queued', 'unit_continuation', ?, ?, ?, ?)`)
          .run(randomUUID(), item.courseId, remedialSession.id, localDate(), `reinforcement:${item.queueItemId}:${remedialSession.id}`, timestamp, timestamp,
            json({ assessmentResult: result, sourceQueueItemId: item.queueItemId }))
      }
      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
        VALUES (?, 'guided_feedback_saved', 'atomic_capability', ?, ?, ?)`)
        .run(randomUUID(), item.capabilityId, json({ result, queueItemId: item.queueItemId }), timestamp)
      this.db.exec('COMMIT')
    } catch (error) { this.db.exec('ROLLBACK'); throw error }
    const after = this.guidedProgressPercent(item.courseId)
    return { queueItemId: item.queueItemId, status: result === 'skipped' ? 'skipped' : 'completed', requiresFeedback: false,
      progressBefore: before, progressAfter: after, capabilityStatus, result, nextSession: this.getCockpit().nextSession }
  }

  switchNextGuidedSession(queueItemId: string): LearningCockpit {
    const target = this.db.prepare(`SELECT qi.scheduled_date AS date, qi.status FROM learning_queue_items qi
      JOIN learning_plans p ON p.id = qi.plan_id WHERE qi.id = ? AND p.status <> 'paused'`).get(queueItemId) as { date: string; status: string } | undefined
    if (!target || !['queued', 'deferred'].includes(target.status)) throw new Error('只能切换到尚未开始的周期。')
    const min = this.db.prepare('SELECT COALESCE(MIN(queue_order),0) AS value FROM learning_queue_items WHERE scheduled_date = ?').get(target.date) as { value: number }
    this.db.prepare('UPDATE learning_queue_items SET manual_override = 0 WHERE scheduled_date = ?').run(target.date)
    this.db.prepare('UPDATE learning_queue_items SET manual_override = 1, queue_order = ?, updated_at = ? WHERE id = ?').run(Number(min.value) - 1, now(), queueItemId)
    return this.getCockpit(target.date)
  }

  completeTask(input: CompleteTaskInput): TaskExecutionItem {
    const summary = input.summary.trim()
    if (!summary) throw new Error('请至少写一句学习记录。')
    const task = this.taskRow(input.taskId)
    if (task.status === 'completed') return task
    if (this.getActiveFocus()?.taskId === input.taskId) throw new Error('请先结束当前专注，再完成任务。')
    const timestamp = now()
    const completedDate = localDate()
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare("UPDATE tasks SET status = 'completed', completed_at = ?, updated_at = ? WHERE id = ?")
        .run(timestamp, timestamp, input.taskId)
      this.db.prepare(`INSERT INTO notes (id, entity_type, entity_id, kind, content, occurred_at, created_at, updated_at, extensions_json)
                       VALUES (?, 'task', ?, 'completion_summary', ?, ?, ?, ?, ?)`)
        .run(randomUUID(), input.taskId, summary, timestamp, timestamp, timestamp, json({ difficulty: input.difficulty, extraReview: input.extraReview }))
      if (input.confusion?.trim()) {
        this.db.prepare(`INSERT INTO notes (id, entity_type, entity_id, kind, content, occurred_at, created_at, updated_at)
                         VALUES (?, 'task', ?, 'current_problem', ?, ?, ?, ?)`)
          .run(randomUUID(), input.taskId, input.confusion.trim(), timestamp, timestamp, timestamp)
      }
      if (input.evidence?.trim()) {
        const evidenceId = randomUUID()
        this.db.prepare(`INSERT INTO evidence (id, kind, title, text_content, created_at, updated_at, extensions_json)
                         VALUES (?, 'text', ?, ?, ?, ?, ?)`)
          .run(evidenceId, `任务成果｜${task.name}`, input.evidence.trim(), timestamp, timestamp, json({ difficulty: input.difficulty }))
        this.db.prepare("INSERT INTO evidence_links (evidence_id, entity_type, entity_id) VALUES (?, 'task', ?)")
          .run(evidenceId, input.taskId)
        for (const capability of task.capabilities) {
          this.db.prepare("INSERT OR IGNORE INTO evidence_links (evidence_id, entity_type, entity_id) VALUES (?, 'capability', ?)")
            .run(evidenceId, capability.id)
        }
      }
      const rule = this.db.prepare(`
        SELECT id, offsets_days_json AS offsetsDaysJson FROM review_rules
        WHERE task_id = ? OR (task_id IS NULL AND plan_id = ?)
        ORDER BY CASE WHEN task_id = ? THEN 0 ELSE 1 END LIMIT 1
      `).get(input.taskId, task.planId, input.taskId) as { id: string; offsetsDaysJson: string } | undefined
      if (rule) {
        const offsets = parseArray<number>(rule.offsetsDaysJson)
        const insertReview = this.db.prepare(`INSERT OR IGNORE INTO review_items
          (id, task_id, rule_id, sequence, due_date, status, created_at, updated_at, extensions_json)
          VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?)`)
        offsets.forEach((offset, index) => insertReview.run(randomUUID(), input.taskId, rule.id, index + 1,
          addDays(completedDate, offset), timestamp, timestamp, json({ extraReview: input.extraReview })))
      }
      this.db.prepare(`INSERT INTO audit_events (id, action, entity_type, entity_id, payload_json, occurred_at)
                       VALUES (?, 'task_completed', 'task', ?, ?, ?)`)
        .run(randomUUID(), input.taskId, json({ difficulty: input.difficulty, extraReview: input.extraReview }), timestamp)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.taskRow(input.taskId)
  }

  getLearningRecords(limit = 100): LearningRecordItem[] {
    const safeLimit = Math.max(1, Math.min(500, Math.floor(limit)))
    const rows = this.db.prepare(`
      SELECT fs.id, fs.task_id AS taskId, t.name AS taskName, p.name AS planName, 'focus' AS kind,
             CASE WHEN fs.review_item_id IS NULL THEN '专注记录' ELSE '复习专注' END AS title,
             fs.end_reason AS content, fs.ended_at AS occurredAt,
             fs.actual_seconds AS durationSeconds
      FROM focus_sessions fs JOIN tasks t ON t.id = fs.task_id JOIN learning_plans p ON p.id = t.plan_id
      WHERE fs.state = 'finished'
      UNION ALL
      SELECT fs.id, fs.learning_session_id AS taskId, ls.title AS taskName, p.name AS planName, 'focus' AS kind,
             CASE WHEN qi.review_item_id IS NULL THEN '能力课程周期' ELSE '能力复习周期' END AS title,
             fs.end_reason AS content, fs.ended_at AS occurredAt, fs.actual_seconds AS durationSeconds
      FROM focus_sessions fs JOIN learning_sessions ls ON ls.id = fs.learning_session_id
      JOIN learning_units lu ON lu.id = ls.unit_id JOIN atomic_capabilities ac ON ac.id = lu.capability_id
      JOIN capability_groups cg ON cg.id = ac.group_id JOIN learning_plans p ON p.id = cg.plan_id
      LEFT JOIN learning_queue_items qi ON qi.id = fs.queue_item_id
      WHERE fs.state = 'finished'
      UNION ALL
      SELECT n.id, n.entity_id AS taskId, t.name AS taskName, p.name AS planName, 'note' AS kind,
             CASE n.kind WHEN 'completion_summary' THEN '学习总结' WHEN 'current_problem' THEN '当前困惑' ELSE n.kind END AS title,
             n.content, n.occurred_at AS occurredAt, NULL AS durationSeconds
      FROM notes n JOIN tasks t ON n.entity_type = 'task' AND t.id = n.entity_id JOIN learning_plans p ON p.id = t.plan_id
      UNION ALL
      SELECT n.id, ri.task_id AS taskId, t.name AS taskName, p.name AS planName, 'note' AS kind,
             '复习记录' AS title, n.content, n.occurred_at AS occurredAt, NULL AS durationSeconds
      FROM notes n JOIN review_items ri ON n.entity_type = 'review_item' AND ri.id = n.entity_id
      JOIN tasks t ON t.id = ri.task_id JOIN learning_plans p ON p.id = t.plan_id
      UNION ALL
      SELECT e.id, el.entity_id AS taskId, t.name AS taskName, p.name AS planName, 'evidence' AS kind,
             COALESCE(e.title, '学习成果') AS title, e.text_content AS content, e.created_at AS occurredAt,
             NULL AS durationSeconds
      FROM evidence e JOIN evidence_links el ON el.evidence_id = e.id AND el.entity_type = 'task'
      JOIN tasks t ON t.id = el.entity_id JOIN learning_plans p ON p.id = t.plan_id
      ORDER BY occurredAt DESC LIMIT ?
    `).all(safeLimit) as unknown as LearningRecordItem[]
    return rows.map((row) => ({
      ...row,
      durationSeconds: row.durationSeconds == null ? undefined : Number(row.durationSeconds)
    }))
  }

  close(): void {
    this.db.close()
  }
}
