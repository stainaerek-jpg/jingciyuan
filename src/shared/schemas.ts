import { z } from 'zod'
import { STAGE_IDS } from './types'

export const stageIdSchema = z.enum(STAGE_IDS)
export const stageStatusSchema = z.enum(['not_started', 'in_progress', 'waiting_confirmation', 'completed', 'affected'])
export const answerValueSchema = z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.null()])
export const answerMapSchema = z.record(z.string(), answerValueSchema)

export const conflictSchema = z.object({
  id: z.string().min(1),
  severity: z.enum(['info', 'warning', 'critical']),
  title: z.string().min(1),
  description: z.string().min(1),
  stageIds: z.array(stageIdSchema),
  suggestion: z.string(),
  resolved: z.boolean().optional()
})

export const inspirationSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  content: z.string(),
  createdAt: z.string(),
  source: z.enum(['user', 'ai'])
})

export const aiSuggestionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  content: z.string().min(1),
  tags: z.array(z.string()).default([])
})

export const aiStructuredResultSchema = z.object({
  title: z.string().min(1),
  message: z.string().min(1),
  questions: z.array(z.string()).default([]),
  suggestions: z.array(aiSuggestionSchema).default([]),
  summary: z.string().optional(),
  conflicts: z.array(conflictSchema).default([]),
  roleplay: z.object({
    line: z.string(),
    action: z.string(),
    rationale: z.string()
  }).optional()
})

export const createCharacterSchema = z.object({
  name: z.string().trim().min(1).max(80),
  entryType: z.enum(['blank', 'sentence', 'spirit', 'visual', 'copy']),
  seedText: z.string().max(5000).optional(),
  spiritTheme: z.string().max(2000).optional(),
  visualKeywords: z.string().max(2000).optional(),
  imagePath: z.string().max(2000).optional(),
  sourceCharacterId: z.string().optional()
})

export const saveStageSchema = z.object({
  characterId: z.string().min(1),
  stageId: stageIdSchema,
  answers: answerMapSchema,
  confirmed: answerMapSchema,
  summary: z.string().max(20000),
  status: stageStatusSchema,
  conflicts: z.array(conflictSchema).optional(),
  inspirations: z.array(inspirationSchema).optional()
})

export const saveApiProfileSchema = z.object({
  id: z.string().optional(),
  providerName: z.string().trim().min(1).max(100),
  baseUrl: z.string().url().max(1000),
  apiKey: z.string().max(10000).optional(),
  model: z.string().trim().min(1).max(200),
  timeoutMs: z.number().int().min(1000).max(300000),
  maxTokens: z.number().int().min(64).max(32768),
  temperature: z.number().min(0).max(2),
  streamEnabled: z.boolean().default(false),
  customHeaders: z.record(z.string().max(200), z.string().max(5000)).default({}),
  systemPromptVersion: z.string().trim().min(1).max(100).default('v1'),
  enabled: z.boolean(),
  isDefault: z.boolean()
})

export const aiAssistSchema = z.object({
  characterId: z.string().min(1),
  stageId: stageIdSchema,
  action: z.enum(['followup', 'directions', 'suggest', 'summarize', 'conflict', 'roleplay']),
  focus: z.string().max(10000).optional()
})
