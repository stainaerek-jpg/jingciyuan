import { copyFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it } from 'vitest'
import { LearningDatabase } from './database'
import { ImportService } from './importer'
import { validGuidedCourse, validPackage } from './test-fixtures'

const cleanup: string[] = []

afterEach(() => {
  for (const directory of cleanup.splice(0)) rmSync(directory, { recursive: true, force: true })
})

function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'learning-executor-test-'))
  cleanup.push(directory)
  const databasePath = join(directory, 'app.sqlite')
  const database = new LearningDatabase(databasePath)
  return { directory, databasePath, database, importer: new ImportService(database, directory) }
}

const testLocalDate = () => {
  const value = new Date()
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

const plusDays = (value: string, offset: number) => {
  const date = new Date(`${value}T12:00:00`)
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function completedSetup() {
  const context = setup()
  const preview = context.importer.previewText(JSON.stringify(validPackage()))
  context.database.confirmImport(preview.importRunId)
  context.database.completeTask({ taskId: 'task-example-001', summary: '完成基础学习。', evidence: '保留成果。' })
  return context
}

describe('import transaction', () => {
  it('starts empty and atomically imports a confirmed preview', () => {
    const { database, importer } = setup()
    expect(database.getOverview()).toMatchObject({ planCount: 0, taskCount: 0, capabilityCount: 0 })
    const preview = importer.previewText(JSON.stringify(validPackage()))
    expect(preview.valid).toBe(true)
    expect(database.getOverview().planCount).toBe(0)
    const overview = database.confirmImport(preview.importRunId)
    expect(overview).toMatchObject({ planCount: 1, taskCount: 1, capabilityCount: 1 })
    expect(overview.plans[0]).toMatchObject({ name: '通用示例计划', version: '1.0.0', stageCount: 1, taskCount: 1 })
    database.close()
  })

  it('does not allow an invalid preview to enter formal tables', () => {
    const { database, importer } = setup()
    const invalid = validPackage()
    invalid.tasks[0].completionCriteria = []
    const preview = importer.previewText(JSON.stringify(invalid))
    expect(preview.valid).toBe(false)
    expect(() => database.confirmImport(preview.importRunId)).toThrow('未通过校验')
    expect(database.getOverview().planCount).toBe(0)
    database.close()
  })

  it('does not silently treat a duplicate plan as a new plan', () => {
    const { database, importer } = setup()
    const first = importer.previewText(JSON.stringify(validPackage()), 'first.json')
    database.confirmImport(first.importRunId)
    const second = importer.previewText(JSON.stringify(validPackage()), 'second.json')
    expect(second.valid).toBe(false)
    expect(second.issues).toContainEqual(expect.objectContaining({ code: 'plan_already_exists' }))
    expect(database.getOverview().planCount).toBe(1)
    database.close()
  })

  it('imports a standalone capability system without creating a learning plan', () => {
    const { database, importer } = setup()
    const content = {
      schemaVersion: '1.0.0',
      packageId: 'pkg-capability-db-001',
      capabilitySystem: { id: 'capsys-db-001', version: '1.0.0', name: '能力系统示例' },
      capabilities: [
        { id: 'cap-db-parent-001', name: '父能力', purpose: '组织能力' },
        { id: 'cap-db-child-001', name: '子能力', purpose: '支持目标', parentId: 'cap-db-parent-001' }
      ]
    }
    const preview = importer.previewText(JSON.stringify(content), 'capability-system.json')
    expect(preview).toMatchObject({ valid: true, contentKind: 'capability_system' })
    const overview = database.confirmImport(preview.importRunId)
    expect(overview).toMatchObject({ planCount: 0, taskCount: 0, capabilityCount: 2, capabilitySystemCount: 1 })
    database.close()
  })

  it('exposes imported tasks as an executable daily workspace', () => {
    const { database, importer } = setup()
    const preview = importer.previewText(JSON.stringify(validPackage()))
    database.confirmImport(preview.importRunId)
    const today = database.getToday('2026-08-03')
    expect(today.tasks).toHaveLength(1)
    expect(today.tasks[0]).toMatchObject({
      id: 'task-example-001', name: '示例任务', estimatedMinutes: 60,
      status: 'not_started', operationRequirements: ['执行并记录']
    })
    expect(today.upcomingTasks).toHaveLength(0)
    database.close()
  })

  it('moves a future task into today and records a resumable focus session', () => {
    const { database, databasePath, importer } = setup()
    const preview = importer.previewText(JSON.stringify(validPackage()))
    database.confirmImport(preview.importRunId)
    const moved = database.moveTask('task-example-001', '2026-08-01')
    expect(moved.tasks[0]).toMatchObject({ currentDate: '2026-08-01' })
    const session = database.startFocus('task-example-001', 'standard', 25)
    expect(session).toMatchObject({ taskId: 'task-example-001', state: 'running', plannedSeconds: 1500 })
    database.close()

    const reopened = new LearningDatabase(databasePath)
    expect(reopened.getActiveFocus()).toMatchObject({ id: session.id, state: 'running' })
    const paused = reopened.pauseFocus(session.id)
    expect(paused).toMatchObject({ state: 'paused', pauseCount: 1 })
    expect(reopened.resumeFocus(session.id)).toMatchObject({ state: 'running' })
    expect(reopened.finishFocus(session.id, false, 'test')).toMatchObject({ state: 'finished', normalEnd: false })
    reopened.close()
  })

  it('requires a learning summary and stores focus, notes, evidence and review-ready completion', () => {
    const { database, importer } = setup()
    const preview = importer.previewText(JSON.stringify(validPackage()))
    database.confirmImport(preview.importRunId)
    expect(() => database.completeTask({ taskId: 'task-example-001', summary: '   ' })).toThrow('至少写一句')
    const session = database.startFocus('task-example-001', 'custom', 1)
    database.finishFocus(session.id, false, 'test')
    const completed = database.completeTask({
      taskId: 'task-example-001', summary: '完成了一次可验证练习。', evidence: '保存了实践结果。',
      confusion: '仍需复习一个概念。', difficulty: 'harder', extraReview: true
    })
    expect(completed.status).toBe('completed')
    const records = database.getLearningRecords()
    expect(records.map((record) => record.kind)).toEqual(expect.arrayContaining(['focus', 'note', 'evidence']))
    database.close()
  })

  it('creates the transparent 1, 3, 7, 14 and 30 day review queue and supports review focus recovery', () => {
    const { database, databasePath } = completedSetup()
    const today = testLocalDate()
    const first = database.getReviews(plusDays(today, 1))
    expect(first.today).toHaveLength(1)
    expect([...first.overdue, ...first.today, ...first.upcoming].map((item) => item.dueDate))
      .toEqual([1, 3, 7, 14, 30].map((offset) => plusDays(today, offset)))
    const session = database.startReviewFocus(first.today[0].id, 10)
    expect(session).toMatchObject({ taskId: 'task-example-001', reviewItemId: first.today[0].id, plannedSeconds: 600 })
    database.close()
    const reopened = new LearningDatabase(databasePath)
    expect(reopened.getActiveFocus()).toMatchObject({ id: session.id, reviewItemId: first.today[0].id })
    reopened.finishFocus(session.id, false, 'test')
    reopened.close()
  })

  it.each([
    ['mastered', 3, undefined],
    ['basic', 4, plusDays(testLocalDate(), 3)],
    ['vague', 4, plusDays(testLocalDate(), 3)],
    ['forgot', 4, plusDays(testLocalDate(), 1)],
    ['relearn', 5, plusDays(testLocalDate(), 1)]
  ] as const)('applies the %s review feedback rule without duplicate dates', (feedback, pendingCount, expectedNext) => {
    const { database } = completedSetup()
    const today = testLocalDate()
    const first = database.getReviews(plusDays(today, 1)).today[0]
    database.completeReview({ reviewItemId: first.id, feedback, note: `反馈：${feedback}` })
    const workspace = database.getReviews(today)
    const pending = [...workspace.overdue, ...workspace.today, ...workspace.upcoming]
    expect(pending).toHaveLength(pendingCount)
    expect(new Set(pending.map((item) => item.dueDate)).size).toBe(pending.length)
    if (expectedNext) expect(pending[0].dueDate).toBe(expectedNext)
    database.close()
  })

  it('surfaces missed tasks and confirms an order-preserving weekday redistribution preview', () => {
    const { database, importer } = setup()
    const pkg = validPackage()
    pkg.tasks.push({ ...pkg.tasks[0], id: 'task-example-002', name: '第二个示例任务' })
    database.confirmImport(importer.previewText(JSON.stringify(pkg)).importRunId)
    expect(database.getPlanWorkspace('plan-example-001').stages[0].weeks[0].tasks.map((task) => task.currentDate))
      .toEqual(['2026-08-03', '2026-08-03'])
    const workspace = database.getToday('2026-08-04')
    expect(workspace.overdueTasks.map((task) => task.id)).toEqual(['task-example-001', 'task-example-002'])
    const preview = database.previewRedistributeOverdue('plan-example-001', '2026-08-04')
    expect(database.getPlanWorkspace('plan-example-001').stages[0].weeks[0].tasks.map((task) => task.currentDate))
      .toEqual(['2026-08-03', '2026-08-03'])
    expect(preview.moves).toHaveLength(2)
    expect(preview.moves.every((move) => [2, 3, 4, 5].includes(new Date(`${move.toDate}T12:00:00`).getDay()))).toBe(true)
    expect(preview.moves[0].toDate <= preview.moves[1].toDate).toBe(true)
    database.confirmSchedule(preview.id)
    expect(database.getToday('2026-08-04').tasks).toHaveLength(1)
    database.close()
  })

  it('pauses a plan, hides its tasks, and resumes with an atomic date shift', () => {
    const { database, importer } = setup()
    database.confirmImport(importer.previewText(JSON.stringify(validPackage())).importRunId)
    const today = testLocalDate()
    const paused = database.pausePlan('plan-example-001', plusDays(today, 2), false)
    expect(paused.status).toBe('paused')
    expect(database.getToday('2026-08-03').tasks).toHaveLength(0)
    expect(() => database.moveTask('task-example-001', plusDays(today, 1))).toThrow(/暂停/)
    const preview = database.previewResumePlan('plan-example-001', plusDays(today, 2))
    expect(preview.shiftDays).toBe(2)
    expect(preview.moves).toContainEqual(expect.objectContaining({ entityKind: 'task', fromDate: '2026-08-03', toDate: '2026-08-05' }))
    database.confirmSchedule(preview.id)
    const resumed = database.getPlanWorkspace('plan-example-001')
    expect(resumed.pause).toBeUndefined()
    expect(resumed.expectedEndDate).toBe('2026-08-11')
    expect(resumed.stages[0].weeks[0].tasks[0].currentDate).toBe('2026-08-05')
    database.close()
  })

  it('shifts pending reviews only when pause reviews was selected', () => {
    const { database } = completedSetup()
    const today = testLocalDate()
    const originalFirst = database.getReviews(plusDays(today, 1)).today[0].dueDate
    database.pausePlan('plan-example-001', plusDays(today, 2), true)
    expect(database.getReviews(plusDays(today, 1)).today).toHaveLength(0)
    const preview = database.previewResumePlan('plan-example-001', plusDays(today, 2))
    expect(preview.moves.some((move) => move.entityKind === 'review')).toBe(true)
    database.confirmSchedule(preview.id)
    expect(database.getReviews(plusDays(originalFirst, 2)).today).toHaveLength(1)
    database.close()
  })

  it('imports V2 courses and builds an idempotent fair multi-course queue', () => {
    const { database, importer } = setup()
    const today = testLocalDate()
    for (const suffix of ['a01', 'b01']) {
      const preview = importer.previewText(JSON.stringify(validGuidedCourse(today, plusDays(today, 30), suffix)))
      expect(preview).toMatchObject({ valid: true, contentKind: 'capability_guided_course' })
      database.confirmImport(preview.importRunId)
    }
    const first = database.getCockpit(today)
    const second = database.getCockpit(today)
    expect(first.courses).toHaveLength(2)
    expect(first.route).toHaveLength(4)
    expect(second.route.map((item) => item.queueItemId)).toEqual(first.route.map((item) => item.queueItemId))
    expect(first.route.slice(0, 2).map((item) => item.courseId)).toEqual(['course-guided-a01', 'course-guided-b01'])
    expect(first.nextSession).toMatchObject({ sourceReason: 'weekly_quota_deficit', durationMinutes: 25 })
    database.close()
  })

  it('starts one-click learning, restores the same timer, and auto-archives an ordinary session', () => {
    const { database, databasePath, importer } = setup()
    const today = testLocalDate()
    database.confirmImport(importer.previewText(JSON.stringify(validGuidedCourse(today, plusDays(today, 30), 'restore'))).importRunId)
    const started = database.startNextGuidedSession()
    expect(started).toMatchObject({ focus: { state: 'running', learningSessionId: 'session-learn-restore' }, item: { sessionTitle: '理解标准' } })
    database.close()

    const reopened = new LearningDatabase(databasePath)
    expect(reopened.getActiveFocus()).toMatchObject({ id: started.focus.id, queueItemId: started.item.queueItemId, state: 'running' })
    const completed = reopened.finishGuidedSession(started.focus.id, 'completion-restore-001')
    expect(completed).toMatchObject({ status: 'completed', requiresFeedback: false })
    expect(reopened.finishGuidedSession(started.focus.id, 'completion-restore-001')).toMatchObject({ status: 'completed' })
    expect(reopened.getCockpit(today).nextSession?.sessionId).toBe('session-validate-restore')
    reopened.close()
  })

  it('keeps hinted validation out of mastered progress and inserts reinforcement', () => {
    const { database, importer } = setup()
    const today = testLocalDate()
    database.confirmImport(importer.previewText(JSON.stringify(validGuidedCourse(today, plusDays(today, 30), 'hint'))).importRunId)
    const first = database.startNextGuidedSession()
    database.finishGuidedSession(first.focus.id, 'completion-hint-learn')
    const validation = database.startNextGuidedSession()
    expect(validation.item.sessionId).toBe('session-validate-hint')
    const waiting = database.finishGuidedSession(validation.focus.id, 'completion-hint-validation')
    expect(waiting).toMatchObject({ status: 'awaiting_feedback', requiresFeedback: true })
    const result = database.submitGuidedFeedback({ queueItemId: validation.item.queueItemId, result: 'passed_with_hint', evidenceText: '在提示下完成。' })
    expect(result).toMatchObject({ capabilityStatus: 'reinforcement_needed', progressAfter: 0 })
    expect(database.getCockpit(today).nextSession?.sourceReason).toBe('unit_continuation')
    database.close()
  })

  it('uses weighted mastered progress and generates capability reviews once validated', () => {
    const { database, importer } = setup()
    const today = testLocalDate()
    database.confirmImport(importer.previewText(JSON.stringify(validGuidedCourse(today, plusDays(today, 30), 'master'))).importRunId)
    const first = database.startNextGuidedSession()
    database.finishGuidedSession(first.focus.id, 'completion-master-learn')
    const validation = database.startNextGuidedSession()
    database.finishGuidedSession(validation.focus.id, 'completion-master-validation')
    const result = database.submitGuidedFeedback({ queueItemId: validation.item.queueItemId, result: 'mastered', evidenceText: '独立完成。' })
    expect(result).toMatchObject({ capabilityStatus: 'mastered', progressBefore: 0, progressAfter: 100 })
    expect(database.getCockpit(today).courses[0]).toMatchObject({ capabilityMastered: 1, capabilityTotal: 1, capabilityProgressPercent: 100 })
    expect(database.getCockpit(plusDays(today, 1)).today.reviewCount).toBe(1)
    database.close()
  })

  it('migrates a synthetic V1 database fixture to V3 without losing legacy rows', () => {
    const directory = mkdtempSync(join(tmpdir(), 'learning-executor-migration-'))
    cleanup.push(directory)
    const databasePath = join(directory, 'legacy.sqlite')
    copyFileSync(join(process.cwd(), 'fixtures', 'migration-v1', 'app.sqlite'), databasePath)
    const before = new DatabaseSync(databasePath)
    const countsBefore = before.prepare(`SELECT
      (SELECT COUNT(*) FROM learning_plans) AS plans,
      (SELECT COUNT(*) FROM tasks) AS tasks,
      (SELECT COUNT(*) FROM sources) AS sources`).get() as { plans: number; tasks: number; sources: number }
    expect(before.prepare('SELECT MAX(version) AS version FROM schema_migrations').get()).toMatchObject({ version: 1 })
    before.close()

    const migrated = new LearningDatabase(databasePath)
    migrated.close()
    const after = new DatabaseSync(databasePath)
    expect(after.prepare('SELECT MAX(version) AS version FROM schema_migrations').get()).toMatchObject({ version: 3 })
    expect(after.prepare(`SELECT
      (SELECT COUNT(*) FROM learning_plans) AS plans,
      (SELECT COUNT(*) FROM tasks) AS tasks,
      (SELECT COUNT(*) FROM sources) AS sources`).get()).toMatchObject(countsBefore)
    expect(after.prepare("SELECT execution_mode AS mode FROM learning_plans LIMIT 1").get()).toMatchObject({ mode: 'legacy_task' })
    expect(after.prepare('PRAGMA foreign_key_check').all()).toEqual([])
    after.close()
  })

  it('removes a paused V2 course from the queue and regenerates it after resume', () => {
    const { database, importer } = setup()
    const today = testLocalDate()
    database.confirmImport(importer.previewText(JSON.stringify(validGuidedCourse(today, plusDays(today, 30), 'pause'))).importRunId)
    expect(database.getCockpit(today).route).toHaveLength(2)
    database.pausePlan('course-guided-pause', plusDays(today, 1), false)
    expect(database.getCockpit(today).route).toHaveLength(0)
    const preview = database.previewResumePlan('course-guided-pause', plusDays(today, 1))
    database.confirmSchedule(preview.id)
    expect(database.getCockpit(plusDays(today, 1)).route).toHaveLength(2)
    database.close()
  })

  it('automatically evaluates an objective answer instead of trusting the submitted result', () => {
    const { database, importer } = setup()
    const today = testLocalDate()
    const course = validGuidedCourse(today, plusDays(today, 30), 'objective')
    course.feedbackDefinitions[0].mode = 'objective'
    course.feedbackDefinitions[0].correctAnswer = 'expected answer'
    database.confirmImport(importer.previewText(JSON.stringify(course)).importRunId)
    const learning = database.startNextGuidedSession()
    database.finishGuidedSession(learning.focus.id, 'objective-learning')
    const validation = database.startNextGuidedSession()
    database.finishGuidedSession(validation.focus.id, 'objective-validation')
    const result = database.submitGuidedFeedback({ queueItemId: validation.item.queueItemId, result: 'failed', evidenceText: ' Expected Answer ' })
    expect(result).toMatchObject({ result: 'mastered', capabilityStatus: 'mastered', progressAfter: 100 })
    database.close()
  })

  it.each([
    ['needs_reinforcement', 'reinforcement_needed'],
    ['failed', 'reinforcement_needed'],
    ['skipped', 'practicing']
  ] as const)('preserves focus and applies the %s feedback path', (feedback, expectedStatus) => {
    const { database, importer } = setup()
    const today = testLocalDate()
    const suffix = `path-${feedback}`
    database.confirmImport(importer.previewText(JSON.stringify(validGuidedCourse(today, plusDays(today, 30), suffix))).importRunId)
    const learning = database.startNextGuidedSession()
    database.finishGuidedSession(learning.focus.id, `learning-${feedback}`)
    const validation = database.startNextGuidedSession()
    database.finishGuidedSession(validation.focus.id, `validation-${feedback}`)
    const result = database.submitGuidedFeedback({ queueItemId: validation.item.queueItemId, result: feedback, evidenceText: '保留本次结果。' })
    expect(result.capabilityStatus).toBe(expectedStatus)
    expect(result.progressAfter).toBe(0)
    expect(database.getLearningRecords().filter((record) => record.kind === 'focus')).toHaveLength(2)
    database.close()
  })
})
