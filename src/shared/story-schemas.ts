import { z } from 'zod'
import { STORY_AI_TASKS, STORY_STATUSES } from './story-types'

const text = (max = 50_000) => z.string().max(max)
const characterAssetLevelSchema = z.enum(['anchor', 'anchor_candidate', 'campaign', 'unclassified'])
const storyRoleWeightSchema = z.enum(['lead', 'co_lead', 'major_support', 'support', 'background', 'weak_link'])

export const storyCoreSchema = z.object({
  protagonist: text(500), startState: text(), externalEvent: text(), internalQuestion: text(),
  action: text(), subtleChange: text(), audienceEmotion: text(), whyTell: text(), statement: text()
})

export const storyCoordinatesSchema = z.object({
  activityType: text(500), businessPurpose: text(), plannedPublishAt: text(100), targetAudience: text(),
  desiredEmotion: text(), contentRole: text(500), initialIdea: text(), productMustAppear: z.boolean(),
  productExposureLevel: text(500), brandStage: text(500), chapter: text(500), campaign: text(500)
})

export const storyMetadataSchema = z.object({
  worldTime: text(500), location: text(1000), audienceLearned: text(), unresolvedQuestions: text(),
  commercialAssociation: text(), aiParticipationNotes: text(), videoRatio: text(100),
  targetResolution: text(100), productionNotes: text()
})

export const productAssociationSchema = z.object({
  product: text(1000), series: text(1000), mustAppear: z.boolean(), exposureMethod: text(), needsCloseup: z.boolean(),
  appearanceAdjustment: text(), wearingState: text(), lifeRelationship: text(), survivesRemoval: z.boolean()
})

export const storyCheckSchema = z.object({
  id: z.string().min(1), label: text(500), verdict: z.enum(['pass', 'attention', 'deviation']),
  reason: text(), suggestion: text(), source: z.enum(['local', 'ai', 'user'])
})

const storyCharacterInputSchema = z.object({
  characterId: z.string().min(1), characterName: text(500), assetLevel: characterAssetLevelSchema,
  storyWeight: storyRoleWeightSchema, isObserver: z.boolean(), snapshotSummary: text()
})

export const createStorySchema = z.object({
  title: z.string().trim().min(1).max(200),
  entryType: z.enum(['task', 'idea', 'continue_character']),
  initialIdea: text().optional(), activityType: text(500).optional(), plannedPublishAt: text(100).optional(),
  targetAudience: text().optional(), desiredEmotion: text().optional(), characterIds: z.array(z.string()).max(20).optional()
})

export const saveStorySchema = z.object({
  id: z.string().min(1), title: z.string().trim().min(1).max(200), status: z.enum(STORY_STATUSES),
  creationMode: z.enum(['manual', 'ai_collaboration', 'ai_draft_rewrite']),
  visibility: z.enum(['reserve', 'unpublished', 'published']), coordinates: storyCoordinatesSchema,
  core: storyCoreSchema, coreLocked: z.boolean(), storyText: text(200_000), summary: text(20_000),
  metadata: storyMetadataSchema, characters: z.array(storyCharacterInputSchema).max(30),
  productAssociation: productAssociationSchema, checks: z.array(storyCheckSchema).max(100),
  versionSource: z.enum(['user', 'ai', 'restore']).optional()
})

export const saveImpactSchema = z.object({
  id: z.string().optional(), storyId: z.string().min(1), characterId: z.string().min(1), characterName: text(500),
  experience: text(), beforeState: text(), afterState: text(), cognitionChange: text(), actionChange: text(),
  relationshipChange: text(), newMemory: text(), unresolved: text(), publicInfoChange: text(),
  continuityConstraints: text(), confirmed: z.boolean()
})

export const storyboardShotSchema = z.object({
  id: z.string().min(1), order: z.number().int().min(0), shotNumber: text(100), startTime: z.number().min(0),
  duration: z.number().min(0.1).max(300), visual: text(), scene: text(), characters: text(), action: text(), expression: text(),
  shotSize: text(500), cameraMovement: text(), dialogue: text(), narration: text(), ambience: text(), soundEffect: text(),
  musicState: text(), musicChange: text(), transition: text(), productAppears: z.boolean(), productMethod: text(),
  requiredAssets: text(), productionNotes: text()
})

export const saveStoryboardSchema = z.object({
  storyId: z.string().min(1), status: z.enum(['drafting', 'confirmed']), shots: z.array(storyboardShotSchema).max(100),
  source: z.enum(['user', 'ai', 'restore']).optional()
})

export const storyAiInputSchema = z.object({
  storyId: z.string().min(1), taskType: z.enum(STORY_AI_TASKS), instruction: text(20_000).optional(),
  sendWorld: z.boolean(), sendCharacterPrivate: z.boolean(), sendUnpublished: z.boolean(),
  sendHistory: z.boolean(), sendProduct: z.boolean()
})

export const storyAiResultSchema = z.object({
  title: z.string().min(1), message: z.string().default(''), content: z.string().default(''),
  questions: z.array(z.string()).default([]),
  suggestions: z.array(z.object({ id: z.string().min(1), title: z.string().min(1), content: z.string(), rationale: z.string().default('') })).default([]),
  checks: z.array(storyCheckSchema).default([]), core: storyCoreSchema.partial().optional(), impact: saveImpactSchema.partial().optional(),
  shots: z.array(storyboardShotSchema.partial()).optional()
})

export const storyRouteSchema = z.object({ taskType: z.enum(STORY_AI_TASKS), profileId: z.string() })
export const savePromptSchema = z.object({ taskType: z.enum(STORY_AI_TASKS), content: z.string().trim().min(20).max(20_000) })
