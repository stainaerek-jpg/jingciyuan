import { z } from 'zod'

export const hubImportModeSchema = z.enum(['copy', 'move', 'index'])
export const hubStatusSchema = z.enum(['inbox', 'confirmed', 'rework', 'archived', 'duplicate'])
export const hubTypeSchema = z.enum(['image', 'character', 'document', 'other'])

export const hubInboxSourcesSchema = z.array(z.object({
  path: z.string().trim().min(1).max(1024),
  enabled: z.boolean()
})).max(50)

export const hubImportRequestSchema = z.object({
  paths: z.array(z.string().trim().min(1).max(2048)).min(1).max(2000),
  mode: hubImportModeSchema,
  category: z.string().trim().max(100).optional(),
  source: z.string().trim().max(300).optional()
})

export const hubAssetFiltersSchema = z.object({
  query: z.string().trim().max(300).optional(),
  status: z.union([hubStatusSchema, z.literal('')]).optional(),
  category: z.string().trim().max(100).optional(),
  type: z.union([hubTypeSchema, z.literal('')]).optional(),
  tag: z.string().trim().max(100).optional(),
  limit: z.number().int().min(1).max(1000).optional()
}).optional()

export const hubSearchSchema = z.object({
  query: z.string().trim().max(300).optional(),
  status: z.union([hubStatusSchema, z.literal('')]).optional(),
  category: z.string().trim().max(100).optional(),
  type: z.union([hubTypeSchema, z.literal('')]).optional(),
  tag: z.string().trim().max(100).optional(),
  characterName: z.string().trim().max(200).optional(),
  sku: z.string().trim().max(200).optional(),
  from: z.string().trim().max(50).optional(),
  to: z.string().trim().max(50).optional(),
  limit: z.number().int().min(1).max(1000).optional()
})

export const hubAssetUpdateSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(300).optional(),
  description: z.string().max(5000).optional(),
  category: z.string().trim().max(100).optional(),
  status: hubStatusSchema.optional(),
  source: z.string().trim().max(500).optional(),
  rating: z.number().int().min(0).max(5).optional(),
  notes: z.string().max(10000).optional(),
  prompt: z.string().max(20000).optional(),
  tags: z.array(z.string().trim().min(1).max(100)).max(100).optional(),
  skuRefs: z.array(z.string().trim().min(1).max(200)).max(100).optional(),
  characterIds: z.array(z.string().uuid()).max(100).optional()
})

export const hubSettingsUpdateSchema = z.object({
  inboxSources: hubInboxSourcesSchema.optional(),
  defaultImportMode: hubImportModeSchema.optional(),
  similarityThreshold: z.number().min(0.5).max(1).optional()
})
