import { describe, expect, it } from 'vitest'
import { generateCandidates } from './scoring'
import type { SchemeFilters, SchemeGoals, Sku } from './types'

const goals: SchemeGoals = { name: '开学季', type: '开学季方案', targetMarket: '国内', countryRegion: '中国', salesChannel: '电商', targetAudience: '学生', useScenario: '开学季', theme: '校园', budgetLimitCents: null, targetSkuCount: 2, targetPurchaseQuantity: 20, targetRetailMinCents: 5000, targetRetailMaxCents: 20000, targetWholesaleMinCents: null, targetWholesaleMaxCents: null, minMarginBps: 3000, prioritizeInventory: false, excludeLowStock: false, onlyInStock: true, notes: '' }
const filters: SchemeFilters = { glassesTypes: [], frameShapes: [], frameMaterials: [], frameColors: [], lensColors: [], lensFunctions: [], styles: [], audiences: [], scenes: [], supplierIds: [], minCostCents: null, maxCostCents: null, minRetailCents: null, maxRetailCents: null, minStock: null, maxRestockDays: null, productStatus: 'active' }
const makeSku = (id: string, stock: number): Sku => ({ id, code: id, productId: 'p', productName: id, productStatus: 'active', glassesType: '光学镜框', frameShape: '方框', frameMaterial: 'TR90', styleTags: ['校园'], audienceTags: ['学生'], sceneTags: ['开学季'], supplierId: null, supplierName: '', frameColor: '黑', lensColor: '透明', lensFunction: '防蓝光', barcode: '', stockCurrent: stock, safetyStock: 5, stockInTransit: 0, stockReserved: 0, availableStock: stock, purchaseCostCents: 2000, packagingCostCents: 100, domesticShippingCents: 100, suggestedRetailPriceCents: 9900, suggestedWholesalePriceCents: 5000, minimumPriceCents: 4000, moq: 1, restockDays: 7, status: 'active', imagePath: 'x', notes: '', isSample: false, createdAt: '', updatedAt: '' })

describe('candidate generation', () => {
  it('keeps locked items and fills only unlocked slots', () => {
    const locked = { skuId: 'locked', quantity: 3, role: '主推款' as const, locked: true, sortOrder: 0, selectionScore: 99, reasons: ['人工锁定'], risks: [] }
    const result = generateCandidates([makeSku('locked', 30), makeSku('best', 50), makeSku('other', 20)], goals, filters, [locked])
    expect(result).toHaveLength(2)
    expect(result[0]).toMatchObject({ skuId: 'locked', locked: true })
    expect(result[1].skuId).toBe('best')
  })
})
