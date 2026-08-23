import { z } from 'zod'

export const vosAssetTypeSchema = z.enum(['product_photo', 'poster', 'scene', 'character', 'illustration', 'detail', 'reference', 'other'])
export const vosSourceTypeSchema = z.enum(['camera', 'ai', 'design', 'external_reference', 'mixed'])
export const vosLifecycleStatusSchema = z.enum(['active', 'archive'])
export const vosAssetStatusSchema = vosLifecycleStatusSchema
export const vosArchiveTypeSchema = z.enum(['normal', 'error'])
export const vosArchiveObjectTypeSchema = z.enum(['asset', 'template', 'template_version', 'brand_standard', 'brand_standard_version', 'photography_standard', 'photography_standard_version'])
export const vosShotTypeSchema = z.enum(['', 'front', '45_degree', 'side', 'detail', 'wearing_front', 'wearing_side', 'main_image', 'publish_image'])
export const vosTemplateTypeSchema = z.enum(['product_main', 'product_selling_point', 'campaign_key_visual', 'emotion_poster', 'social_media', 'detail_page'])
export const vosTemplateScopeSchema = z.enum(['global', 'campaign'])
export const vosBrandStandardSectionSchema = z.enum(['logo', 'color', 'typography', 'layout_ui', 'image_style'])
const id = z.string().trim().min(1).max(160)
const text = (max = 20000) => z.string().max(max)

export const vosAssetFiltersSchema = z.object({
  campaignId: id.optional(), assetType: z.union([vosAssetTypeSchema, z.literal('')]).optional(), productId: id.optional(),
  sourceType: z.union([vosSourceTypeSchema, z.literal('')]).optional(), status: z.union([vosAssetStatusSchema, z.literal('')]).optional(),
  query: z.string().trim().max(300).optional(), limit: z.number().int().min(1).max(1000).optional()
}).optional()

export const vosImportAssetsSchema = z.object({
  paths: z.array(z.string().trim().min(1).max(2048)).min(1).max(100), campaignId: id,
  assetName: z.string().trim().max(300).optional(), assetType: vosAssetTypeSchema, productId: id.optional(), characterId: id.optional(),
  templateId: id.optional(), shotType: vosShotTypeSchema.optional(), sourceType: vosSourceTypeSchema, status: vosAssetStatusSchema, notes: text().optional()
})

export const vosImportReferenceImagesSchema = z.object({
  paths: z.array(z.string().trim().min(1).max(2048)).min(1).max(100),
  label: z.string().trim().max(300).optional(), sourceType: vosSourceTypeSchema.optional()
})

export const vosUpdateAssetSchema = z.object({
  assetId: z.string().uuid(), assetName: z.string().trim().min(1).max(300).optional(), assetType: vosAssetTypeSchema.optional(),
  productId: z.string().trim().max(160).optional(), characterId: z.string().trim().max(160).optional(), templateId: z.string().trim().max(160).optional(),
  shotType: vosShotTypeSchema.optional(), sourceType: vosSourceTypeSchema.optional(), status: vosAssetStatusSchema.optional(), notes: text().optional()
})

export const vosSaveVisualRuleSchema = z.object({
  campaignId: id, visualKeywords: z.array(id).max(100), visualGoal: text(), visualMotifs: z.array(id).max(100), colorPalette: z.array(id).max(100),
  typographyNotes: text(), layoutNotes: text(), photographyNotes: text(), prohibitedElements: z.array(id).max(100), notes: text()
})

const templateFields = {
  templateName: z.string().trim().min(1).max(300), templateType: vosTemplateTypeSchema, ratio: z.string().trim().max(50),
  canvasWidth: z.number().int().min(0).max(100000), canvasHeight: z.number().int().min(0).max(100000), layoutDescription: text(),
  titleArea: text(), productArea: text(), copyArea: text(), logoArea: text(), typographyRule: text(), spacingRule: text(),
  visualExampleAssetId: z.string().trim().max(160), status: vosLifecycleStatusSchema
}
export const vosCreateTemplateSchema = z.object({ templateId: id.optional(), templateScope: vosTemplateScopeSchema, campaignId: z.string().trim().max(160), parentTemplateId: z.string().trim().max(160).optional(), changeNote: z.string().trim().min(1).max(1000), ...templateFields })
export const vosUpdateTemplateSchema = z.object({ templateId: id, changeNote: z.string().trim().min(1).max(1000), ...Object.fromEntries(Object.entries(templateFields).map(([key, schema]) => [key, schema.optional()])) })
export const vosDeriveTemplateSchema = z.object({ templateId: id, campaignId: id, templateName: z.string().trim().min(1).max(300) })

export const vosSavePhotographySchema = z.object({
  photographyTemplateId: id.optional(), name: z.string().trim().min(1).max(300), category: z.string().trim().max(100),
  shotType: z.enum(['front', '45_degree', 'side', 'detail', 'wearing_front', 'wearing_side']), cameraAngle: text(), background: text(),
  lighting: text(), distance: text(), composition: text(), requiredDetails: z.array(id).max(100),
  correctExampleAssetIds: z.array(id).max(100), incorrectExampleAssetIds: z.array(id).max(100), notes: text(),
  status: vosLifecycleStatusSchema, version: z.number().int().min(1).optional().default(1), changeNote: z.string().trim().min(1).max(1000)
})

export const vosCreateStandardVersionSchema = z.object({
  section: vosBrandStandardSectionSchema, title: z.string().trim().min(1).max(300),
  rules: z.array(z.object({ label: z.string().trim().min(1).max(200), value: text(5000) })).min(1).max(200),
  assetReferences: z.array(id).max(100), applicationExampleAssetIds: z.array(id).max(100), changeSummary: z.string().trim().min(1).max(1000)
})

export const vosArchiveFiltersSchema = z.object({
  archiveType: z.union([vosArchiveTypeSchema, z.literal('')]).optional(),
  objectType: z.union([vosArchiveObjectTypeSchema, z.literal('')]).optional(),
  query: z.string().trim().max(300).optional(), includeRestored: z.boolean().optional()
}).optional()

export const vosArchiveSchema = z.object({
  objectType: z.enum(['asset', 'template', 'brand_standard', 'photography_standard']),
  objectId: id, archiveType: vosArchiveTypeSchema, reason: z.string().trim().min(1).max(2000)
})

export const vosCreateProductionRecordSchema = z.object({
  assetId: z.string().uuid(), productionMethod: z.string().trim().min(1).max(300), modelName: z.string().trim().max(300), prompt: text(50000),
  parameters: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])), inputAssets: z.array(z.string().uuid()).max(100), notes: text()
})
