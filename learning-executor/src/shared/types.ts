export type ImportSeverity = 'error' | 'warning' | 'info'

export interface ImportIssue {
  severity: ImportSeverity
  code: string
  path: string
  message: string
}

export interface PlanDefinition {
  id: string
  version: string
  name: string
  description: string
  purpose: string
  startDate: string
  expectedEndDate: string
  totalWeeks?: number
  weeklyStudyDays: number
  studyWeekdays?: number[]
  suggestedDailyMinutes: number
  priority: string
  initialStatus?: 'waiting' | 'active' | 'paused' | 'completed' | 'archived'
  capabilityIds?: string[]
  finalOutcomes: string[]
  color?: string
  tags?: string[]
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface CapabilityDefinition {
  id: string
  name: string
  description?: string
  category?: string
  parentId?: string
  purpose: string
  currentStatus?: string
  currentLevel?: string
  levelDefinitions?: Array<{ key: string; label: string; description?: string; order?: number }>
  tags?: string[]
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface StageDefinition {
  id: string
  planId: string
  name: string
  description?: string
  purpose: string
  startWeek: number
  endWeek: number
  estimatedMinutes?: number
  outcomes: string[]
  completionCriteria: string[]
  capabilityIds?: string[]
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface WeekDefinition {
  id: string
  planId: string
  stageId?: string
  weekIndex: number
  name: string
  objectives: string[]
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface MaterialDefinition {
  kind: string
  title: string
  uri?: string
  description?: string
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface TaskDefinition {
  id: string
  planId: string
  stageId?: string
  weekId?: string
  capabilityIds?: string[]
  name: string
  description?: string
  purpose: string
  type: string
  estimatedMinutes: number
  suggestedDate?: string
  dueDate?: string
  priority?: string
  materials?: MaterialDefinition[]
  operationRequirements: string[]
  completionCriteria: string[]
  outcomeRequirements: string[]
  reviewRuleId?: string
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface ReviewRuleDefinition {
  id: string
  planId: string
  taskId?: string
  offsetDays: number[]
  forms: string[]
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface LearningPlanPackage {
  $schema?: string
  schemaVersion: string
  packageId: string
  generatedAt?: string
  generator?: string
  plan: PlanDefinition
  capabilities?: CapabilityDefinition[]
  stages: StageDefinition[]
  weeks?: WeekDefinition[]
  tasks: TaskDefinition[]
  reviewRules?: ReviewRuleDefinition[]
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export type ExecutionMode = 'legacy_task' | 'capability_guided'
export type FeedbackMode = 'objective' | 'checklist' | 'model_answer' | 'self_assessment' | 'external_ai'
export type CapabilityAssessmentResult = 'mastered' | 'passed_with_hint' | 'needs_reinforcement' | 'failed' | 'skipped'
export type AtomicCapabilityStatus = 'not_started' | 'learning' | 'practicing' | 'validation_pending' | 'mastered' | 'review_due' | 'reinforcement_needed' | 'paused'
export type LearningQueueStatus = 'queued' | 'claimed' | 'in_progress' | 'awaiting_feedback' | 'completed' | 'deferred' | 'skipped' | 'cancelled'
export type QueueSourceReason = 'mandatory_review' | 'required_validation' | 'unit_continuation' | 'weekly_quota_deficit' | 'normal_sequence' | 'deferred_session' | 'extension'

export interface DomainDefinition {
  id: string
  name: string
  description?: string
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface CapabilityGroupDefinition {
  id: string
  name: string
  description?: string
  sequence: number
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface AtomicCapabilityDefinition {
  id: string
  groupId: string
  name: string
  description: string
  useContext: string
  passCriteria: string[]
  weight: number
  prerequisiteIds: string[]
  initialStatus?: AtomicCapabilityStatus
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface LearningUnitDefinition {
  id: string
  capabilityId: string
  title: string
  objective: string
  context: string
  requiredKnowledge: string[]
  sequence: number
  passCriteria: string[]
  remediationUnitId?: string
  nextUnitId?: string
  reviewIntervals?: number[]
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface OutputRequirementDefinition {
  type: 'none' | 'short_response' | 'long_response' | 'audio' | 'image' | 'file' | 'checklist' | 'quiz' | 'project_evidence' | 'external_link'
  required: boolean
  prompt?: string
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface LearningSessionDefinition {
  id: string
  unitId: string
  title: string
  objective: string
  sessionType: string
  durationMinutes: number
  material: Record<string, unknown>
  instructions: string[]
  outputRequirement: OutputRequirementDefinition
  sequence: number
  nextSessionId?: string
  required?: boolean
  validation?: boolean
  extension?: boolean
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface FeedbackDefinition {
  id: string
  sessionId: string
  mode: FeedbackMode
  criteria: string[]
  correctAnswer?: unknown
  referenceAnswer?: string
  rubric?: Record<string, unknown>
  resultMapping?: Record<string, CapabilityAssessmentResult>
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface CapabilityGuidedCoursePackage {
  $schema?: string
  schemaVersion: string
  executionMode: 'capability_guided'
  packageId: string
  generatedAt?: string
  generator?: string
  course: {
    id: string
    version: string
    name: string
    description: string
    purpose: string
    startDate: string
    expectedEndDate: string
    priority: string
    color?: string
    domain: DomainDefinition
    weeklyCycles: number
    rotationWeight: number
    preferredDays: number[]
    dailyCycleLimit: number
    minimumCyclesPerWeek: number
    maximumCyclesPerWeek: number
    reviewIntervals: number[]
    tags?: string[]
    extensions?: Record<string, unknown>
    [key: string]: unknown
  }
  capabilityGroups: CapabilityGroupDefinition[]
  atomicCapabilities: AtomicCapabilityDefinition[]
  learningUnits: LearningUnitDefinition[]
  learningSessions: LearningSessionDefinition[]
  feedbackDefinitions: FeedbackDefinition[]
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface CapabilitySystemPackage {
  $schema?: string
  schemaVersion: string
  packageId: string
  generatedAt?: string
  generator?: string
  capabilitySystem: {
    id: string
    version: string
    name: string
    description?: string
    extensions?: Record<string, unknown>
    [key: string]: unknown
  }
  capabilities: CapabilityDefinition[]
  extensions?: Record<string, unknown>
  [key: string]: unknown
}

export type ImportablePackage = LearningPlanPackage | CapabilitySystemPackage | CapabilityGuidedCoursePackage

export interface DailyLoad {
  date: string
  importedMinutes: number
  existingMinutes: number
  totalMinutes: number
  exceedsBudget: boolean
}

export interface ImportPreview {
  importRunId: string
  sourceName: string
  sourceKind: 'json' | 'markdown' | 'pasted_json' | 'pasted_markdown'
  sourceHash: string
  contentKind: 'learning_plan' | 'capability_system' | 'capability_guided_course' | 'unknown'
  valid: boolean
  content?: ImportablePackage
  summary?: {
    name: string
    version: string
    startDate: string
    expectedEndDate: string
    totalWeeks: number
    stageCount: number
    weekCount: number
    taskCount: number
    reviewRuleCount: number
    capabilityCount: number
    weeklyStudyDays: number
    suggestedDailyMinutes: number
    averageScheduledDailyMinutes: number
    finalOutcomes: string[]
  }
  capabilitySummary?: {
    name: string
    version: string
    capabilityCount: number
    rootCapabilityCount: number
  }
  guidedCourseSummary?: {
    name: string
    version: string
    startDate: string
    expectedEndDate: string
    capabilityGroupCount: number
    atomicCapabilityCount: number
    learningUnitCount: number
    learningSessionCount: number
    feedbackDefinitionCount: number
    weeklyCycles: number
    estimatedWeeklyMinutes: number
  }
  dailyLoad: DailyLoad[]
  issues: ImportIssue[]
}

export interface PlanListItem {
  id: string
  name: string
  version: string
  status: string
  startDate: string
  expectedEndDate: string
  stageCount: number
  taskCount: number
  capabilityCount: number
  importedAt: string
  executionMode?: ExecutionMode
}

export interface AppOverview {
  planCount: number
  taskCount: number
  capabilityCount: number
  capabilitySystemCount: number
  plans: PlanListItem[]
}

export type TaskStatus = 'not_started' | 'in_progress' | 'completed' | 'deferred' | 'skipped'
export type FocusMode = 'standard' | 'deep' | 'continuous' | 'custom'
export type FocusState = 'running' | 'paused' | 'finished'
export type ReviewFeedback = 'mastered' | 'basic' | 'vague' | 'forgot' | 'relearn'
export type ReviewStatus = 'pending' | 'completed' | 'deferred' | 'cancelled'

export interface TaskExecutionItem {
  id: string
  planId: string
  planName: string
  planColor?: string
  stageId?: string
  stageName?: string
  weekId?: string
  weekName?: string
  name: string
  description?: string
  purpose: string
  type: string
  estimatedMinutes: number
  actualFocusSeconds: number
  remainingEstimatedMinutes: number
  suggestedDate?: string
  currentDate?: string
  dueDate?: string
  priority?: string
  status: TaskStatus
  operationRequirements: string[]
  completionCriteria: string[]
  outcomeRequirements: string[]
  materials: MaterialDefinition[]
  capabilities: Array<{ id: string; name: string }>
  completedAt?: string
}

export interface FocusSessionSnapshot {
  id: string
  taskId?: string
  reviewItemId?: string
  learningSessionId?: string
  queueItemId?: string
  taskName: string
  planName: string
  mode: FocusMode
  state: FocusState
  plannedSeconds: number
  elapsedSeconds: number
  remainingSeconds: number
  startedAt: string
  endedAt?: string
  pausedAt?: string
  pausedTotalSeconds: number
  pauseCount: number
  actualSeconds?: number
  normalEnd?: boolean
  endReason?: string
}

export interface GuidedSessionItem {
  queueItemId: string
  reviewItemId?: string
  courseId: string
  courseName: string
  courseColor?: string
  capabilityGroupName: string
  capabilityId: string
  capabilityName: string
  capabilityStatus: AtomicCapabilityStatus
  unitId: string
  unitTitle: string
  sessionId: string
  sessionTitle: string
  sessionType: string
  objective: string
  durationMinutes: number
  material: Record<string, unknown>
  instructions: string[]
  outputRequirement: OutputRequirementDefinition
  feedback?: FeedbackDefinition
  sourceReason: QueueSourceReason
  sourceReasonLabel: string
  queueOrder: number
  status: LearningQueueStatus
  sessionPosition: number
  sessionTotal: number
}

export interface GuidedCourseProgress {
  courseId: string
  courseName: string
  courseColor?: string
  currentGroup: string
  executionCompleted: number
  executionTotal: number
  capabilityMastered: number
  capabilityTotal: number
  capabilityProgressPercent: number
  currentGroupMastered: number
  currentGroupTotal: number
  currentGroupProgressPercent: number
  weeklyCompleted: number
  weeklyTarget: number
  focusedSeconds: number
  todayRemaining: number
}

export interface LearningCockpit {
  localDate: string
  today: {
    plannedCycles: number
    completedCycles: number
    focusedSeconds: number
    reviewCount: number
    streakDays: number
    deferredCycles: number
  }
  courses: GuidedCourseProgress[]
  nextSession?: GuidedSessionItem
  route: GuidedSessionItem[]
  activeFocus?: FocusSessionSnapshot
}

export interface GuidedCompletionResult {
  queueItemId: string
  status: LearningQueueStatus
  requiresFeedback: boolean
  progressBefore: number
  progressAfter: number
  nextSession?: GuidedSessionItem
}

export interface GuidedFeedbackInput {
  queueItemId: string
  result: CapabilityAssessmentResult
  evidenceText?: string
  feedback?: string
  score?: number
}

export interface GuidedFeedbackResult extends GuidedCompletionResult {
  capabilityStatus: AtomicCapabilityStatus
  result: CapabilityAssessmentResult
}

export interface ReviewItem {
  id: string
  taskId: string
  taskName: string
  taskPurpose: string
  planId: string
  planName: string
  planColor?: string
  sequence: number
  dueDate: string
  status: ReviewStatus
  forms: string[]
  summary?: string
  evidence?: string
  feedback?: ReviewFeedback
  completedAt?: string
  focusedSeconds: number
  remedial: boolean
}

export interface PlanResumeNotice {
  planId: string
  planName: string
  plannedResumeDate: string
}

export interface ReviewWorkspace {
  localDate: string
  overdue: ReviewItem[]
  today: ReviewItem[]
  upcoming: ReviewItem[]
  completed: ReviewItem[]
}

export interface PlanPauseState {
  id: string
  planId: string
  pausedAt: string
  pausedDate: string
  plannedResumeDate?: string
  pauseReviews: boolean
}

export interface ScheduleMove {
  entityKind: 'task' | 'review'
  entityId: string
  name: string
  fromDate: string
  toDate: string
  estimatedMinutes?: number
}

export interface SchedulePreview {
  id: string
  kind: 'redistribute_overdue' | 'resume_plan'
  planId: string
  planName: string
  createdAt: string
  moves: ScheduleMove[]
  shiftDays?: number
  newStartDate?: string
  newExpectedEndDate?: string
}

export interface TodayWorkspace {
  localDate: string
  tasks: TaskExecutionItem[]
  overdueTasks: TaskExecutionItem[]
  upcomingTasks: TaskExecutionItem[]
  dueReviews: ReviewItem[]
  overdueReviews: ReviewItem[]
  planResumeNotices: PlanResumeNotice[]
  activeFocus?: FocusSessionSnapshot
  totals: {
    taskCount: number
    completedCount: number
    estimatedMinutes: number
    focusedSeconds: number
  }
}

export interface PlanWorkspace {
  id: string
  name: string
  purpose: string
  status: string
  startDate: string
  expectedEndDate: string
  weeklyStudyDays: number
  studyWeekdays: number[]
  color?: string
  finalOutcomes: string[]
  pause?: PlanPauseState
  stages: Array<{
    id: string
    name: string
    purpose: string
    startWeek: number
    endWeek: number
    outcomes: string[]
    completionCriteria: string[]
    weeks: Array<{
      id: string
      weekIndex: number
      name: string
      objectives: string[]
      tasks: TaskExecutionItem[]
    }>
  }>
}

export interface LearningRecordItem {
  id: string
  taskId: string
  taskName: string
  planName: string
  kind: 'focus' | 'note' | 'evidence'
  title: string
  content?: string
  occurredAt: string
  durationSeconds?: number
}

export interface CompleteTaskInput {
  taskId: string
  summary: string
  evidence?: string
  confusion?: string
  difficulty?: 'easier' | 'as_expected' | 'harder'
  extraReview?: boolean
}

export interface CompleteReviewInput {
  reviewItemId: string
  feedback: ReviewFeedback
  note: string
}

export interface LearningExecutorApi {
  getOverview(): Promise<AppOverview>
  chooseAndPreviewFiles(): Promise<ImportPreview[]>
  previewPastedText(input: { text: string; displayName?: string }): Promise<ImportPreview>
  confirmImport(importRunId: string): Promise<AppOverview>
  getDataLocation(): Promise<string>
  getToday(localDate?: string): Promise<TodayWorkspace>
  getPlanWorkspace(planId: string): Promise<PlanWorkspace>
  moveTask(input: { taskId: string; localDate: string }): Promise<TodayWorkspace>
  skipTask(taskId: string): Promise<void>
  startFocus(input: { taskId: string; mode: FocusMode; plannedMinutes: number }): Promise<FocusSessionSnapshot>
  getActiveFocus(): Promise<FocusSessionSnapshot | undefined>
  pauseFocus(sessionId: string): Promise<FocusSessionSnapshot>
  resumeFocus(sessionId: string): Promise<FocusSessionSnapshot>
  finishFocus(input: { sessionId: string; normalEnd: boolean; endReason?: string }): Promise<FocusSessionSnapshot>
  completeTask(input: CompleteTaskInput): Promise<TaskExecutionItem>
  getLearningRecords(limit?: number): Promise<LearningRecordItem[]>
  getReviews(localDate?: string): Promise<ReviewWorkspace>
  deferReview(input: { reviewItemId: string; dueDate: string }): Promise<ReviewWorkspace>
  startReviewFocus(input: { reviewItemId: string; plannedMinutes: number }): Promise<FocusSessionSnapshot>
  completeReview(input: CompleteReviewInput): Promise<ReviewWorkspace>
  moveTaskToNextStudyDay(input: { taskId: string; fromDate: string }): Promise<TodayWorkspace>
  previewRedistributeOverdue(input: { planId: string; localDate: string }): Promise<SchedulePreview>
  pausePlan(input: { planId: string; plannedResumeDate?: string; pauseReviews: boolean }): Promise<PlanWorkspace>
  getPlanPause(planId: string): Promise<PlanPauseState | undefined>
  previewResumePlan(input: { planId: string; resumedDate: string }): Promise<SchedulePreview>
  confirmSchedule(previewId: string): Promise<void>
  getCockpit(localDate?: string): Promise<LearningCockpit>
  startNextGuidedSession(input?: { queueItemId?: string }): Promise<{ focus: FocusSessionSnapshot; item: GuidedSessionItem }>
  finishGuidedSession(input: { sessionId: string; completionToken: string }): Promise<GuidedCompletionResult>
  submitGuidedFeedback(input: GuidedFeedbackInput): Promise<GuidedFeedbackResult>
  switchNextGuidedSession(queueItemId: string): Promise<LearningCockpit>
}

declare global {
  interface Window {
    learningExecutor: LearningExecutorApi
  }
}
