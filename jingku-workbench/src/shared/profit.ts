import type { ProfitItemInput, ProfitResult, ScenarioInput } from './types'

const BPS = 10_000

function ratio(amount: number, bps: number): number {
  return Math.round(amount * bps / BPS)
}

function safeDivide(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : Math.round(numerator * BPS / denominator)
}

export function calculateProfit(items: ProfitItemInput[], scenario: ScenarioInput): ProfitResult {
  const plannedQuantity = items.reduce((sum, item) => sum + item.quantity, 0)
  const scale = plannedQuantity > 0 ? scenario.salesQuantity / plannedQuantity : 0
  const productCostCents = Math.round(items.reduce((sum, item) => sum + item.purchaseCostCents * item.quantity, 0) * scale)
  const skuPackaging = Math.round(items.reduce((sum, item) => sum + item.packagingCostCents * item.quantity, 0) * scale)
  const skuDomestic = Math.round(items.reduce((sum, item) => sum + item.domesticShippingCents * item.quantity, 0) * scale)
  const baseRevenue = Math.round(items.reduce((sum, item) => sum + item.sellingPriceCents * item.quantity, 0) * scale)
  const adjustedRevenue = ratio(baseRevenue, BPS + scenario.priceAdjustmentBps)
  const salesRevenueInSettlementCurrency = ratio(adjustedRevenue, BPS - scenario.discountBps)
  const exchangeRateMicros = scenario.exchangeRateMicros > 0 ? scenario.exchangeRateMicros : 1_000_000
  const salesRevenue = Math.round(salesRevenueInSettlementCurrency * exchangeRateMicros / 1_000_000)
  const totalRevenueCents = salesRevenue + scenario.shippingIncomeCents + scenario.otherIncomeCents

  const packagingUnit = scenario.caseCostCents + scenario.clothCostCents + scenario.accessoryCostCents + scenario.qualityCostCents
  const packagingCostCents = skuPackaging + packagingUnit * scenario.salesQuantity
  const logisticsUnit = scenario.domesticTransportCents + scenario.domesticExpressCents + scenario.internationalFirstLegCents + scenario.internationalLastLegCents + scenario.customsCostCents + scenario.tariffCents + scenario.insuranceCents + scenario.overseasWarehouseCents
  const logisticsCostCents = skuDomestic + logisticsUnit * scenario.salesQuantity
  const channelRate = scenario.platformCommissionBps + scenario.paymentFeeBps + scenario.influencerCommissionBps
  const channelCostCents = ratio(salesRevenue, channelRate) + scenario.couponCents + scenario.campaignFeeCents + scenario.otherChannelCostCents
  const advertisingCostCents = scenario.advertisingCostCents
  const operatingCostCents = scenario.storageCostCents * scenario.salesQuantity + scenario.laborCostCents * scenario.salesQuantity + scenario.otherUnitCostCents * scenario.salesQuantity + scenario.otherFixedCostCents
  const returnLoss = ratio(salesRevenue, scenario.returnRateBps) + ratio(scenario.returnHandlingCostCents * scenario.salesQuantity, scenario.returnRateBps)
  const damageLoss = ratio(productCostCents, scenario.damageRateBps)
  const lostLoss = ratio(totalRevenueCents, scenario.lostRateBps)
  const exchangeLoss = ratio(totalRevenueCents, scenario.exchangeLossBps)
  const afterSalesLoss = ratio(totalRevenueCents, scenario.afterSalesBps)
  const riskCostCents = returnLoss + damageLoss + lostLoss + exchangeLoss + afterSalesLoss

  const grossProfitCents = totalRevenueCents - productCostCents - packagingCostCents
  const grossMarginBps = safeDivide(grossProfitCents, totalRevenueCents)
  const totalNonAdCost = productCostCents + packagingCostCents + logisticsCostCents + channelCostCents + operatingCostCents + riskCostCents
  const netProfitCents = totalRevenueCents - totalNonAdCost - advertisingCostCents
  const netMarginBps = safeDivide(netProfitCents, totalRevenueCents)
  const unitProfitCents = scenario.salesQuantity > 0 ? Math.round(netProfitCents / scenario.salesQuantity) : 0
  const variableRateBps = Math.min(9_999, channelRate + scenario.returnRateBps + scenario.lostRateBps + scenario.exchangeLossBps + scenario.afterSalesBps)
  const fixedCosts = scenario.otherFixedCostCents + scenario.couponCents + scenario.campaignFeeCents + scenario.otherChannelCostCents + advertisingCostCents
  const unitBaseCost = scenario.salesQuantity > 0 ? Math.round((productCostCents + packagingCostCents + logisticsCostCents + operatingCostCents - scenario.otherFixedCostCents) / scenario.salesQuantity) : 0
  const breakEvenLocalUnitPriceCents = scenario.salesQuantity > 0 ? Math.ceil((unitBaseCost + Math.ceil(fixedCosts / scenario.salesQuantity)) * BPS / (BPS - variableRateBps)) : null
  const breakEvenUnitPriceCents = breakEvenLocalUnitPriceCents === null ? null : Math.ceil(breakEvenLocalUnitPriceCents * 1_000_000 / exchangeRateMicros)
  const averageContribution = scenario.salesQuantity > 0 ? Math.round((totalRevenueCents - totalNonAdCost + scenario.otherFixedCostCents) / scenario.salesQuantity) : 0
  const breakEvenQuantity = averageContribution > 0 ? Math.ceil((fixedCosts + scenario.otherFixedCostCents) / averageContribution) : null
  const maxAdvertisingCostCents = Math.max(0, totalRevenueCents - totalNonAdCost)
  const minimumSuggestedPriceCents = breakEvenUnitPriceCents === null ? null : Math.ceil(breakEvenUnitPriceCents * 1.1)

  const desiredNet = ratio(totalRevenueCents, scenario.targetNetMarginBps)
  const targetGapTotal = desiredNet - netProfitCents
  const targetPriceCents = scenario.salesQuantity > 0
    ? Math.ceil((totalRevenueCents + Math.ceil(targetGapTotal * BPS / Math.max(1, BPS - variableRateBps))) * 1_000_000 / exchangeRateMicros / scenario.salesQuantity)
    : null
  const currentAveragePrice = scenario.salesQuantity > 0 ? Math.round(salesRevenueInSettlementCurrency / scenario.salesQuantity) : 0
  const targetPriceGapCents = targetPriceCents === null ? null : targetPriceCents - currentAveragePrice
  const maxAffordableCostCents = Math.max(0, totalRevenueCents - desiredNet - channelCostCents - logisticsCostCents - advertisingCostCents - riskCostCents - operatingCostCents)
  const perUnitContributionForTarget = scenario.salesQuantity > 0 ? Math.round((totalRevenueCents - ratio(totalRevenueCents, scenario.targetNetMarginBps) - (totalNonAdCost - scenario.otherFixedCostCents) - advertisingCostCents) / scenario.salesQuantity) : 0
  const minimumQuantityForTarget = perUnitContributionForTarget > 0 ? Math.ceil((scenario.otherFixedCostCents + advertisingCostCents) / perUnitContributionForTarget) : null

  const warnings: string[] = []
  if (netMarginBps < 1000) warnings.push('当前净利率低于 10%，建议检查广告成本和平台佣金。')
  const minItemPrice = items.length ? Math.min(...items.map((item) => item.sellingPriceCents)) : 0
  if (minimumSuggestedPriceCents !== null && minItemPrice > 0 && minItemPrice < minimumSuggestedPriceCents) warnings.push('当前售价低于最低建议售价。')
  if (scenario.returnRateBps >= 1000) warnings.push('退货率较高，风险预估成本已计入净利润。')
  if (scenario.exchangeRateMicros <= 0) warnings.push('汇率必须大于 0；当前结果已按 1.0000 临时折算。')

  return {
    productCostCents, packagingCostCents, logisticsCostCents, channelCostCents, advertisingCostCents,
    riskCostCents, totalRevenueCents, grossProfitCents, grossMarginBps, netProfitCents, netMarginBps,
    unitProfitCents, breakEvenUnitPriceCents, breakEvenQuantity, maxAdvertisingCostCents,
    minimumSuggestedPriceCents, inventoryCapitalCents: items.reduce((sum, item) => sum + item.purchaseCostCents * item.quantity, 0),
    targetPriceCents, targetPriceGapCents, maxAffordableCostCents, minimumQuantityForTarget, warnings
  }
}

export function defaultScenario(kind: ScenarioInput['kind'] = 'baseline', quantity = 1): ScenarioInput {
  const presets = {
    conservative: { name: '保守场景', priceAdjustmentBps: -500, returnRateBps: 1200, advertisingCostCents: 1500 },
    baseline: { name: '基准场景', priceAdjustmentBps: 0, returnRateBps: 700, advertisingCostCents: 1000 },
    optimistic: { name: '乐观场景', priceAdjustmentBps: 500, returnRateBps: 300, advertisingCostCents: 700 }
  }[kind]
  return {
    kind, name: presets.name, salesQuantity: Math.max(1, quantity), priceAdjustmentBps: presets.priceAdjustmentBps, discountBps: 0,
    shippingIncomeCents: 0, otherIncomeCents: 0, caseCostCents: 0, clothCostCents: 0, accessoryCostCents: 0, qualityCostCents: 0,
    domesticTransportCents: 0, storageCostCents: 0, laborCostCents: 0, otherFixedCostCents: 0, otherUnitCostCents: 0,
    platformCommissionBps: 500, paymentFeeBps: 60, influencerCommissionBps: 0, advertisingCostCents: presets.advertisingCostCents,
    couponCents: 0, campaignFeeCents: 0, otherChannelCostCents: 0, domesticExpressCents: 800, internationalFirstLegCents: 0,
    internationalLastLegCents: 0, customsCostCents: 0, tariffCents: 0, insuranceCents: 0, overseasWarehouseCents: 0,
    returnRateBps: presets.returnRateBps, returnHandlingCostCents: 500, damageRateBps: 100, lostRateBps: 50,
    exchangeLossBps: 0, afterSalesBps: 100, exchangeRateMicros: 1_000_000, targetNetMarginBps: 1500
  }
}
