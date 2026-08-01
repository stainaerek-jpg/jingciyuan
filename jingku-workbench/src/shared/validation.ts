import { z } from 'zod'

const nonNegativeInt = z.number().int().nonnegative()
const nullableNonNegative = z.number().nonnegative().nullable()

export const skuInputSchema = z.object({
  id: z.string().optional(),
  code: z.string().trim().min(1, 'SKU 编码不能为空').max(80),
  frameColor: z.string().trim().max(80),
  lensColor: z.string().trim().max(80),
  lensFunction: z.string().trim().max(120),
  barcode: z.string().trim().max(120),
  stockCurrent: nonNegativeInt,
  safetyStock: nonNegativeInt,
  stockInTransit: nonNegativeInt,
  stockReserved: nonNegativeInt,
  purchaseCostCents: nonNegativeInt,
  packagingCostCents: nonNegativeInt,
  domesticShippingCents: nonNegativeInt,
  suggestedRetailPriceCents: nonNegativeInt,
  suggestedWholesalePriceCents: nonNegativeInt,
  minimumPriceCents: nonNegativeInt,
  moq: z.number().int().min(1),
  restockDays: nonNegativeInt,
  status: z.enum(['active', 'disabled', 'out_of_stock']),
  imagePath: z.string().max(1000),
  notes: z.string().max(3000),
  isSample: z.boolean().optional()
})

export const productInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, '商品名称不能为空').max(160),
  shortName: z.string().trim().max(80),
  category: z.string().trim().max(80),
  status: z.enum(['active', 'disabled', 'draft']),
  brand: z.string().trim().max(120),
  supplierId: z.string().nullable(),
  supplierSku: z.string().trim().max(120),
  internalSku: z.string().trim().max(120),
  glassesType: z.string().trim().min(1, '眼镜类型不能为空'),
  frameType: z.string().trim().max(80),
  frameShape: z.string().trim().max(80),
  frameMaterial: z.string().trim().max(80),
  lensMaterial: z.string().trim().max(80),
  lensFunction: z.string().trim().max(120),
  styleTags: z.array(z.string().trim().min(1)).max(30),
  audienceTags: z.array(z.string().trim().min(1)).max(30),
  gender: z.string().trim().max(40),
  ageGroup: z.string().trim().max(80),
  faceShapeTags: z.array(z.string().trim().min(1)).max(30),
  sceneTags: z.array(z.string().trim().min(1)).max(30),
  description: z.string().max(8000),
  notes: z.string().max(8000),
  frameWidthMm: nullableNonNegative,
  lensWidthMm: nullableNonNegative,
  lensHeightMm: nullableNonNegative,
  bridgeWidthMm: nullableNonNegative,
  templeLengthMm: nullableNonNegative,
  weightG: nullableNonNegative,
  primaryImagePath: z.string().max(1000),
  isSample: z.boolean().optional(),
  skus: z.array(skuInputSchema).min(1, '至少需要一个 SKU')
})

export const schemeItemSchema = z.object({
  id: z.string().optional(),
  skuId: z.string().min(1), quantity: z.number().int().min(1),
  role: z.enum(['主推款', '引流款', '利润款', '形象款', '补充款', '测试款', '清库存款']),
  locked: z.boolean(), sortOrder: z.number().int(), selectionScore: z.number(),
  reasons: z.array(z.string()), risks: z.array(z.string())
})

export const schemeInputSchema = z.object({
  id: z.string().optional(),
  goals: z.object({
    name: z.string().trim().min(1, '方案名称不能为空'), type: z.string().min(1), targetMarket: z.string(), countryRegion: z.string(),
    salesChannel: z.string(), targetAudience: z.string(), useScenario: z.string(), theme: z.string(), budgetLimitCents: z.number().int().nonnegative().nullable(),
    targetSkuCount: z.number().int().min(1).max(500), targetPurchaseQuantity: z.number().int().min(1),
    targetRetailMinCents: z.number().int().nonnegative().nullable(), targetRetailMaxCents: z.number().int().nonnegative().nullable(),
    targetWholesaleMinCents: z.number().int().nonnegative().nullable(), targetWholesaleMaxCents: z.number().int().nonnegative().nullable(),
    minMarginBps: z.number().int().min(-10000).max(100000).nullable(), prioritizeInventory: z.boolean(), excludeLowStock: z.boolean(), onlyInStock: z.boolean(), notes: z.string()
  }),
  filters: z.object({
    glassesTypes: z.array(z.string()), frameShapes: z.array(z.string()), frameMaterials: z.array(z.string()), frameColors: z.array(z.string()),
    lensColors: z.array(z.string()), lensFunctions: z.array(z.string()), styles: z.array(z.string()), audiences: z.array(z.string()), scenes: z.array(z.string()), supplierIds: z.array(z.string()),
    minCostCents: z.number().int().nonnegative().nullable(), maxCostCents: z.number().int().nonnegative().nullable(), minRetailCents: z.number().int().nonnegative().nullable(),
    maxRetailCents: z.number().int().nonnegative().nullable(), minStock: z.number().int().nonnegative().nullable(), maxRestockDays: z.number().int().nonnegative().nullable(),
    productStatus: z.enum(['active', 'disabled', 'draft', ''])
  }),
  status: z.enum(['draft', 'completed']), description: z.string(), riskSummary: z.string(), items: z.array(schemeItemSchema)
})

export const nonNegativeMoney = (value: unknown): number => {
  const number = Number(value)
  if (!Number.isFinite(number) || number < 0) throw new Error('金额必须是非负有效数字。')
  return Math.round(number)
}
