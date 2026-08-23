import { z } from 'zod'

const stableId = z.string().min(3).max(128).regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/)
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const semver = z.string().regex(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/)
const text = z.string().min(1)
const extensions = z.record(z.string(), z.unknown()).optional()
const positiveWeight = z.number().positive().max(1000)

export const levelDefinitionSchema = z.object({
  key: stableId,
  label: text,
  description: z.string().optional(),
  order: z.number().int().nonnegative().optional()
}).loose()

export const capabilitySchema = z.object({
  id: stableId,
  name: text,
  description: z.string().optional(),
  category: z.string().optional(),
  parentId: stableId.optional(),
  purpose: text,
  currentStatus: z.string().optional(),
  currentLevel: z.string().optional(),
  levelDefinitions: z.array(levelDefinitionSchema).optional(),
  tags: z.array(text).optional(),
  extensions
}).loose()

export const stageSchema = z.object({
  id: stableId,
  planId: stableId,
  name: text,
  description: z.string().optional(),
  purpose: text,
  startWeek: z.number().int().positive(),
  endWeek: z.number().int().positive(),
  estimatedMinutes: z.number().int().positive().optional(),
  outcomes: z.array(text).min(1),
  completionCriteria: z.array(text).min(1),
  capabilityIds: z.array(stableId).optional(),
  extensions
}).loose()

export const weekSchema = z.object({
  id: stableId,
  planId: stableId,
  stageId: stableId.optional(),
  weekIndex: z.number().int().positive(),
  name: text,
  objectives: z.array(text).min(1),
  extensions
}).loose()

export const materialSchema = z.object({
  kind: text,
  title: text,
  uri: z.string().optional(),
  description: z.string().optional(),
  extensions
}).loose()

export const taskSchema = z.object({
  id: stableId,
  planId: stableId,
  stageId: stableId.optional(),
  weekId: stableId.optional(),
  capabilityIds: z.array(stableId).optional(),
  name: text,
  description: z.string().optional(),
  purpose: text,
  type: text,
  estimatedMinutes: z.number().int().positive().max(10080),
  suggestedDate: date.optional(),
  dueDate: date.optional(),
  priority: z.string().optional(),
  materials: z.array(materialSchema).optional(),
  operationRequirements: z.array(text),
  completionCriteria: z.array(text).min(1),
  outcomeRequirements: z.array(text),
  reviewRuleId: stableId.optional(),
  extensions
}).loose()

export const reviewRuleSchema = z.object({
  id: stableId,
  planId: stableId,
  taskId: stableId.optional(),
  offsetDays: z.array(z.number().int().positive().max(3650)).min(1),
  forms: z.array(text).min(1),
  extensions
}).loose()

export const learningPlanPackageSchema = z.object({
  $schema: z.string().optional(),
  schemaVersion: semver,
  packageId: stableId,
  generatedAt: z.iso.datetime().optional(),
  generator: z.string().optional(),
  plan: z.object({
    id: stableId,
    version: semver,
    name: text,
    description: text,
    purpose: text,
    startDate: date,
    expectedEndDate: date,
    totalWeeks: z.number().int().positive().max(520).optional(),
    weeklyStudyDays: z.number().int().min(1).max(7),
    studyWeekdays: z.array(z.number().int().min(1).max(7)).optional(),
    suggestedDailyMinutes: z.number().int().min(1).max(1440),
    priority: text,
    initialStatus: z.enum(['waiting', 'active', 'paused', 'completed', 'archived']).optional(),
    capabilityIds: z.array(stableId).optional(),
    finalOutcomes: z.array(text).min(1),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    tags: z.array(text).optional(),
    extensions
  }).loose(),
  capabilities: z.array(capabilitySchema).optional(),
  stages: z.array(stageSchema).min(1),
  weeks: z.array(weekSchema).optional(),
  tasks: z.array(taskSchema).min(1),
  reviewRules: z.array(reviewRuleSchema).optional(),
  extensions
}).loose()

const outputRequirementSchema = z.object({
  type: z.enum(['none', 'short_response', 'long_response', 'audio', 'image', 'file', 'checklist', 'quiz', 'project_evidence', 'external_link']),
  required: z.boolean(),
  prompt: z.string().optional(),
  extensions
}).loose()

export const capabilityGuidedCoursePackageSchema = z.object({
  $schema: z.string().optional(),
  schemaVersion: semver,
  executionMode: z.literal('capability_guided'),
  packageId: stableId,
  generatedAt: z.iso.datetime().optional(),
  generator: z.string().optional(),
  course: z.object({
    id: stableId,
    version: semver,
    name: text,
    description: text,
    purpose: text,
    startDate: date,
    expectedEndDate: date,
    priority: text,
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    domain: z.object({
      id: stableId,
      name: text,
      description: z.string().optional(),
      extensions
    }).loose(),
    weeklyCycles: z.number().int().min(1).max(100),
    rotationWeight: positiveWeight,
    preferredDays: z.array(z.number().int().min(1).max(7)).min(1),
    dailyCycleLimit: z.number().int().min(1).max(24),
    minimumCyclesPerWeek: z.number().int().min(0).max(100),
    maximumCyclesPerWeek: z.number().int().min(1).max(100),
    reviewIntervals: z.array(z.number().int().positive().max(3650)).min(1),
    tags: z.array(text).optional(),
    extensions
  }).loose(),
  capabilityGroups: z.array(z.object({
    id: stableId,
    name: text,
    description: z.string().optional(),
    sequence: z.number().int().positive(),
    extensions
  }).loose()).min(1),
  atomicCapabilities: z.array(z.object({
    id: stableId,
    groupId: stableId,
    name: text,
    description: text,
    useContext: text,
    passCriteria: z.array(text).min(1),
    weight: positiveWeight,
    prerequisiteIds: z.array(stableId),
    initialStatus: z.enum(['not_started', 'learning', 'practicing', 'validation_pending', 'mastered', 'review_due', 'reinforcement_needed', 'paused']).optional(),
    extensions
  }).loose()).min(1),
  learningUnits: z.array(z.object({
    id: stableId,
    capabilityId: stableId,
    title: text,
    objective: text,
    context: text,
    requiredKnowledge: z.array(text),
    sequence: z.number().int().positive(),
    passCriteria: z.array(text).min(1),
    remediationUnitId: stableId.optional(),
    nextUnitId: stableId.optional(),
    reviewIntervals: z.array(z.number().int().positive().max(3650)).optional(),
    extensions
  }).loose()).min(1),
  learningSessions: z.array(z.object({
    id: stableId,
    unitId: stableId,
    title: text,
    objective: text,
    sessionType: text,
    durationMinutes: z.number().int().min(1).max(480),
    material: z.record(z.string(), z.unknown()),
    instructions: z.array(text).min(1),
    outputRequirement: outputRequirementSchema,
    sequence: z.number().int().positive(),
    nextSessionId: stableId.optional(),
    required: z.boolean().optional(),
    validation: z.boolean().optional(),
    extension: z.boolean().optional(),
    extensions
  }).loose()).min(1),
  feedbackDefinitions: z.array(z.object({
    id: stableId,
    sessionId: stableId,
    mode: z.enum(['objective', 'checklist', 'model_answer', 'self_assessment', 'external_ai']),
    criteria: z.array(text).min(1),
    correctAnswer: z.unknown().optional(),
    referenceAnswer: z.string().optional(),
    rubric: z.record(z.string(), z.unknown()).optional(),
    resultMapping: z.record(z.string(), z.enum(['mastered', 'passed_with_hint', 'needs_reinforcement', 'failed', 'skipped'])).optional(),
    extensions
  }).loose()).min(1),
  extensions
}).loose()

export const capabilitySystemPackageSchema = z.object({
  $schema: z.string().optional(),
  schemaVersion: semver,
  packageId: stableId,
  generatedAt: z.iso.datetime().optional(),
  generator: z.string().optional(),
  capabilitySystem: z.object({
    id: stableId,
    version: semver,
    name: text,
    description: z.string().optional(),
    extensions
  }).loose(),
  capabilities: z.array(capabilitySchema).min(1),
  extensions
}).loose()

export const pastedImportRequestSchema = z.object({
  text: z.string().min(1).max(5_000_000),
  displayName: z.string().max(200).optional()
})
