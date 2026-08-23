import { z } from 'zod'

export const brandOsTaskTypeSchema = z.enum(['brand_strategy', 'product', 'campaign', 'idea', 'character', 'visual', 'world_building', 'ecommerce'])
export const brandOsProductStatusSchema = z.enum(['concept', 'candidate', 'validation', 'approved', 'on_sale', 'historical'])
export const brandOsCampaignStatusSchema = z.enum(['idea', 'candidate', 'active', 'archive'])
export const brandOsCampaignTypeSchema = z.enum(['unclassified', 'seasonal', 'product', 'visual', 'story', 'collaboration', 'experimental', 'commercial'])
export const brandOsProductSlotStatusSchema = z.enum(['planned', 'selecting', 'defined', 'testing', 'ready', 'released', 'cancelled'])
export const brandOsInboxSourceTypeSchema = z.enum(['chatgpt', 'manual', 'file', 'ai'])
export const brandOsInboxStatusSchema = z.enum(['generated', 'reviewing', 'refined', 'accepted', 'rejected'])
export const brandOsInboxPromotionTargetSchema = z.enum(['campaign', 'product', 'core_proposal'])
export const brandOsBriefAudienceSchema = z.enum(['supplier', 'designer', 'photographer', 'partner'])
export const brandOsDecisionTypeSchema = z.enum(['brand_decision', 'architecture_decision', 'system_evolution', 'status_change', 'core_change'])
export const brandOsDecisionImplementationStatusSchema = z.enum(['approved', 'implemented', 'rolled_back'])

const text = (max = 20000) => z.string().max(max)
const short = text(300)
const ids = z.array(z.string().trim().min(1).max(200)).max(200)
const links = z.object({ campaignIds: ids, characterIds: ids, assetIds: ids, skuRefs: ids })
const validation = z.object({ sample: text(), wearTest: text(), optical: text(), userFeedback: text() })

const productFields = {
  name: short.min(1), series: short, generation: short, status: brandOsProductStatusSchema,
  reason: text(), coreUser: text(), coreScene: text(), userProblem: text(), primaryExperience: text(),
  secondaryExperience: text(), nonGoals: text(), performanceTargets: text(), framePlan: text(), lensPlan: text(),
  individualConfig: text(), versions: text(), price: text(), cultureExpression: text(), validation,
  contentTranslation: text(), nextGeneration: text(), links
}

export const createBrandOsProductSchema = z.object({ id: z.string().trim().min(1).max(100).optional(), expectedHash: z.string().max(128).optional(), ...productFields })
export const saveBrandOsProductSchema = z.object({ id: z.string().trim().min(1).max(100), expectedHash: z.string().length(64), ...productFields })

const campaignFields = {
  title: short.min(1), alias: short, parentId: short, status: brandOsCampaignStatusSchema, type: brandOsCampaignTypeSchema,
  positioning: text(), summary: text(), reason: text(), objective: text(), commercialGoal: text(), targetAudience: text(),
  targetScenario: text(), boundary: text(),
  selection: z.object({ goal: text(), keywords: ids, preferredShapes: ids, preferredMaterials: ids, preferredColors: ids,
    preferredWeight: text(), preferredDimensions: text(), excludedFeatures: ids, priceDirection: text(), skuTarget: short,
    genderDirection: text(), faceFitDirection: text(), usageDirection: text() }),
  productSlots: z.array(z.object({ id: short.min(1), name: short.min(1), role: text(), designDirection: text(), targetUser: text(),
    targetScene: text(), selectionRequirement: text().default(''), requiredFeatures: ids.default([]), excludedFeatures: ids.default([]), quantityTarget: short.default(''),
    status: brandOsProductSlotStatusSchema, linkedProductId: short })).max(100),
  visual: z.object({ motifs: ids, keywords: ids, colorDirection: ids, shapeLanguage: text(), materialLanguage: text(),
    stylingDirection: text(), photographyDirection: text(), graphicDirection: text() }),
  content: z.object({ coreMessage: text(), copyDirection: text(), tone: text(), topics: ids, scenes: ids, formats: ids,
    platformDirection: text(), avoidExpression: text() }),
  relationships: z.object({ productIds: ids, characterIds: ids, visualAssetIds: ids, contentAssetIds: ids, referenceIds: ids }),
  execution: z.object({ owner: short, nextAction: text(), blockers: text(), deadline: short.default(''), milestones: ids.default([]) })
}
export const createBrandOsCampaignSchema = z.object({ id: z.string().trim().min(1).max(100).optional(), expectedHash: z.string().max(128).optional(), ...campaignFields })
export const saveBrandOsCampaignSchema = z.object({ id: z.string().trim().min(1).max(100), expectedHash: z.string().length(64), ...campaignFields })
export const transitionBrandOsCampaignSchema = z.object({ id: z.string().trim().min(1).max(100), status: brandOsCampaignStatusSchema, expectedHash: z.string().length(64) })

export const createBrandOsDecisionSchema = z.object({
  id: z.string().trim().min(1).max(100).optional(), title: short.min(1), decision: text().min(1), reason: text().min(1), rejected: text(),
  relatedEntities: ids, decidedBy: short.min(1), decidedAt: z.string().min(8).max(50), reviewAt: z.string().max(50), createdAt: z.never().optional(),
  type: brandOsDecisionTypeSchema.optional(), implementationStatus: brandOsDecisionImplementationStatusSchema.optional(), evidenceRefs: ids.optional()
})

const inboxFields = {
  title: short.min(1), sourceType: brandOsInboxSourceTypeSchema, sourceRef: text(), rawContent: text(100000).min(1), refinedContent: text(100000),
  status: brandOsInboxStatusSchema, suggestedCategories: ids, suggestedKeywords: ids,
  suggestedTargets: z.array(brandOsInboxPromotionTargetSchema).max(3)
}
export const createBrandOsInboxSchema = z.object({ id: z.string().trim().min(1).max(100).optional(), ...inboxFields })
export const saveBrandOsInboxSchema = z.object({ id: z.string().trim().min(1).max(100), expectedHash: z.string().length(64), ...inboxFields })
export const transitionBrandOsInboxSchema = z.object({ id: z.string().trim().min(1).max(100), status: brandOsInboxStatusSchema, expectedHash: z.string().length(64), note: text(), decidedBy: short.min(1) })
export const promoteBrandOsInboxSchema = z.object({ id: z.string().trim().min(1).max(100), target: brandOsInboxPromotionTargetSchema, title: short.min(1), coreSectionId: short.optional(), expectedHash: z.string().length(64) })

export const generateBrandOsBriefSchema = z.object({ campaignId: z.string().trim().min(1).max(100), productSlotIds: ids, audienceType: brandOsBriefAudienceSchema, title: short.min(1), briefSpecificNotes: text() })
export const reviewBrandOsBriefSchema = z.object({ id: z.string().trim().min(1).max(100), expectedHash: z.string().length(64), reviewedBy: short.min(1) })
export const approveBrandOsBriefSchema = z.object({ id: z.string().trim().min(1).max(100), expectedHash: z.string().length(64), approvedBy: short.min(1) })
export const generateBrandOsInternalReportSchema = z.object({ campaignId: z.string().trim().min(1).max(100), title: short.min(1) })

export const brandOsCoreProposalSchema = z.object({ sectionId: z.string().min(1).max(100), originalHash: z.string().length(64), proposedContent: text(100000).min(1), reason: text().min(1) })
export const brandOsCoreDecisionSchema = z.object({ id: z.string().uuid(), approve: z.boolean(), decidedBy: short.min(1) })
export const brandOsContextPreviewSchema = z.object({ taskType: brandOsTaskTypeSchema })
export const brandOsAiRunSchema = z.object({ taskType: brandOsTaskTypeSchema, prompt: text(20000).min(1) })
export const brandOsAiSaveResultSchema = z.object({ runId: z.string().uuid(), target: z.enum(['inbox', 'idea', 'product', 'campaign', 'core_proposal']), title: short.min(1), content: text(100000).min(1) })
