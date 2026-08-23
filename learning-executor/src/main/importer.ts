import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import YAML from 'yaml'
import { capabilityGuidedCoursePackageSchema, capabilitySystemPackageSchema, learningPlanPackageSchema } from '../shared/schemas'
import type {
  AtomicCapabilityDefinition,
  CapabilityDefinition,
  CapabilityGuidedCoursePackage,
  CapabilityGroupDefinition,
  CapabilitySystemPackage,
  FeedbackDefinition,
  ImportIssue,
  ImportablePackage,
  ImportPreview,
  LearningPlanPackage,
  LearningSessionDefinition,
  LearningUnitDefinition,
  StageDefinition,
  TaskDefinition,
  WeekDefinition
} from '../shared/types'
import { LearningDatabase } from './database'

const MAX_IMPORT_BYTES = 5_000_000

const KNOWN_KEYS: Record<string, Set<string>> = {
  package: new Set(['$schema', 'schemaVersion', 'packageId', 'generatedAt', 'generator', 'plan', 'capabilities', 'stages', 'weeks', 'tasks', 'reviewRules', 'extensions']),
  capabilityPackage: new Set(['$schema', 'schemaVersion', 'packageId', 'generatedAt', 'generator', 'capabilitySystem', 'capabilities', 'extensions']),
  capabilitySystem: new Set(['id', 'version', 'name', 'description', 'extensions']),
  plan: new Set(['id', 'version', 'name', 'description', 'purpose', 'startDate', 'expectedEndDate', 'totalWeeks', 'weeklyStudyDays', 'studyWeekdays', 'suggestedDailyMinutes', 'priority', 'initialStatus', 'capabilityIds', 'finalOutcomes', 'color', 'tags', 'extensions']),
  capability: new Set(['id', 'name', 'description', 'category', 'parentId', 'purpose', 'currentStatus', 'currentLevel', 'levelDefinitions', 'tags', 'extensions']),
  level: new Set(['key', 'label', 'description', 'order']),
  stage: new Set(['id', 'planId', 'name', 'description', 'purpose', 'startWeek', 'endWeek', 'estimatedMinutes', 'outcomes', 'completionCriteria', 'capabilityIds', 'extensions']),
  week: new Set(['id', 'planId', 'stageId', 'weekIndex', 'name', 'objectives', 'extensions']),
  task: new Set(['id', 'planId', 'stageId', 'weekId', 'capabilityIds', 'name', 'description', 'purpose', 'type', 'estimatedMinutes', 'suggestedDate', 'dueDate', 'priority', 'materials', 'operationRequirements', 'completionCriteria', 'outcomeRequirements', 'reviewRuleId', 'extensions']),
  reviewRule: new Set(['id', 'planId', 'taskId', 'offsetDays', 'forms', 'extensions']),
  material: new Set(['kind', 'title', 'uri', 'description', 'extensions'])
}

const ARRAY_FIELDS = new Set([
  'outcomes', 'completionCriteria', 'capabilityIds', 'objectives', 'operationRequirements',
  'outcomeRequirements', 'finalOutcomes', 'tags', 'offsetDays', 'forms'
])
const NUMBER_FIELDS = new Set(['startWeek', 'endWeek', 'estimatedMinutes', 'weekIndex'])

const sha256 = (content: string): string => createHash('sha256').update(content, 'utf8').digest('hex')
const isCapabilitySystemPackage = (value: ImportablePackage): value is CapabilitySystemPackage =>
  typeof value.capabilitySystem === 'object' && value.capabilitySystem !== null
const isCapabilityGuidedCoursePackage = (value: ImportablePackage): value is CapabilityGuidedCoursePackage =>
  'executionMode' in value && value.executionMode === 'capability_guided' && 'course' in value

const WEEKDAY_KEYS: Record<string, number> = {
  monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6, sunday: 7
}

const semver3 = (value: unknown): unknown => {
  if (typeof value !== 'string') return value
  return /^\d+\.\d+$/.test(value) ? `${value}.0` : value
}

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}

function normalizeV2Input(input: Record<string, unknown>): Record<string, unknown> {
  const courseRaw = asRecord(input.course)
  const domainRaw = asRecord(courseRaw.domain ?? input.domain)
  const mapGroup = (item: unknown, index: number) => {
    const value = asRecord(item)
    return { ...value, sequence: value.sequence ?? index + 1 }
  }
  const mapCapability = (item: unknown) => {
    const value = asRecord(item)
    return {
      ...value,
      groupId: value.groupId ?? value.group_id,
      useContext: value.useContext ?? value.use_context,
      passCriteria: value.passCriteria ?? value.pass_criteria,
      prerequisiteIds: value.prerequisiteIds ?? value.prerequisites ?? value.prerequisite_ids ?? [],
      initialStatus: value.initialStatus ?? value.initial_status
    }
  }
  const mapUnit = (item: unknown) => {
    const value = asRecord(item)
    return {
      ...value,
      capabilityId: value.capabilityId ?? value.capability_id,
      requiredKnowledge: value.requiredKnowledge ?? value.required_knowledge ?? [],
      passCriteria: value.passCriteria ?? value.pass_criteria,
      remediationUnitId: (value.remediationUnitId ?? value.remediation_unit_id) || undefined,
      nextUnitId: (value.nextUnitId ?? value.next_unit_id) || undefined,
      reviewIntervals: value.reviewIntervals ?? value.review_intervals
    }
  }
  const mapSession = (item: unknown) => {
    const value = asRecord(item)
    const output = asRecord(value.outputRequirement ?? value.output_requirement ?? { type: 'none', required: false })
    return {
      ...value,
      unitId: value.unitId ?? value.unit_id,
      sessionType: value.sessionType ?? value.session_type ?? 'learning',
      durationMinutes: value.durationMinutes ?? value.duration_minutes ?? 25,
      outputRequirement: { ...output, required: output.required ?? output.type !== 'none' },
      nextSessionId: (value.nextSessionId ?? value.next_session_id) || undefined,
      required: value.required ?? value.is_required ?? true,
      validation: value.validation ?? value.is_validation ?? false,
      extension: value.extension ?? value.is_extension ?? false
    }
  }
  const mapFeedback = (item: unknown) => {
    const value = asRecord(item)
    return {
      ...value,
      sessionId: value.sessionId ?? value.session_id,
      correctAnswer: value.correctAnswer ?? value.correct_answer,
      referenceAnswer: value.referenceAnswer ?? value.reference_answer,
      resultMapping: value.resultMapping ?? value.result_mapping
    }
  }
  const preferredRaw = courseRaw.preferredDays ?? courseRaw.preferred_days ?? input.preferred_days ?? []
  const preferredDays = Array.isArray(preferredRaw)
    ? preferredRaw.map((item) => typeof item === 'string' ? WEEKDAY_KEYS[item.toLowerCase()] : item)
    : []
  const groupsRaw = input.capabilityGroups ?? input.capability_groups
  const capabilitiesRaw = input.atomicCapabilities ?? input.atomic_capabilities
  const unitsRaw = input.learningUnits ?? input.learning_units
  const sessionsRaw = input.learningSessions ?? input.learning_sessions
  const feedbackRaw = input.feedbackDefinitions ?? input.feedback_definitions
  return {
    ...input,
    schemaVersion: semver3(input.schemaVersion ?? input.schema_version),
    executionMode: input.executionMode ?? input.execution_mode ?? 'capability_guided',
    packageId: input.packageId ?? input.package_id,
    generatedAt: input.generatedAt ?? input.generated_at,
    course: {
      ...courseRaw,
      id: courseRaw.id ?? input.course_id,
      version: semver3(courseRaw.version ?? input.version),
      name: courseRaw.name ?? input.name,
      description: courseRaw.description ?? input.description,
      purpose: courseRaw.purpose ?? input.purpose,
      startDate: courseRaw.startDate ?? courseRaw.start_date ?? input.start_date,
      expectedEndDate: courseRaw.expectedEndDate ?? courseRaw.expected_end_date ?? input.expected_end_date,
      priority: courseRaw.priority ?? input.priority ?? 'normal',
      color: courseRaw.color ?? input.color,
      domain: {
        ...domainRaw,
        id: domainRaw.id ?? input.domain_id,
        name: domainRaw.name ?? input.domain_name,
        description: domainRaw.description ?? input.domain_description
      },
      weeklyCycles: courseRaw.weeklyCycles ?? courseRaw.weekly_cycles ?? input.weekly_cycles,
      rotationWeight: courseRaw.rotationWeight ?? courseRaw.rotation_weight ?? input.rotation_weight ?? 1,
      preferredDays,
      dailyCycleLimit: courseRaw.dailyCycleLimit ?? courseRaw.daily_cycle_limit ?? input.daily_cycle_limit ?? 2,
      minimumCyclesPerWeek: courseRaw.minimumCyclesPerWeek ?? courseRaw.minimum_cycles_per_week ?? input.minimum_cycles_per_week ?? 0,
      maximumCyclesPerWeek: courseRaw.maximumCyclesPerWeek ?? courseRaw.maximum_cycles_per_week ?? input.maximum_cycles_per_week ?? courseRaw.weeklyCycles ?? input.weekly_cycles,
      reviewIntervals: courseRaw.reviewIntervals ?? courseRaw.review_intervals ?? input.review_intervals ?? [1, 3, 7, 14, 30],
      tags: courseRaw.tags ?? input.tags ?? []
    },
    capabilityGroups: Array.isArray(groupsRaw) ? groupsRaw.map(mapGroup) : [],
    atomicCapabilities: Array.isArray(capabilitiesRaw) ? capabilitiesRaw.map(mapCapability) : [],
    learningUnits: Array.isArray(unitsRaw) ? unitsRaw.map(mapUnit) : [],
    learningSessions: Array.isArray(sessionsRaw) ? sessionsRaw.map(mapSession) : [],
    feedbackDefinitions: Array.isArray(feedbackRaw) ? feedbackRaw.map(mapFeedback) : []
  }
}

const issue = (severity: ImportIssue['severity'], code: string, path: string, message: string): ImportIssue => ({
  severity, code, path, message
})

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value
}

function daysBetween(start: string, end: string): number {
  return Math.floor((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000)
}

function collectDuplicates(values: string[]): string[] {
  const seen = new Set<string>()
  const duplicate = new Set<string>()
  for (const value of values) seen.has(value) ? duplicate.add(value) : seen.add(value)
  return [...duplicate]
}

function findCapabilityCycles(capabilities: CapabilityDefinition[]): string[] {
  const parents = new Map(capabilities.map((item) => [item.id, item.parentId]))
  const cycles = new Set<string>()
  for (const start of parents.keys()) {
    const path: string[] = []
    const positions = new Map<string, number>()
    let current: string | undefined = start
    while (current && parents.has(current)) {
      const position = positions.get(current)
      if (position !== undefined) {
        for (const member of path.slice(position)) cycles.add(member)
        break
      }
      positions.set(current, path.length)
      path.push(current)
      current = parents.get(current)
    }
  }
  return [...cycles]
}

function preserveUnknownFields(
  object: Record<string, unknown>,
  known: Set<string>,
  path: string,
  issues: ImportIssue[]
): void {
  const unknown: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(object)) {
    if (!known.has(key)) {
      unknown[key] = value
      issues.push(issue('warning', 'unknown_field', `${path}/${key}`, `未知字段“${key}”将保留在扩展数据中。`))
      delete object[key]
    }
  }
  if (Object.keys(unknown).length > 0) {
    const current = object.extensions && typeof object.extensions === 'object'
      ? object.extensions as Record<string, unknown>
      : {}
    const importedUnknown = current.importedUnknown && typeof current.importedUnknown === 'object'
      ? current.importedUnknown as Record<string, unknown>
      : {}
    object.extensions = { ...current, importedUnknown: { ...importedUnknown, ...unknown } }
  }
}

function normalizeUnknownFields(input: LearningPlanPackage, issues: ImportIssue[]): LearningPlanPackage {
  const normalized = structuredClone(input) as LearningPlanPackage
  preserveUnknownFields(normalized, KNOWN_KEYS.package, '', issues)
  preserveUnknownFields(normalized.plan, KNOWN_KEYS.plan, '/plan', issues)
  normalized.capabilities?.forEach((item, index) => preserveUnknownFields(item, KNOWN_KEYS.capability, `/capabilities/${index}`, issues))
  normalized.capabilities?.forEach((item, index) => item.levelDefinitions?.forEach((level, levelIndex) =>
    preserveUnknownFields(level, KNOWN_KEYS.level, `/capabilities/${index}/levelDefinitions/${levelIndex}`, issues)))
  normalized.stages.forEach((item, index) => preserveUnknownFields(item, KNOWN_KEYS.stage, `/stages/${index}`, issues))
  normalized.weeks?.forEach((item, index) => preserveUnknownFields(item, KNOWN_KEYS.week, `/weeks/${index}`, issues))
  normalized.tasks.forEach((item, index) => preserveUnknownFields(item, KNOWN_KEYS.task, `/tasks/${index}`, issues))
  normalized.tasks.forEach((item, index) => item.materials?.forEach((material, materialIndex) =>
    preserveUnknownFields(material, KNOWN_KEYS.material, `/tasks/${index}/materials/${materialIndex}`, issues)))
  normalized.reviewRules?.forEach((item, index) => preserveUnknownFields(item, KNOWN_KEYS.reviewRule, `/reviewRules/${index}`, issues))
  return normalized
}

function normalizeCapabilityUnknownFields(input: CapabilitySystemPackage, issues: ImportIssue[]): CapabilitySystemPackage {
  const normalized = structuredClone(input) as CapabilitySystemPackage
  preserveUnknownFields(normalized, KNOWN_KEYS.capabilityPackage, '', issues)
  preserveUnknownFields(normalized.capabilitySystem, KNOWN_KEYS.capabilitySystem, '/capabilitySystem', issues)
  normalized.capabilities.forEach((item, index) => {
    preserveUnknownFields(item, KNOWN_KEYS.capability, `/capabilities/${index}`, issues)
    item.levelDefinitions?.forEach((level, levelIndex) =>
      preserveUnknownFields(level, KNOWN_KEYS.level, `/capabilities/${index}/levelDefinitions/${levelIndex}`, issues))
  })
  return normalized
}

function parseScalar(value: string): unknown {
  if (value.trim() === '') return ''
  try {
    return YAML.parse(value)
  } catch {
    return value.trim()
  }
}

function assignMarkdownField(target: Record<string, unknown>, key: string, rawValue: string): void {
  let value = parseScalar(rawValue)
  if (NUMBER_FIELDS.has(key) && typeof value === 'string' && /^\d+$/.test(value)) value = Number(value)
  if (ARRAY_FIELDS.has(key)) {
    const values = Array.isArray(value) ? value : [value]
    const existing = Array.isArray(target[key]) ? target[key] as unknown[] : []
    target[key] = [...existing, ...values].filter((item) => item !== '')
  } else {
    target[key] = value
  }
}

function extractSection(body: string, heading: string): string {
  const lines = body.split(/\r?\n/)
  const start = lines.findIndex((line) => line.trim() === `## ${heading}`)
  if (start < 0) return ''
  const collected: string[] = []
  for (let index = start + 1; index < lines.length; index += 1) {
    if (/^##\s+/.test(lines[index])) break
    collected.push(lines[index])
  }
  return collected.join('\n').trim()
}

function parseMarkdownFields(lines: string[]): Record<string, unknown> {
  const yamlLines: string[] = []
  let collecting = false
  let inFence = false
  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const top = line.match(/^\s*-\s+([a-z_][a-z0-9_]*):\s*(.*)$/i)
    if (top) {
      collecting = true
      yamlLines.push(`${top[1]}: ${top[2]}`.trimEnd())
    } else if (collecting && (/^\s{2,}/.test(line) || line.trim() === '')) {
      yamlLines.push(line)
    } else if (line.trim()) {
      collecting = false
    }
  }
  if (yamlLines.length === 0) return {}
  const parsed = YAML.parse(yamlLines.join('\n')) as unknown
  return asRecord(parsed)
}

function parseFeedbackBlock(lines: string[], fallbackSessionId: string): Record<string, unknown> | undefined {
  const start = lines.findIndex((line) => line.trim() === '```feedback')
  if (start < 0) return undefined
  const end = lines.findIndex((line, index) => index > start && line.trim() === '```')
  if (end < 0) throw new Error(`学习周期 ${fallbackSessionId} 的 feedback 代码块没有结束。`)
  const parsed = asRecord(YAML.parse(lines.slice(start + 1, end).join('\n')))
  return { ...parsed, session_id: parsed.session_id ?? fallbackSessionId }
}

function parseMarkdownCourseV2(meta: Record<string, unknown>, body: string): Record<string, unknown> {
  const groups: Record<string, unknown>[] = []
  const capabilities: Record<string, unknown>[] = []
  const units: Record<string, unknown>[] = []
  const sessions: Record<string, unknown>[] = []
  const feedback: Record<string, unknown>[] = []
  const lines = body.split(/\r?\n/)
  let currentKind: 'group' | 'capability' | 'unit' | 'session' | undefined
  let currentId = ''
  let currentName = ''
  let currentLines: string[] = []
  let currentGroupId = ''
  let currentCapabilityId = ''
  let currentUnitId = ''

  const flush = () => {
    if (!currentKind) return
    const fields = parseMarkdownFields(currentLines)
    if (currentKind === 'group') {
      groups.push({ id: currentId, name: currentName, sequence: groups.length + 1, ...fields })
    } else if (currentKind === 'capability') {
      capabilities.push({ id: currentId, name: currentName, group_id: currentGroupId, ...fields })
    } else if (currentKind === 'unit') {
      units.push({ id: currentId, title: currentName, capability_id: currentCapabilityId, sequence: units.filter((item) => item.capability_id === currentCapabilityId).length + 1, ...fields })
    } else {
      sessions.push({ id: currentId, title: currentName, unit_id: currentUnitId, sequence: sessions.filter((item) => item.unit_id === currentUnitId).length + 1, ...fields })
      const definition = parseFeedbackBlock(currentLines, currentId)
      if (definition) feedback.push(definition)
    }
  }

  for (const line of lines) {
    const heading = line.match(/^(##|###|####|#####)\s+(Capability Group|Atomic Capability|Learning Unit|Learning Session)\s+\[([^\]]+)\]:\s*(.+)$/)
    if (!heading) {
      if (currentKind) currentLines.push(line)
      continue
    }
    flush()
    const [, , label, id, name] = heading
    currentLines = []
    currentId = id.trim()
    currentName = name.trim()
    if (label === 'Capability Group') {
      currentKind = 'group'; currentGroupId = currentId; currentCapabilityId = ''; currentUnitId = ''
    } else if (label === 'Atomic Capability') {
      currentKind = 'capability'; currentCapabilityId = currentId; currentUnitId = ''
    } else if (label === 'Learning Unit') {
      currentKind = 'unit'; currentUnitId = currentId
    } else {
      currentKind = 'session'
    }
  }
  flush()
  return normalizeV2Input({
    ...meta,
    course: {
      id: meta.course_id,
      version: meta.version,
      name: meta.name,
      description: meta.description,
      purpose: meta.purpose,
      start_date: meta.start_date,
      expected_end_date: meta.expected_end_date,
      priority: meta.priority,
      color: meta.color,
      domain: meta.domain ?? { id: meta.domain_id, name: meta.domain_name, description: meta.domain_description },
      weekly_cycles: meta.weekly_cycles,
      rotation_weight: meta.rotation_weight,
      preferred_days: meta.preferred_days,
      daily_cycle_limit: meta.daily_cycle_limit,
      minimum_cycles_per_week: meta.minimum_cycles_per_week,
      maximum_cycles_per_week: meta.maximum_cycles_per_week,
      review_intervals: meta.review_intervals,
      tags: meta.tags,
      extensions: meta.course_extensions
    },
    capability_groups: groups,
    atomic_capabilities: capabilities,
    learning_units: units,
    learning_sessions: sessions,
    feedback_definitions: feedback
  })
}

export function parseMarkdownPlan(content: string): unknown {
  const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!frontmatter) throw new Error('Markdown 缺少 YAML frontmatter。')
  const meta = YAML.parse(frontmatter[1]) as Record<string, unknown>
  if (!meta || typeof meta !== 'object') throw new Error('Markdown frontmatter 无效。')
  const body = content.slice(frontmatter[0].length)
  const schemaVersion = String(meta.schemaVersion ?? meta.schema_version ?? '')
  if (schemaVersion.startsWith('2.') || meta.executionMode === 'capability_guided' || meta.execution_mode === 'capability_guided') {
    return parseMarkdownCourseV2(meta, body)
  }
  if (meta.contentKind === 'capability_system' || meta.capabilitySystemId) {
    const capabilities: CapabilityDefinition[] = []
    let current: Record<string, unknown> | undefined
    for (const line of body.split(/\r?\n/)) {
      const heading = line.match(/^##\s+Capability\s+\[([^\]]+)\]:\s*(.+)$/)
      if (heading) {
        const item: CapabilityDefinition = { id: heading[1], name: heading[2].trim(), purpose: '' }
        capabilities.push(item)
        current = item
        continue
      }
      const field = line.match(/^\s*-\s+([A-Za-z][A-Za-z0-9]*):\s*(.*)$/)
      if (field && current) assignMarkdownField(current, field[1], field[2])
    }
    return {
      schemaVersion: meta.schemaVersion,
      packageId: meta.packageId,
      generatedAt: meta.generatedAt,
      generator: meta.generator,
      capabilitySystem: {
        id: meta.capabilitySystemId,
        version: meta.version,
        name: meta.name,
        description: meta.description,
        extensions: meta.extensions ?? {}
      },
      capabilities,
      extensions: {}
    }
  }
  const description = String(meta.description ?? extractSection(body, 'Description') ?? '').trim()
  const finalOutcomeSection = extractSection(body, 'Final Outcomes')
  const finalOutcomes = Array.isArray(meta.finalOutcomes)
    ? meta.finalOutcomes
    : finalOutcomeSection.split(/\r?\n/).filter((line) => /^-\s+/.test(line)).map((line) => line.replace(/^-\s+/, '').trim())

  const planId = String(meta.planId ?? '')
  const capabilities: CapabilityDefinition[] = []
  const stages: StageDefinition[] = []
  const weeks: WeekDefinition[] = []
  const tasks: TaskDefinition[] = []
  let current: Record<string, unknown> | undefined
  let currentStageId: string | undefined
  let currentWeekId: string | undefined

  for (const line of body.split(/\r?\n/)) {
    const heading = line.match(/^(##|###|####)\s+(Capability|Stage|Week|Task)\s+\[([^\]]+)\]:\s*(.+)$/)
    if (heading) {
      const [, , type, id, name] = heading
      if (type === 'Capability') {
        const item: CapabilityDefinition = { id, name: name.trim(), purpose: '' }
        capabilities.push(item)
        current = item
      } else if (type === 'Stage') {
        const item: StageDefinition = {
          id, planId, name: name.trim(), purpose: '', startWeek: 0, endWeek: 0,
          outcomes: [], completionCriteria: []
        }
        stages.push(item)
        current = item
        currentStageId = id
        currentWeekId = undefined
      } else if (type === 'Week') {
        const item: WeekDefinition = {
          id, planId, stageId: currentStageId, weekIndex: 0, name: name.trim(), objectives: []
        }
        weeks.push(item)
        current = item
        currentWeekId = id
      } else {
        const item: TaskDefinition = {
          id, planId, stageId: currentStageId, weekId: currentWeekId, name: name.trim(), purpose: '',
          type: '', estimatedMinutes: 0, operationRequirements: [], completionCriteria: [], outcomeRequirements: []
        }
        tasks.push(item)
        current = item
      }
      continue
    }
    const field = line.match(/^\s*-\s+([A-Za-z][A-Za-z0-9]*):\s*(.*)$/)
    if (field && current) assignMarkdownField(current, field[1], field[2])
  }

  const reviewOffsets = Array.isArray(meta.reviewOffsetsDays) ? meta.reviewOffsetsDays.map(Number) : undefined
  return {
    schemaVersion: meta.schemaVersion,
    packageId: meta.packageId,
    generatedAt: meta.generatedAt,
    generator: meta.generator,
    plan: {
      id: meta.planId,
      version: meta.version,
      name: meta.name,
      description,
      purpose: meta.purpose,
      startDate: meta.startDate,
      expectedEndDate: meta.expectedEndDate,
      totalWeeks: meta.totalWeeks,
      weeklyStudyDays: meta.weeklyStudyDays,
      studyWeekdays: meta.studyWeekdays,
      suggestedDailyMinutes: meta.suggestedDailyMinutes,
      priority: meta.priority,
      initialStatus: meta.initialStatus,
      capabilityIds: meta.capabilityIds ?? [],
      finalOutcomes,
      color: meta.color,
      tags: meta.tags ?? [],
      extensions: meta.extensions ?? {}
    },
    capabilities,
    stages,
    weeks,
    tasks,
    reviewRules: reviewOffsets
      ? [{ id: String(meta.reviewRuleId ?? 'review-rule-default'), planId, offsetDays: reviewOffsets, forms: meta.reviewForms ?? ['reading_review', 'recall'] }]
      : [],
    extensions: {}
  }
}

export function validateAndNormalize(input: unknown, database?: LearningDatabase): {
  plan?: LearningPlanPackage
  issues: ImportIssue[]
} {
  const parsed = learningPlanPackageSchema.safeParse(input)
  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map((entry) => issue(
        'error', 'schema_validation', `/${entry.path.join('/')}`, entry.message
      ))
    }
  }
  const issues: ImportIssue[] = []
  const plan = normalizeUnknownFields(parsed.data as LearningPlanPackage, issues)
  const planId = plan.plan.id

  for (const [type, ids] of [
    ['capability', (plan.capabilities ?? []).map((item) => item.id)],
    ['stage', plan.stages.map((item) => item.id)],
    ['week', (plan.weeks ?? []).map((item) => item.id)],
    ['task', plan.tasks.map((item) => item.id)],
    ['reviewRule', (plan.reviewRules ?? []).map((item) => item.id)]
  ] as const) {
    for (const duplicate of collectDuplicates(ids)) {
      issues.push(issue('error', 'duplicate_id', `/${type}`, `存在重复 ID：${duplicate}`))
    }
  }

  if (!isValidDate(plan.plan.startDate)) issues.push(issue('error', 'invalid_date', '/plan/startDate', '开始日期不是有效日期。'))
  if (!isValidDate(plan.plan.expectedEndDate)) issues.push(issue('error', 'invalid_date', '/plan/expectedEndDate', '预计结束日期不是有效日期。'))
  if (isValidDate(plan.plan.startDate) && isValidDate(plan.plan.expectedEndDate) && plan.plan.expectedEndDate < plan.plan.startDate) {
    issues.push(issue('error', 'date_order', '/plan/expectedEndDate', '预计结束日期不能早于开始日期。'))
  }
  if (plan.plan.studyWeekdays && new Set(plan.plan.studyWeekdays).size !== plan.plan.studyWeekdays.length) {
    issues.push(issue('error', 'duplicate_weekday', '/plan/studyWeekdays', '学习日不能重复。'))
  }
  if (plan.plan.studyWeekdays && plan.plan.studyWeekdays.length !== plan.plan.weeklyStudyDays) {
    issues.push(issue('warning', 'study_days_mismatch', '/plan/studyWeekdays', '学习日数量与每周学习天数不一致。'))
  }

  const capabilities = new Set((plan.capabilities ?? []).map((item) => item.id))
  const existingCapabilities = new Set<string>()
  for (const capability of plan.capabilities ?? []) {
    if (capability.parentId && !capabilities.has(capability.parentId) && !database?.getExistingIdentity('capability', capability.parentId)) {
      issues.push(issue('error', 'dangling_reference', `/capabilities/${capability.id}/parentId`, `父能力 ${capability.parentId} 不存在。`))
    }
    const existing = database?.getExistingIdentity('capability', capability.id)
    if (existing) {
      existingCapabilities.add(capability.id)
      if (existing.name !== capability.name) {
        issues.push(issue('error', 'capability_identity_conflict', `/capabilities/${capability.id}`, `能力 ID 已存在，但名称由“${existing.name}”变为“${capability.name}”。`))
      } else {
        issues.push(issue('info', 'capability_reused', `/capabilities/${capability.id}`, '将复用现有同 ID 能力。'))
      }
    }
  }
  for (const capabilityId of findCapabilityCycles(plan.capabilities ?? [])) {
    issues.push(issue('error', 'capability_cycle', `/capabilities/${capabilityId}/parentId`, '能力父级关系形成循环。'))
  }
  const capabilityExists = (capabilityId: string): boolean =>
    capabilities.has(capabilityId) || existingCapabilities.has(capabilityId) || Boolean(database?.getExistingIdentity('capability', capabilityId))
  for (const capabilityId of plan.plan.capabilityIds ?? []) {
    if (!capabilityExists(capabilityId)) issues.push(issue('error', 'dangling_reference', '/plan/capabilityIds', `能力 ${capabilityId} 不存在。`))
  }

  const stageIds = new Set(plan.stages.map((item) => item.id))
  for (const stage of plan.stages) {
    if (stage.planId !== planId) issues.push(issue('error', 'plan_reference_mismatch', `/stages/${stage.id}/planId`, '阶段引用了其他计划。'))
    if (stage.endWeek < stage.startWeek) issues.push(issue('error', 'week_order', `/stages/${stage.id}`, '阶段结束周不能早于开始周。'))
    for (const capabilityId of stage.capabilityIds ?? []) {
      if (!capabilityExists(capabilityId)) issues.push(issue('error', 'dangling_reference', `/stages/${stage.id}/capabilityIds`, `能力 ${capabilityId} 不存在。`))
    }
  }

  const weekIds = new Set((plan.weeks ?? []).map((item) => item.id))
  for (const week of plan.weeks ?? []) {
    if (week.planId !== planId) issues.push(issue('error', 'plan_reference_mismatch', `/weeks/${week.id}/planId`, '周计划引用了其他计划。'))
    if (week.stageId && !stageIds.has(week.stageId)) issues.push(issue('error', 'dangling_reference', `/weeks/${week.id}/stageId`, `阶段 ${week.stageId} 不存在。`))
  }

  const ruleIds = new Set((plan.reviewRules ?? []).map((item) => item.id))
  const taskIds = new Set(plan.tasks.map((item) => item.id))
  let unscheduledTaskCount = 0
  for (const task of plan.tasks) {
    if (task.planId !== planId) issues.push(issue('error', 'plan_reference_mismatch', `/tasks/${task.id}/planId`, '任务引用了其他计划。'))
    if (task.stageId && !stageIds.has(task.stageId)) issues.push(issue('error', 'dangling_reference', `/tasks/${task.id}/stageId`, `阶段 ${task.stageId} 不存在。`))
    if (task.weekId && !weekIds.has(task.weekId)) issues.push(issue('error', 'dangling_reference', `/tasks/${task.id}/weekId`, `周计划 ${task.weekId} 不存在。`))
    if (task.suggestedDate && !isValidDate(task.suggestedDate)) issues.push(issue('error', 'invalid_date', `/tasks/${task.id}/suggestedDate`, '建议日期无效。'))
    if (!task.suggestedDate) unscheduledTaskCount += 1
    if (task.dueDate && !isValidDate(task.dueDate)) issues.push(issue('error', 'invalid_date', `/tasks/${task.id}/dueDate`, '截止日期无效。'))
    if (task.suggestedDate && task.dueDate && task.dueDate < task.suggestedDate) issues.push(issue('warning', 'task_date_order', `/tasks/${task.id}/dueDate`, '截止日期早于建议日期。'))
    if (task.reviewRuleId && !ruleIds.has(task.reviewRuleId)) issues.push(issue('error', 'dangling_reference', `/tasks/${task.id}/reviewRuleId`, `复习规则 ${task.reviewRuleId} 不存在。`))
    for (const capabilityId of task.capabilityIds ?? []) {
      if (!capabilityExists(capabilityId)) issues.push(issue('error', 'dangling_reference', `/tasks/${task.id}/capabilityIds`, `能力 ${capabilityId} 不存在。`))
    }
  }
  if (unscheduledTaskCount > 0) {
    issues.push(issue('warning', 'unscheduled_tasks', '/tasks', `${unscheduledTaskCount} 个任务没有建议日期，导入后将保留为未排期任务。`))
  }
  for (const rule of plan.reviewRules ?? []) {
    if (rule.planId !== planId) issues.push(issue('error', 'plan_reference_mismatch', `/reviewRules/${rule.id}/planId`, '复习规则引用了其他计划。'))
    if (rule.taskId && !taskIds.has(rule.taskId)) issues.push(issue('error', 'dangling_reference', `/reviewRules/${rule.id}/taskId`, `任务 ${rule.taskId} 不存在。`))
    if (new Set(rule.offsetDays).size !== rule.offsetDays.length) issues.push(issue('error', 'duplicate_review_offset', `/reviewRules/${rule.id}/offsetDays`, '复习间隔不能重复。'))
  }

  const maxStageWeek = Math.max(...plan.stages.map((stage) => stage.endWeek))
  if (plan.plan.totalWeeks && maxStageWeek > plan.plan.totalWeeks) {
    issues.push(issue('error', 'stage_outside_plan', '/stages', '阶段周次超过计划总周期。'))
  }
  if ((plan.reviewRules ?? []).length === 0) {
    issues.push(issue('warning', 'default_review_rule', '/reviewRules', '未提供复习规则，将使用透明默认间隔 1/3/7/14/30 天。'))
  }
  if ((plan.weeks ?? []).length === 0) {
    issues.push(issue('warning', 'missing_week_view', '/weeks', '未提供显式周计划；阶段和任务仍可导入。'))
  }
  if (database?.getExistingIdentity('plan', planId)) {
    issues.push(issue('error', 'plan_already_exists', '/plan/id', '相同计划 ID 已存在；阶段五将提供版本更新流程。'))
  }
  return { plan, issues }
}

function findDirectedCycleNodes(edges: Map<string, string[]>): string[] {
  const visiting = new Set<string>()
  const visited = new Set<string>()
  const cycles = new Set<string>()
  const path: string[] = []
  const walk = (id: string) => {
    if (visiting.has(id)) {
      const start = path.lastIndexOf(id)
      for (const member of path.slice(Math.max(0, start))) cycles.add(member)
      return
    }
    if (visited.has(id)) return
    visiting.add(id); path.push(id)
    for (const next of edges.get(id) ?? []) if (edges.has(next)) walk(next)
    path.pop(); visiting.delete(id); visited.add(id)
  }
  for (const id of edges.keys()) walk(id)
  return [...cycles]
}

export function validateGuidedCourse(input: unknown, database?: LearningDatabase): {
  content?: CapabilityGuidedCoursePackage
  issues: ImportIssue[]
} {
  const raw = asRecord(input)
  const normalizedInput = normalizeV2Input(raw)
  const parsed = capabilityGuidedCoursePackageSchema.safeParse(normalizedInput)
  if (!parsed.success) {
    return { issues: parsed.error.issues.map((entry) => issue('error', 'schema_validation', `/${entry.path.join('/')}`, entry.message)) }
  }
  const content = parsed.data as CapabilityGuidedCoursePackage
  const issues: ImportIssue[] = []
  const course = content.course
  if (!isValidDate(course.startDate) || !isValidDate(course.expectedEndDate)) {
    issues.push(issue('error', 'invalid_date', '/course', '课程开始或结束日期无效。'))
  } else if (course.expectedEndDate < course.startDate) {
    issues.push(issue('error', 'date_order', '/course/expectedEndDate', '预计结束日期不能早于开始日期。'))
  }
  if (course.minimumCyclesPerWeek > course.weeklyCycles) {
    issues.push(issue('error', 'quota_order', '/course/minimumCyclesPerWeek', '每周最低周期不能高于每周目标周期。'))
  }
  if (course.weeklyCycles > course.maximumCyclesPerWeek) {
    issues.push(issue('error', 'quota_order', '/course/maximumCyclesPerWeek', '每周最高周期不能低于每周目标周期。'))
  }
  if (new Set(course.preferredDays).size !== course.preferredDays.length) {
    issues.push(issue('error', 'duplicate_weekday', '/course/preferredDays', '优选学习日不能重复。'))
  }
  const allIds = [
    ...content.capabilityGroups.map((item) => item.id),
    ...content.atomicCapabilities.map((item) => item.id),
    ...content.learningUnits.map((item) => item.id),
    ...content.learningSessions.map((item) => item.id),
    ...content.feedbackDefinitions.map((item) => item.id)
  ]
  for (const duplicate of collectDuplicates(allIds)) issues.push(issue('error', 'duplicate_id', '/', `存在重复 ID：${duplicate}`))
  const groupIds = new Set(content.capabilityGroups.map((item) => item.id))
  const capabilityIds = new Set(content.atomicCapabilities.map((item) => item.id))
  const unitIds = new Set(content.learningUnits.map((item) => item.id))
  const sessionIds = new Set(content.learningSessions.map((item) => item.id))
  const feedbackSessionIds = new Set(content.feedbackDefinitions.map((item) => item.sessionId))
  for (const group of content.capabilityGroups) {
    if (!content.atomicCapabilities.some((item) => item.groupId === group.id)) {
      issues.push(issue('error', 'empty_capability_group', `/capabilityGroups/${group.id}`, '能力组至少需要一个原子能力。'))
    }
  }
  for (const capability of content.atomicCapabilities) {
    if (!groupIds.has(capability.groupId)) issues.push(issue('error', 'dangling_reference', `/atomicCapabilities/${capability.id}/groupId`, `能力组 ${capability.groupId} 不存在。`))
    if (!content.learningUnits.some((item) => item.capabilityId === capability.id)) issues.push(issue('error', 'missing_learning_unit', `/atomicCapabilities/${capability.id}`, '原子能力至少需要一个课程单元。'))
    for (const prerequisite of capability.prerequisiteIds) {
      if (!capabilityIds.has(prerequisite)) issues.push(issue('error', 'dangling_reference', `/atomicCapabilities/${capability.id}/prerequisiteIds`, `先修能力 ${prerequisite} 不存在。`))
      if (prerequisite === capability.id) issues.push(issue('error', 'self_reference', `/atomicCapabilities/${capability.id}/prerequisiteIds`, '原子能力不能把自己设为先修。'))
    }
  }
  for (const id of findDirectedCycleNodes(new Map(content.atomicCapabilities.map((item) => [item.id, item.prerequisiteIds])))) {
    issues.push(issue('error', 'prerequisite_cycle', `/atomicCapabilities/${id}/prerequisiteIds`, '原子能力先修关系形成循环。'))
  }
  for (const unit of content.learningUnits) {
    if (!capabilityIds.has(unit.capabilityId)) issues.push(issue('error', 'dangling_reference', `/learningUnits/${unit.id}/capabilityId`, `原子能力 ${unit.capabilityId} 不存在。`))
    if (unit.nextUnitId && !unitIds.has(unit.nextUnitId)) issues.push(issue('error', 'dangling_reference', `/learningUnits/${unit.id}/nextUnitId`, `下一单元 ${unit.nextUnitId} 不存在。`))
    if (unit.remediationUnitId && !unitIds.has(unit.remediationUnitId)) issues.push(issue('error', 'dangling_reference', `/learningUnits/${unit.id}/remediationUnitId`, `补充单元 ${unit.remediationUnitId} 不存在。`))
    const unitSessions = content.learningSessions.filter((item) => item.unitId === unit.id)
    if (unitSessions.length === 0) issues.push(issue('error', 'empty_learning_unit', `/learningUnits/${unit.id}`, '课程单元至少需要一个学习周期。'))
    if (!unitSessions.some((item) => feedbackSessionIds.has(item.id))) issues.push(issue('error', 'missing_feedback', `/learningUnits/${unit.id}`, '每个课程单元至少需要一份反馈定义。'))
  }
  const unitEdges = new Map(content.learningUnits.map((item) => [item.id, [item.nextUnitId, item.remediationUnitId].filter(Boolean) as string[]]))
  for (const id of findDirectedCycleNodes(unitEdges)) issues.push(issue('error', 'unit_cycle', `/learningUnits/${id}`, '课程单元下一/补充路径形成循环。'))
  for (const session of content.learningSessions) {
    if (!unitIds.has(session.unitId)) issues.push(issue('error', 'dangling_reference', `/learningSessions/${session.id}/unitId`, `课程单元 ${session.unitId} 不存在。`))
    if (session.nextSessionId && !sessionIds.has(session.nextSessionId)) issues.push(issue('error', 'dangling_reference', `/learningSessions/${session.id}/nextSessionId`, `下一周期 ${session.nextSessionId} 不存在。`))
  }
  for (const id of findDirectedCycleNodes(new Map(content.learningSessions.map((item) => [item.id, item.nextSessionId ? [item.nextSessionId] : []])))) {
    issues.push(issue('error', 'session_cycle', `/learningSessions/${id}/nextSessionId`, '学习周期下一路径形成循环。'))
  }
  for (const definition of content.feedbackDefinitions) {
    if (!sessionIds.has(definition.sessionId)) issues.push(issue('error', 'dangling_reference', `/feedbackDefinitions/${definition.id}/sessionId`, `学习周期 ${definition.sessionId} 不存在。`))
  }
  if (database?.getExistingIdentity('plan', course.id)) issues.push(issue('error', 'plan_already_exists', '/course/id', '相同课程 ID 已存在；不能作为新课程重复导入。'))
  const totalWeeks = isValidDate(course.startDate) && isValidDate(course.expectedEndDate)
    ? Math.max(1, Math.ceil((daysBetween(course.startDate, course.expectedEndDate) + 1) / 7)) : 0
  const requiredSessions = content.learningSessions.filter((item) => item.required !== false && item.extension !== true).length
  if (totalWeeks > 0 && requiredSessions > totalWeeks * course.maximumCyclesPerWeek) {
    issues.push(issue('warning', 'quota_capacity', '/course/maximumCyclesPerWeek', `必修周期 ${requiredSessions} 个，按当前日期和周上限最多可安排 ${totalWeeks * course.maximumCyclesPerWeek} 个。`))
  }
  if (!content.learningSessions.some((item) => item.validation)) issues.push(issue('warning', 'missing_validation_session', '/learningSessions', '课程没有显式能力验证周期，能力只能由课程反馈规则推进。'))
  return { content, issues }
}

export function validateCapabilitySystem(input: unknown, database?: LearningDatabase): {
  content?: CapabilitySystemPackage
  issues: ImportIssue[]
} {
  const parsed = capabilitySystemPackageSchema.safeParse(input)
  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map((entry) => issue('error', 'schema_validation', `/${entry.path.join('/')}`, entry.message))
    }
  }
  const issues: ImportIssue[] = []
  const content = normalizeCapabilityUnknownFields(parsed.data as CapabilitySystemPackage, issues)
  if (database?.getExistingIdentity('capability_system', content.capabilitySystem.id)) {
    issues.push(issue('error', 'capability_system_already_exists', '/capabilitySystem/id', '相同能力系统 ID 已存在；阶段五将提供版本更新流程。'))
  }
  for (const duplicate of collectDuplicates(content.capabilities.map((item) => item.id))) {
    issues.push(issue('error', 'duplicate_id', '/capabilities', `存在重复 ID：${duplicate}`))
  }
  const packageIds = new Set(content.capabilities.map((item) => item.id))
  for (const capability of content.capabilities) {
    if (capability.parentId && !packageIds.has(capability.parentId) && !database?.getExistingIdentity('capability', capability.parentId)) {
      issues.push(issue('error', 'dangling_reference', `/capabilities/${capability.id}/parentId`, `父能力 ${capability.parentId} 不存在。`))
    }
    const existing = database?.getExistingIdentity('capability', capability.id)
    if (existing && existing.name !== capability.name) {
      issues.push(issue('error', 'capability_identity_conflict', `/capabilities/${capability.id}`, `能力 ID 已存在，但名称由“${existing.name}”变为“${capability.name}”。`))
    } else if (existing) {
      issues.push(issue('info', 'capability_reused', `/capabilities/${capability.id}`, '将复用现有同 ID 能力。'))
    }
  }
  for (const capabilityId of findCapabilityCycles(content.capabilities)) {
    issues.push(issue('error', 'capability_cycle', `/capabilities/${capabilityId}/parentId`, '能力父级关系形成循环。'))
  }
  return { content, issues }
}

function validateImportable(input: unknown, database: LearningDatabase): {
  content?: ImportablePackage
  issues: ImportIssue[]
  contentKind: ImportPreview['contentKind']
} {
  const raw = asRecord(input)
  const schemaVersion = String(raw.schemaVersion ?? raw.schema_version ?? '')
  if (schemaVersion.startsWith('2.') || raw.executionMode === 'capability_guided' || raw.execution_mode === 'capability_guided' || 'course' in raw) {
    const result = validateGuidedCourse(raw, database)
    return { ...result, contentKind: 'capability_guided_course' }
  }
  if (input && typeof input === 'object' && 'capabilitySystem' in input) {
    const result = validateCapabilitySystem(input, database)
    return { ...result, contentKind: 'capability_system' }
  }
  if (raw.schema_version && !raw.schemaVersion) raw.schemaVersion = semver3(raw.schema_version)
  const result = validateAndNormalize(raw, database)
  return { content: result.plan, issues: result.issues, contentKind: 'learning_plan' }
}

export class ImportService {
  constructor(
    private readonly database: LearningDatabase,
    private readonly dataDirectory: string
  ) {}

  previewText(text: string, displayName = '粘贴的学习计划'): ImportPreview {
    return this.previewContent(text, displayName, undefined)
  }

  previewFile(filePath: string): ImportPreview {
    const stats = statSync(filePath)
    if (!stats.isFile()) throw new Error('选择的路径不是文件。')
    if (stats.size > MAX_IMPORT_BYTES) throw new Error('单个导入文件不能超过 5 MB。')
    const extension = extname(filePath).toLowerCase()
    if (!['.json', '.md', '.markdown'].includes(extension)) throw new Error('只支持 JSON 和 Markdown 文件。')
    const content = readFileSync(filePath, 'utf8')
    return this.previewContent(content, basename(filePath), {
      path: filePath,
      authorizedRoot: dirname(filePath),
      modifiedAt: stats.mtime.toISOString()
    })
  }

  private previewContent(
    content: string,
    sourceName: string,
    file?: { path: string; authorizedRoot: string; modifiedAt: string }
  ): ImportPreview {
    if (Buffer.byteLength(content, 'utf8') > MAX_IMPORT_BYTES) throw new Error('导入内容不能超过 5 MB。')
    const trimmed = content.trimStart()
    const isJson = trimmed.startsWith('{')
    const sourceKind: ImportPreview['sourceKind'] = file
      ? (isJson ? 'json' : 'markdown')
      : (isJson ? 'pasted_json' : 'pasted_markdown')
    const importRunId = randomUUID()
    const hash = sha256(content)
    const issues: ImportIssue[] = []
    let raw: unknown
    try {
      raw = isJson ? JSON.parse(content) : parseMarkdownPlan(content)
    } catch (error) {
      issues.push(issue('error', 'parse_error', '/', error instanceof Error ? error.message : '无法解析导入内容。'))
    }
    const checked = raw === undefined
      ? { issues: [] as ImportIssue[], contentKind: 'unknown' as const, content: undefined }
      : validateImportable(raw, this.database)
    issues.push(...checked.issues)
    const normalizedContent = checked.content
    const capabilitySystem = normalizedContent && isCapabilitySystemPackage(normalizedContent) ? normalizedContent : undefined
    const guidedCourse = normalizedContent && isCapabilityGuidedCoursePackage(normalizedContent) ? normalizedContent : undefined
    const plan = normalizedContent && !isCapabilitySystemPackage(normalizedContent) && !isCapabilityGuidedCoursePackage(normalizedContent)
      ? normalizedContent as LearningPlanPackage
      : undefined
    const existingMinutes = this.database.getScheduledMinutesByDate()
    const importedByDate = new Map<string, number>()
    for (const task of plan?.tasks ?? []) {
      if (task.suggestedDate) importedByDate.set(task.suggestedDate, (importedByDate.get(task.suggestedDate) ?? 0) + task.estimatedMinutes)
    }
    const budget = this.database.getDailyBudgetMinutes()
    const dailyLoad = [...importedByDate.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, importedMinutes]) => {
      const current = existingMinutes.get(date) ?? 0
      const total = current + importedMinutes
      if (total > budget) issues.push(issue('warning', 'daily_budget_exceeded', `/tasks?date=${date}`, `${date} 的建议学习负担为 ${total} 分钟，超过当前预算 ${budget} 分钟。`))
      return { date, importedMinutes, existingMinutes: current, totalMinutes: total, exceedsBudget: total > budget }
    })
    const scheduledDays = Math.max(importedByDate.size, 1)
    const valid = Boolean(normalizedContent) && !issues.some((entry) => entry.severity === 'error')
    const totalWeeks = plan
      ? (plan.plan.totalWeeks ?? (
          isValidDate(plan.plan.startDate) && isValidDate(plan.plan.expectedEndDate)
            ? Math.max(1, Math.ceil((daysBetween(plan.plan.startDate, plan.plan.expectedEndDate) + 1) / 7))
            : 0
        ))
      : 0
    const preview: ImportPreview = {
      importRunId,
      sourceName,
      sourceKind,
      sourceHash: hash,
      contentKind: checked.contentKind,
      valid,
      content: normalizedContent,
      summary: plan ? {
        name: plan.plan.name,
        version: plan.plan.version,
        startDate: plan.plan.startDate,
        expectedEndDate: plan.plan.expectedEndDate,
        totalWeeks,
        stageCount: plan.stages.length,
        weekCount: plan.weeks?.length ?? 0,
        taskCount: plan.tasks.length,
        reviewRuleCount: plan.reviewRules?.length ?? 0,
        capabilityCount: plan.capabilities?.length ?? 0,
        weeklyStudyDays: plan.plan.weeklyStudyDays,
        suggestedDailyMinutes: plan.plan.suggestedDailyMinutes,
        averageScheduledDailyMinutes: Math.round(
          plan.tasks.filter((task) => task.suggestedDate).reduce((sum, task) => sum + task.estimatedMinutes, 0) / scheduledDays
        ),
        finalOutcomes: plan.plan.finalOutcomes
      } : undefined,
      capabilitySummary: capabilitySystem ? {
        name: capabilitySystem.capabilitySystem.name,
        version: capabilitySystem.capabilitySystem.version,
        capabilityCount: capabilitySystem.capabilities.length,
        rootCapabilityCount: capabilitySystem.capabilities.filter((item) => !item.parentId).length
      } : undefined,
      guidedCourseSummary: guidedCourse ? {
        name: guidedCourse.course.name,
        version: guidedCourse.course.version,
        startDate: guidedCourse.course.startDate,
        expectedEndDate: guidedCourse.course.expectedEndDate,
        capabilityGroupCount: guidedCourse.capabilityGroups.length,
        atomicCapabilityCount: guidedCourse.atomicCapabilities.length,
        learningUnitCount: guidedCourse.learningUnits.length,
        learningSessionCount: guidedCourse.learningSessions.length,
        feedbackDefinitionCount: guidedCourse.feedbackDefinitions.length,
        weeklyCycles: guidedCourse.course.weeklyCycles,
        estimatedWeeklyMinutes: Math.round(guidedCourse.learningSessions.reduce((sum, item) => sum + item.durationMinutes, 0) /
          Math.max(1, Math.ceil((daysBetween(guidedCourse.course.startDate, guidedCourse.course.expectedEndDate) + 1) / 7)))
      } : undefined,
      dailyLoad,
      issues
    }
    const snapshotRelativePath = join('snapshots', importRunId, isJson ? 'source.json' : 'source.md')
    const snapshotPath = join(this.dataDirectory, snapshotRelativePath)
    mkdirSync(dirname(snapshotPath), { recursive: true })
    writeFileSync(snapshotPath, content, 'utf8')
    this.database.createImportRun({
      sourceKind,
      sourceName,
      locator: file ? { path: file.path } : { kind: 'paste' },
      authorizedRoot: file?.authorizedRoot,
      hash,
      sizeBytes: Buffer.byteLength(content, 'utf8'),
      modifiedAt: file?.modifiedAt,
      snapshotRelativePath,
      mode: isJson ? 'json' : 'markdown',
      normalizedContent: valid ? normalizedContent : undefined,
      preview
    })
    return preview
  }
}
