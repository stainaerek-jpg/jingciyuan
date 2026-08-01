import type { SchemeFilters, SchemeGoals, SchemeItemInput, SchemeRole, Sku } from './types'

export interface ScoredSku { sku: Sku; score: number; reasons: string[]; risks: string[]; role: SchemeRole }

function contains(source: string[], targets: string[]): boolean {
  if (!targets.length) return true
  return targets.some((target) => source.some((value) => value.toLowerCase().includes(target.toLowerCase())))
}

export function matchesFilters(sku: Sku, filters: SchemeFilters): boolean {
  const available = sku.availableStock
  if (filters.glassesTypes.length && !filters.glassesTypes.includes(sku.glassesType)) return false
  if (filters.frameShapes.length && !filters.frameShapes.includes(sku.frameShape)) return false
  if (filters.frameMaterials.length && !filters.frameMaterials.includes(sku.frameMaterial)) return false
  if (filters.frameColors.length && !filters.frameColors.includes(sku.frameColor)) return false
  if (filters.lensColors.length && !filters.lensColors.includes(sku.lensColor)) return false
  if (filters.lensFunctions.length && !contains([sku.lensFunction], filters.lensFunctions)) return false
  if (!contains(sku.styleTags, filters.styles) || !contains(sku.audienceTags, filters.audiences) || !contains(sku.sceneTags, filters.scenes)) return false
  if (filters.supplierIds.length && (!sku.supplierId || !filters.supplierIds.includes(sku.supplierId))) return false
  if (filters.minCostCents !== null && sku.purchaseCostCents < filters.minCostCents) return false
  if (filters.maxCostCents !== null && sku.purchaseCostCents > filters.maxCostCents) return false
  if (filters.minRetailCents !== null && sku.suggestedRetailPriceCents < filters.minRetailCents) return false
  if (filters.maxRetailCents !== null && sku.suggestedRetailPriceCents > filters.maxRetailCents) return false
  if (filters.minStock !== null && available < filters.minStock) return false
  if (filters.maxRestockDays !== null && sku.restockDays > filters.maxRestockDays) return false
  if (filters.productStatus && sku.productStatus !== filters.productStatus) return false
  return true
}

export function scoreSku(sku: Sku, goals: SchemeGoals): ScoredSku {
  let score = 0
  const reasons: string[] = []
  const risks: string[] = []
  const available = sku.availableStock
  if (available > sku.safetyStock * 2) { score += 20; reasons.push('库存充足') }
  else if (available > sku.safetyStock) { score += 12; reasons.push('库存高于安全库存') }
  else if (available <= 0) { score -= 35; risks.push('当前无可售库存') }
  else { score -= 15; risks.push('库存低于安全库存') }
  if (goals.onlyInStock && available <= 0) score -= 1000
  if (goals.excludeLowStock && available <= sku.safetyStock) score -= 500
  if (goals.prioritizeInventory && available > sku.safetyStock * 2) { score += 15; reasons.push('符合优先消化库存目标') }

  const price = goals.type.includes('批发') || goals.type.includes('铺货') ? sku.suggestedWholesalePriceCents : sku.suggestedRetailPriceCents
  const min = goals.type.includes('批发') ? goals.targetWholesaleMinCents : goals.targetRetailMinCents
  const max = goals.type.includes('批发') ? goals.targetWholesaleMaxCents : goals.targetRetailMaxCents
  if ((min === null || price >= min) && (max === null || price <= max)) { score += 15; reasons.push('价格位于目标区间') }
  else if (min !== null || max !== null) { score -= 12; risks.push('价格偏离目标区间') }

  const text = `${goals.targetAudience} ${goals.useScenario} ${goals.theme}`.toLowerCase()
  if (sku.audienceTags.some((tag) => text.includes(tag.toLowerCase()))) { score += 15; reasons.push(`符合${goals.targetAudience || '目标'}人群`) }
  if (sku.sceneTags.some((tag) => text.includes(tag.toLowerCase()))) { score += 12; reasons.push(`适合${goals.useScenario || '目标'}场景`) }
  if (sku.styleTags.some((tag) => text.includes(tag.toLowerCase()))) { score += 12; reasons.push('风格符合方案主题') }

  const totalCost = sku.purchaseCostCents + sku.packagingCostCents + sku.domesticShippingCents
  const marginBps = price > 0 ? Math.round((price - totalCost) * 10_000 / price) : -10_000
  if (marginBps >= (goals.minMarginBps ?? 3000)) { score += 18; reasons.push('利润空间达到目标') }
  else { score -= 16; risks.push('按建议价格测算的毛利空间偏低') }
  if (sku.restockDays <= 14) { score += 8; reasons.push('补货周期较短') }
  else if (sku.restockDays > 45) { score -= 8; risks.push('补货周期较长') }
  if (!sku.imagePath) { score -= 4; risks.push('缺少 SKU 图片') }
  if (sku.purchaseCostCents <= 0) { score -= 25; risks.push('缺少采购成本') }

  let role: SchemeRole = '补充款'
  if (goals.prioritizeInventory && available > sku.safetyStock * 3) role = '清库存款'
  else if (marginBps >= 5000) role = '利润款'
  else if (score >= 70) role = '主推款'
  else if (price > 0 && goals.targetRetailMinCents !== null && price <= goals.targetRetailMinCents) role = '引流款'
  else if (score < 35) role = '测试款'
  return { sku, score, reasons: reasons.slice(0, 5), risks: risks.slice(0, 4), role }
}

export function generateCandidates(skus: Sku[], goals: SchemeGoals, filters: SchemeFilters, lockedItems: SchemeItemInput[]): SchemeItemInput[] {
  const lockedIds = new Set(lockedItems.map((item) => item.skuId))
  const needed = Math.max(0, goals.targetSkuCount - lockedItems.length)
  const generated = skus.filter((sku) => !lockedIds.has(sku.id) && matchesFilters(sku, filters))
    .map((sku) => scoreSku(sku, goals)).filter((item) => item.score > -400)
    .sort((a, b) => b.score - a.score || b.sku.availableStock - a.sku.availableStock).slice(0, needed)
  const quantityPerSku = Math.max(1, Math.floor(goals.targetPurchaseQuantity / Math.max(1, goals.targetSkuCount)))
  return [
    ...lockedItems.map((item, index) => ({ ...item, sortOrder: index })),
    ...generated.map((item, index) => ({ skuId: item.sku.id, quantity: Math.min(quantityPerSku, Math.max(1, item.sku.availableStock || quantityPerSku)), role: item.role, locked: false, sortOrder: lockedItems.length + index, selectionScore: item.score, reasons: item.reasons, risks: item.risks }))
  ]
}
