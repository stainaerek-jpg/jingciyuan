import { describe, expect, it } from 'vitest'
import { calculateProfit, defaultScenario } from './profit'

const item = { skuId: 's1', sourceSchemeItemId: null, productName: '测试镜', skuCode: 'T-1', quantity: 10, sellingPriceCents: 10_000, purchaseCostCents: 3_000, packagingCostCents: 200, domesticShippingCents: 100, snapshotImagePath: '' }

describe('calculateProfit', () => {
  it('uses deterministic integer-cent formulas', () => {
    const scenario = { ...defaultScenario('baseline', 10), advertisingCostCents: 0, domesticExpressCents: 0, returnRateBps: 0, returnHandlingCostCents: 0, damageRateBps: 0, lostRateBps: 0, afterSalesBps: 0, platformCommissionBps: 500, paymentFeeBps: 0 }
    const result = calculateProfit([item], scenario)
    expect(result.totalRevenueCents).toBe(100_000)
    expect(result.productCostCents).toBe(30_000)
    expect(result.packagingCostCents).toBe(2_000)
    expect(result.channelCostCents).toBe(5_000)
    expect(result.netProfitCents).toBe(62_000)
    expect(Number.isInteger(result.netProfitCents)).toBe(true)
  })

  it('reacts negatively to returns and advertising cost', () => {
    const base = calculateProfit([item], { ...defaultScenario('baseline', 10), advertisingCostCents: 0, domesticExpressCents: 0 })
    const risky = calculateProfit([item], { ...defaultScenario('baseline', 10), advertisingCostCents: 20_000, domesticExpressCents: 0, returnRateBps: 2000 })
    expect(risky.netProfitCents).toBeLessThan(base.netProfitCents)
    expect(risky.riskCostCents).toBeGreaterThan(base.riskCostCents)
  })

  it('calculates a higher target price when margin is below target', () => {
    const result = calculateProfit([item], { ...defaultScenario('baseline', 10), advertisingCostCents: 50_000, targetNetMarginBps: 3000 })
    expect(result.targetPriceCents).not.toBeNull()
    expect(result.targetPriceGapCents).toBeGreaterThan(0)
  })

  it('converts settlement-currency sales revenue with the configured exchange rate', () => {
    const scenario = { ...defaultScenario('baseline', 10), exchangeRateMicros: 2_000_000, advertisingCostCents: 0, domesticExpressCents: 0, returnRateBps: 0, returnHandlingCostCents: 0, damageRateBps: 0, lostRateBps: 0, afterSalesBps: 0, platformCommissionBps: 0, paymentFeeBps: 0 }
    const result = calculateProfit([item], scenario)
    expect(result.totalRevenueCents).toBe(200_000)
    expect(result.netProfitCents).toBe(167_000)
  })
})
