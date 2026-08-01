import type { Product, Scheme } from '../shared/types'
import { toCsv } from '../shared/csv'

const yuan = (cents: number): string => (cents / 100).toFixed(2)
const escapeHtml = (value: unknown): string => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[char]!)

export function productsCsv(products: Product[], includeCosts: boolean): string {
  const headers = ['商品名称','商品类型','内部货号','SKU编码','镜框颜色','镜片颜色','当前库存','在途库存','安全库存',...(includeCosts?['采购成本','包装成本','国内运输成本']:[]),'建议零售价','建议批发价','供应商','状态']
  const rows = products.flatMap((product) => product.skus.map((sku) => ({
    商品名称:product.name,商品类型:product.glassesType,内部货号:product.internalSku,SKU编码:sku.code,镜框颜色:sku.frameColor,镜片颜色:sku.lensColor,
    当前库存:sku.stockCurrent,在途库存:sku.stockInTransit,安全库存:sku.safetyStock,...(includeCosts?{采购成本:yuan(sku.purchaseCostCents),包装成本:yuan(sku.packagingCostCents),国内运输成本:yuan(sku.domesticShippingCents)}:{}),
    建议零售价:yuan(sku.suggestedRetailPriceCents),建议批发价:yuan(sku.suggestedWholesalePriceCents),供应商:product.supplierName,状态:product.status
  })))
  return toCsv(headers, rows)
}

export function schemeCsv(scheme: Scheme): string {
  const headers=['商品名称','SKU','角色','数量','单位成本','建议售价','小计成本','预计销售额','预计利润','创建时库存','当前库存','库存是否充足','入选原因','风险提示']
  const wholesale=scheme.goals.type.includes('批发')||scheme.goals.type.includes('铺货')
  return toCsv(headers,scheme.items.map((item)=>{const price=wholesale?item.snapshotWholesalePriceCents:item.snapshotRetailPriceCents;const unit=item.snapshotPurchaseCostCents+item.snapshotPackagingCostCents+item.snapshotDomesticShippingCents;return{商品名称:item.snapshotProductName,SKU:item.snapshotSkuCode,角色:item.role,数量:item.quantity,单位成本:yuan(unit),建议售价:yuan(price),小计成本:yuan(unit*item.quantity),预计销售额:yuan(price*item.quantity),预计利润:yuan((price-unit)*item.quantity),创建时库存:item.snapshotStock,当前库存:item.currentStock??'SKU已删除',库存是否充足:(item.currentStock??0)>=item.quantity?'充足':'不足',入选原因:item.reasons.join('；'),风险提示:item.risks.join('；')}}))
}

export function schemeHtml(scheme: Scheme): string {
  const t=scheme.totals
  const rows=scheme.items.map((item)=>`<tr><td>${escapeHtml(item.snapshotProductName)}</td><td>${escapeHtml(item.snapshotSkuCode)}</td><td>${escapeHtml(item.role)}</td><td>${item.quantity}</td><td>¥${yuan(item.snapshotPurchaseCostCents)}</td><td>¥${yuan(item.snapshotRetailPriceCents)}</td><td>${item.snapshotStock}</td><td>${escapeHtml(item.reasons.join('；'))}</td></tr>`).join('')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>@page{size:A4;margin:16mm}body{font-family:"Microsoft YaHei",sans-serif;color:#17201d}h1{margin:0 0 4px}.meta{color:#62706b;margin-bottom:20px}.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:16px 0}.card{border:1px solid #dfe7e2;border-radius:8px;padding:10px}.card strong{display:block;font-size:18px;margin-top:4px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #dfe7e2;padding:6px;text-align:left}th{background:#f2f7f4}.notice{padding:10px;background:#fff5df;border-radius:8px;margin:12px 0}</style></head><body><h1>${escapeHtml(scheme.goals.name)}</h1><div class="meta">${escapeHtml(scheme.goals.type)} · ${escapeHtml(scheme.goals.targetMarket)} · ${escapeHtml(scheme.goals.targetAudience)} · 生成于 ${escapeHtml(scheme.updatedAt)}</div><p>${escapeHtml(scheme.description||'结构化 SKU 经营方案')}</p><div class="cards"><div class="card">SKU 数<strong>${t.skuCount}</strong></div><div class="card">商品数量<strong>${t.totalQuantity}</strong></div><div class="card">预计成本<strong>¥${yuan(t.purchaseCostCents+t.packagingCostCents+t.logisticsCostCents)}</strong></div><div class="card">预计毛利润<strong>¥${yuan(t.estimatedProfitCents)}</strong></div></div>${t.insufficientSkuCount?`<div class="notice">库存提醒：${t.insufficientSkuCount} 个 SKU 当前库存低于方案数量。</div>`:''}<table><thead><tr><th>商品</th><th>SKU</th><th>角色</th><th>数量</th><th>采购成本</th><th>建议零售</th><th>快照库存</th><th>入选原因</th></tr></thead><tbody>${rows}</tbody></table><p class="meta">本报告使用方案创建时的历史商品快照；当前商品数据变化不会自动覆盖。</p></body></html>`
}
