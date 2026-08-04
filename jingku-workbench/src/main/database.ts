import Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import { calculateProfit, defaultScenario } from '../shared/profit'
import { generateCandidates } from '../shared/scoring'
import type {
  AppSettings, BackupRecord, CandidateGenerationInput, DashboardData, ImportResult, Product, ProductFilters, ProductInput,
  ProfitCalculation, ProfitCalculationInput, ProfitItemInput, ScenarioInput, Scheme, SchemeFilters, SchemeInput, SchemeItem,
  SchemeItemInput, SchemeTotals, Sku, SkuInput, Supplier
} from '../shared/types'
import { productInputSchema, schemeInputSchema } from '../shared/validation'
import { runMigrations } from './migrations'

type Row = Record<string, unknown>

const now = (): string => new Date().toISOString()
const json = <T>(value: unknown, fallback: T): T => {
  if (typeof value !== 'string' || !value) return fallback
  try { return JSON.parse(value) as T } catch { return fallback }
}
const bool = (value: unknown): boolean => Number(value) === 1
const nullableNumber = (value: unknown): number | null => value === null || value === undefined ? null : Number(value)

const defaultFilters = (): SchemeFilters => ({
  glassesTypes: [], frameShapes: [], frameMaterials: [], frameColors: [], lensColors: [], lensFunctions: [], styles: [], audiences: [], scenes: [], supplierIds: [],
  minCostCents: null, maxCostCents: null, minRetailCents: null, maxRetailCents: null, minStock: null, maxRestockDays: null, productStatus: 'active'
})

function completeness(product: ProductInput): { completeness: number; issues: string[] } {
  const issues: string[] = []
  let score = 0
  if (product.name && product.glassesType && product.frameShape && product.frameMaterial) score += 20
  else issues.push('基本信息缺失')
  if ([product.frameWidthMm, product.lensWidthMm, product.lensHeightMm, product.bridgeWidthMm, product.templeLengthMm].every((value) => value !== null && value > 0)) score += 20
  else issues.push('尺寸信息缺失')
  if (product.skus.length && product.skus.every((sku) => sku.purchaseCostCents > 0)) score += 20
  else issues.push('成本信息缺失')
  if (product.skus.length && product.skus.every((sku) => Number.isInteger(sku.stockCurrent))) score += 15
  else issues.push('库存信息缺失')
  if (product.primaryImagePath || product.skus.some((sku) => sku.imagePath)) score += 15
  else issues.push('图片缺失')
  if (product.styleTags.length && product.audienceTags.length && product.sceneTags.length) score += 10
  else issues.push('标签缺失')
  return { completeness: score, issues }
}

const productColumns = `
  p.id, p.name, p.short_name AS shortName, p.category, p.status, p.brand, p.supplier_id AS supplierId,
  COALESCE(sp.name, '') AS supplierName, p.supplier_sku AS supplierSku, p.internal_sku AS internalSku,
  p.glasses_type AS glassesType, p.frame_type AS frameType, p.frame_shape AS frameShape, p.frame_material AS frameMaterial,
  p.lens_material AS lensMaterial, p.lens_function AS lensFunction, p.style_tags_json AS styleTagsJson,
  p.audience_tags_json AS audienceTagsJson, p.gender, p.age_group AS ageGroup, p.face_shape_tags_json AS faceShapeTagsJson,
  p.scene_tags_json AS sceneTagsJson, p.description, p.notes, p.frame_width_mm AS frameWidthMm, p.lens_width_mm AS lensWidthMm,
  p.lens_height_mm AS lensHeightMm, p.bridge_width_mm AS bridgeWidthMm, p.temple_length_mm AS templeLengthMm,
  p.weight_g AS weightG, p.primary_image_path AS primaryImagePath, p.is_sample AS isSample, p.created_at AS createdAt, p.updated_at AS updatedAt`

const skuColumns = `
  s.id, s.code, s.product_id AS productId, p.name AS productName, p.status AS productStatus, p.glasses_type AS glassesType,
  p.frame_shape AS frameShape, p.frame_material AS frameMaterial, p.style_tags_json AS styleTagsJson,
  p.audience_tags_json AS audienceTagsJson, p.scene_tags_json AS sceneTagsJson, p.supplier_id AS supplierId,
  COALESCE(sp.name, '') AS supplierName, s.frame_color AS frameColor, s.lens_color AS lensColor, s.lens_function AS lensFunction,
  s.barcode, s.stock_current AS stockCurrent, s.safety_stock AS safetyStock, s.stock_in_transit AS stockInTransit,
  s.stock_reserved AS stockReserved, (s.stock_current + s.stock_in_transit - s.stock_reserved) AS availableStock,
  s.purchase_cost_cents AS purchaseCostCents, s.packaging_cost_cents AS packagingCostCents,
  s.domestic_shipping_cents AS domesticShippingCents, s.suggested_retail_price_cents AS suggestedRetailPriceCents,
  s.suggested_wholesale_price_cents AS suggestedWholesalePriceCents, s.minimum_price_cents AS minimumPriceCents,
  s.moq, s.restock_days AS restockDays, s.status, s.image_path AS imagePath, s.notes, s.is_sample AS isSample,
  s.created_at AS createdAt, s.updated_at AS updatedAt`

export class AppDatabase {
  private db: Database.Database

  constructor(readonly path: string, seedSamples = true) {
    this.db = new Database(path)
    this.db.pragma('journal_mode = WAL')
    this.db.pragma('foreign_keys = ON')
    this.db.pragma('busy_timeout = 5000')
    runMigrations(this.db)
    if (seedSamples) this.ensureSampleData()
  }

  close(): void {
    if (!this.db.open) return
    this.db.pragma('wal_checkpoint(TRUNCATE)')
    this.db.close()
  }

  async backupTo(target: string): Promise<void> { await this.db.backup(target) }

  listSuppliers(): Supplier[] {
    return (this.db.prepare(`SELECT id, name, contact_name AS contactName, phone, email, notes, created_at AS createdAt, updated_at AS updatedAt FROM suppliers ORDER BY name`).all() as Row[]) as unknown as Supplier[]
  }

  saveSupplier(input: Partial<Supplier> & { name: string }): Supplier {
    const name = input.name.trim()
    if (!name) throw new Error('供应商名称不能为空。')
    const id = input.id ?? randomUUID()
    const timestamp = now()
    this.db.prepare(`INSERT INTO suppliers (id,name,contact_name,phone,email,notes,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET name=excluded.name, contact_name=excluded.contact_name, phone=excluded.phone, email=excluded.email, notes=excluded.notes, updated_at=excluded.updated_at`)
      .run(id, name, input.contactName ?? '', input.phone ?? '', input.email ?? '', input.notes ?? '', input.createdAt ?? timestamp, timestamp)
    return this.listSuppliers().find((supplier) => supplier.id === id)!
  }

  private mapSku(row: Row): Sku {
    return {
      ...(row as unknown as Omit<Sku, 'styleTags' | 'audienceTags' | 'sceneTags' | 'supplierId' | 'isSample'>),
      supplierId: row.supplierId === null ? null : String(row.supplierId),
      styleTags: json(row.styleTagsJson, []), audienceTags: json(row.audienceTagsJson, []), sceneTags: json(row.sceneTagsJson, []),
      isSample: bool(row.isSample)
    } as Sku
  }

  listSkus(filters: ProductFilters = {}): Sku[] {
    const where: string[] = []
    const args: unknown[] = []
    if (filters.search) { where.push('(p.name LIKE ? OR s.code LIKE ? OR s.barcode LIKE ?)'); const q = `%${filters.search}%`; args.push(q, q, q) }
    if (filters.glassesType) { where.push('p.glasses_type = ?'); args.push(filters.glassesType) }
    if (filters.supplierId) { where.push('p.supplier_id = ?'); args.push(filters.supplierId) }
    if (filters.status) { where.push('p.status = ?'); args.push(filters.status) }
    if (filters.style) { where.push('p.style_tags_json LIKE ?'); args.push(`%${filters.style}%`) }
    if (filters.audience) { where.push('p.audience_tags_json LIKE ?'); args.push(`%${filters.audience}%`) }
    if (filters.inventory === 'low') where.push('(s.stock_current + s.stock_in_transit - s.stock_reserved) <= s.safety_stock')
    if (filters.inventory === 'in_stock') where.push('(s.stock_current + s.stock_in_transit - s.stock_reserved) > 0')
    if (filters.inventory === 'out') where.push('(s.stock_current + s.stock_in_transit - s.stock_reserved) <= 0')
    const rows = this.db.prepare(`SELECT ${skuColumns} FROM skus s JOIN products p ON p.id=s.product_id LEFT JOIN suppliers sp ON sp.id=p.supplier_id ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY p.updated_at DESC, s.code`).all(...args) as Row[]
    return rows.map((row) => this.mapSku(row))
  }

  private mapProduct(row: Row, withSkus = true): Product {
    const skus = withSkus ? this.listSkus({}).filter((sku) => sku.productId === String(row.id)) : []
    const input: ProductInput = {
      id: String(row.id), name: String(row.name), shortName: String(row.shortName), category: String(row.category), status: row.status as Product['status'],
      brand: String(row.brand), supplierId: row.supplierId === null ? null : String(row.supplierId), supplierSku: String(row.supplierSku), internalSku: String(row.internalSku),
      glassesType: String(row.glassesType), frameType: String(row.frameType), frameShape: String(row.frameShape), frameMaterial: String(row.frameMaterial),
      lensMaterial: String(row.lensMaterial), lensFunction: String(row.lensFunction), styleTags: json(row.styleTagsJson, []), audienceTags: json(row.audienceTagsJson, []),
      gender: String(row.gender), ageGroup: String(row.ageGroup), faceShapeTags: json(row.faceShapeTagsJson, []), sceneTags: json(row.sceneTagsJson, []),
      description: String(row.description), notes: String(row.notes), frameWidthMm: nullableNumber(row.frameWidthMm), lensWidthMm: nullableNumber(row.lensWidthMm),
      lensHeightMm: nullableNumber(row.lensHeightMm), bridgeWidthMm: nullableNumber(row.bridgeWidthMm), templeLengthMm: nullableNumber(row.templeLengthMm), weightG: nullableNumber(row.weightG),
      primaryImagePath: String(row.primaryImagePath), isSample: bool(row.isSample), skus
    }
    const quality = completeness(input)
    const costs = skus.map((sku) => sku.purchaseCostCents)
    const retail = skus.map((sku) => sku.suggestedRetailPriceCents)
    return {
      ...input, id: String(row.id), supplierName: String(row.supplierName), isSample: bool(row.isSample), skus,
      completeness: quality.completeness, completenessIssues: quality.issues, totalStock: skus.reduce((sum, sku) => sum + sku.availableStock, 0),
      skuCount: skus.length, minCostCents: costs.length ? Math.min(...costs) : 0, maxCostCents: costs.length ? Math.max(...costs) : 0,
      minRetailCents: retail.length ? Math.min(...retail) : 0, maxRetailCents: retail.length ? Math.max(...retail) : 0,
      createdAt: String(row.createdAt), updatedAt: String(row.updatedAt)
    }
  }

  listProducts(filters: ProductFilters = {}): Product[] {
    const where: string[] = []
    const args: unknown[] = []
    if (filters.search) { where.push('(p.name LIKE ? OR EXISTS(SELECT 1 FROM skus sx WHERE sx.product_id=p.id AND sx.code LIKE ?))'); const q = `%${filters.search}%`; args.push(q, q) }
    if (filters.glassesType) { where.push('p.glasses_type=?'); args.push(filters.glassesType) }
    if (filters.style) { where.push('p.style_tags_json LIKE ?'); args.push(`%${filters.style}%`) }
    if (filters.audience) { where.push('p.audience_tags_json LIKE ?'); args.push(`%${filters.audience}%`) }
    if (filters.supplierId) { where.push('p.supplier_id=?'); args.push(filters.supplierId) }
    if (filters.status) { where.push('p.status=?'); args.push(filters.status) }
    if (filters.inventory === 'low') where.push('EXISTS(SELECT 1 FROM skus sx WHERE sx.product_id=p.id AND sx.stock_current+sx.stock_in_transit-sx.stock_reserved <= sx.safety_stock)')
    if (filters.inventory === 'in_stock') where.push('EXISTS(SELECT 1 FROM skus sx WHERE sx.product_id=p.id AND sx.stock_current+sx.stock_in_transit-sx.stock_reserved > 0)')
    if (filters.inventory === 'out') where.push('NOT EXISTS(SELECT 1 FROM skus sx WHERE sx.product_id=p.id AND sx.stock_current+sx.stock_in_transit-sx.stock_reserved > 0)')
    const sort = {
      created_desc: 'p.created_at DESC', stock_asc: 'COALESCE((SELECT SUM(stock_current+stock_in_transit-stock_reserved) FROM skus WHERE product_id=p.id),0) ASC',
      stock_desc: 'COALESCE((SELECT SUM(stock_current+stock_in_transit-stock_reserved) FROM skus WHERE product_id=p.id),0) DESC',
      cost_asc: 'COALESCE((SELECT MIN(purchase_cost_cents) FROM skus WHERE product_id=p.id),0) ASC', cost_desc: 'COALESCE((SELECT MAX(purchase_cost_cents) FROM skus WHERE product_id=p.id),0) DESC'
    }[filters.sort ?? 'created_desc']
    const rows = this.db.prepare(`SELECT ${productColumns} FROM products p LEFT JOIN suppliers sp ON sp.id=p.supplier_id ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ${sort}`).all(...args) as Row[]
    const allSkus = this.listSkus()
    return rows.map((row) => {
      const product = this.mapProduct(row, false)
      const skus = allSkus.filter((sku) => sku.productId === product.id)
      const quality = completeness({ ...product, skus })
      const costs = skus.map((sku) => sku.purchaseCostCents), prices = skus.map((sku) => sku.suggestedRetailPriceCents)
      return { ...product, skus, skuCount: skus.length, totalStock: skus.reduce((sum, sku) => sum + sku.availableStock, 0), completeness: quality.completeness, completenessIssues: quality.issues, minCostCents: costs.length ? Math.min(...costs) : 0, maxCostCents: costs.length ? Math.max(...costs) : 0, minRetailCents: prices.length ? Math.min(...prices) : 0, maxRetailCents: prices.length ? Math.max(...prices) : 0 }
    })
  }

  getProduct(id: string): Product {
    const row = this.db.prepare(`SELECT ${productColumns} FROM products p LEFT JOIN suppliers sp ON sp.id=p.supplier_id WHERE p.id=?`).get(id) as Row | undefined
    if (!row) throw new Error('找不到该商品。')
    return this.mapProduct(row)
  }

  saveProduct(raw: ProductInput): Product {
    const input = productInputSchema.parse(raw)
    const id = input.id ?? randomUUID(), timestamp = now()
    const existing = input.id ? this.db.prepare('SELECT created_at FROM products WHERE id=?').get(id) as { created_at: string } | undefined : undefined
    if (input.id && !existing) throw new Error('找不到要编辑的商品。')
    this.db.transaction(() => {
      this.db.prepare(`INSERT INTO products (id,name,short_name,category,status,brand,supplier_id,supplier_sku,internal_sku,glasses_type,frame_type,frame_shape,frame_material,lens_material,lens_function,style_tags_json,audience_tags_json,gender,age_group,face_shape_tags_json,scene_tags_json,description,notes,frame_width_mm,lens_width_mm,lens_height_mm,bridge_width_mm,temple_length_mm,weight_g,primary_image_path,is_sample,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET name=excluded.name,short_name=excluded.short_name,category=excluded.category,status=excluded.status,brand=excluded.brand,supplier_id=excluded.supplier_id,supplier_sku=excluded.supplier_sku,internal_sku=excluded.internal_sku,glasses_type=excluded.glasses_type,frame_type=excluded.frame_type,frame_shape=excluded.frame_shape,frame_material=excluded.frame_material,lens_material=excluded.lens_material,lens_function=excluded.lens_function,style_tags_json=excluded.style_tags_json,audience_tags_json=excluded.audience_tags_json,gender=excluded.gender,age_group=excluded.age_group,face_shape_tags_json=excluded.face_shape_tags_json,scene_tags_json=excluded.scene_tags_json,description=excluded.description,notes=excluded.notes,frame_width_mm=excluded.frame_width_mm,lens_width_mm=excluded.lens_width_mm,lens_height_mm=excluded.lens_height_mm,bridge_width_mm=excluded.bridge_width_mm,temple_length_mm=excluded.temple_length_mm,weight_g=excluded.weight_g,primary_image_path=excluded.primary_image_path,updated_at=excluded.updated_at`)
        .run(id,input.name,input.shortName,input.category,input.status,input.brand,input.supplierId,input.supplierSku,input.internalSku,input.glassesType,input.frameType,input.frameShape,input.frameMaterial,input.lensMaterial,input.lensFunction,JSON.stringify(input.styleTags),JSON.stringify(input.audienceTags),input.gender,input.ageGroup,JSON.stringify(input.faceShapeTags),JSON.stringify(input.sceneTags),input.description,input.notes,input.frameWidthMm,input.lensWidthMm,input.lensHeightMm,input.bridgeWidthMm,input.templeLengthMm,input.weightG,input.primaryImagePath,input.isSample?1:0,existing?.created_at??timestamp,timestamp)
      const keepIds: string[] = []
      const insertSku = this.db.prepare(`INSERT INTO skus (id,code,product_id,frame_color,lens_color,lens_function,barcode,stock_current,safety_stock,stock_in_transit,stock_reserved,purchase_cost_cents,packaging_cost_cents,domestic_shipping_cents,suggested_retail_price_cents,suggested_wholesale_price_cents,minimum_price_cents,moq,restock_days,status,image_path,notes,is_sample,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET code=excluded.code,frame_color=excluded.frame_color,lens_color=excluded.lens_color,lens_function=excluded.lens_function,barcode=excluded.barcode,stock_current=excluded.stock_current,safety_stock=excluded.safety_stock,stock_in_transit=excluded.stock_in_transit,stock_reserved=excluded.stock_reserved,purchase_cost_cents=excluded.purchase_cost_cents,packaging_cost_cents=excluded.packaging_cost_cents,domestic_shipping_cents=excluded.domestic_shipping_cents,suggested_retail_price_cents=excluded.suggested_retail_price_cents,suggested_wholesale_price_cents=excluded.suggested_wholesale_price_cents,minimum_price_cents=excluded.minimum_price_cents,moq=excluded.moq,restock_days=excluded.restock_days,status=excluded.status,image_path=excluded.image_path,notes=excluded.notes,updated_at=excluded.updated_at`)
      for (const sku of input.skus) {
        const skuId = sku.id ?? randomUUID(); keepIds.push(skuId)
        const old = sku.id ? this.db.prepare('SELECT created_at FROM skus WHERE id=? AND product_id=?').get(sku.id,id) as { created_at: string } | undefined : undefined
        insertSku.run(skuId,sku.code,id,sku.frameColor,sku.lensColor,sku.lensFunction,sku.barcode,sku.stockCurrent,sku.safetyStock,sku.stockInTransit,sku.stockReserved,sku.purchaseCostCents,sku.packagingCostCents,sku.domesticShippingCents,sku.suggestedRetailPriceCents,sku.suggestedWholesalePriceCents,sku.minimumPriceCents,sku.moq,sku.restockDays,sku.status,sku.imagePath,sku.notes,input.isSample?1:0,old?.created_at??timestamp,timestamp)
      }
      const placeholders = keepIds.map(() => '?').join(',')
      this.db.prepare(`DELETE FROM skus WHERE product_id=?${keepIds.length ? ` AND id NOT IN (${placeholders})` : ''}`).run(id,...keepIds)
    })()
    return this.getProduct(id)
  }

  duplicateProduct(id: string): Product {
    const source = this.getProduct(id)
    const suffix = Date.now().toString().slice(-6)
    return this.saveProduct({ ...source, id: undefined, name: `${source.name} 副本`, internalSku: source.internalSku ? `${source.internalSku}-COPY` : '', isSample: false, skus: source.skus.map((sku) => ({ ...sku, id: undefined, code: `${sku.code}-COPY-${suffix}`, isSample: false })) })
  }

  removeProduct(id: string): void {
    const references = this.db.prepare('SELECT COUNT(DISTINCT si.scheme_id) AS count FROM scheme_items si JOIN skus s ON s.id=si.sku_id WHERE s.product_id=?').get(id) as { count: number }
    if (references.count > 0) throw new Error(`该商品正在被 ${references.count} 个方案使用。请优先停用商品；历史方案将继续保留快照。`)
    const result = this.db.prepare('DELETE FROM products WHERE id=?').run(id)
    if (!result.changes) throw new Error('找不到该商品。')
  }

  setProductStatus(ids: string[], status: Product['status']): void {
    if (!ids.length) return
    const statement = this.db.prepare('UPDATE products SET status=?, updated_at=? WHERE id=?')
    this.db.transaction(() => ids.forEach((id) => statement.run(status, now(), id)))()
  }

  removeSamples(): number {
    const result = this.db.prepare(`DELETE FROM products WHERE is_sample=1 AND id NOT IN (SELECT DISTINCT s.product_id FROM skus s JOIN scheme_items si ON si.sku_id=s.id)`).run()
    return result.changes
  }

  generateSchemeItems(input: CandidateGenerationInput): SchemeItemInput[] {
    return generateCandidates(this.listSkus(), input.goals, input.filters, input.lockedItems)
  }

  private schemeItemSnapshot(skuId: string): Omit<SchemeItem, keyof SchemeItemInput | 'schemeId' | 'id' | 'createdAt' | 'updatedAt' | 'currentPurchaseCostCents' | 'currentStock' | 'currentSkuUpdatedAt' | 'isDataChanged'> {
    const sku = this.listSkus().find((item) => item.id === skuId)
    if (!sku) throw new Error('方案中包含已不存在的 SKU，无法创建新快照。')
    return { snapshotProductName: sku.productName, snapshotSkuCode: sku.code, snapshotFrameColor: sku.frameColor, snapshotLensColor: sku.lensColor, snapshotPurchaseCostCents: sku.purchaseCostCents, snapshotPackagingCostCents: sku.packagingCostCents, snapshotDomesticShippingCents: sku.domesticShippingCents, snapshotRetailPriceCents: sku.suggestedRetailPriceCents, snapshotWholesalePriceCents: sku.suggestedWholesalePriceCents, snapshotStock: sku.availableStock, snapshotImagePath: sku.imagePath, snapshotSkuUpdatedAt: sku.updatedAt }
  }

  saveScheme(raw: SchemeInput, refreshSnapshots = false): Scheme {
    const input = schemeInputSchema.parse(raw)
    const id = input.id ?? randomUUID(), timestamp = now()
    const existingScheme = input.id ? this.db.prepare('SELECT created_at FROM schemes WHERE id=?').get(id) as { created_at: string } | undefined : undefined
    if (input.id && !existingScheme) throw new Error('找不到要编辑的方案。')
    const existingItems = input.id ? this.db.prepare('SELECT * FROM scheme_items WHERE scheme_id=?').all(id) as Row[] : []
    this.db.transaction(() => {
      const g = input.goals
      this.db.prepare(`INSERT INTO schemes (id,name,type,status,target_market,country_region,sales_channel,target_audience,use_scenario,theme,budget_limit_cents,target_sku_count,target_purchase_quantity,target_retail_min_cents,target_retail_max_cents,target_wholesale_min_cents,target_wholesale_max_cents,min_margin_bps,prioritize_inventory,exclude_low_stock,only_in_stock,filters_json,notes,description,risk_summary,created_at,updated_at,completed_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET name=excluded.name,type=excluded.type,status=excluded.status,target_market=excluded.target_market,country_region=excluded.country_region,sales_channel=excluded.sales_channel,target_audience=excluded.target_audience,use_scenario=excluded.use_scenario,theme=excluded.theme,budget_limit_cents=excluded.budget_limit_cents,target_sku_count=excluded.target_sku_count,target_purchase_quantity=excluded.target_purchase_quantity,target_retail_min_cents=excluded.target_retail_min_cents,target_retail_max_cents=excluded.target_retail_max_cents,target_wholesale_min_cents=excluded.target_wholesale_min_cents,target_wholesale_max_cents=excluded.target_wholesale_max_cents,min_margin_bps=excluded.min_margin_bps,prioritize_inventory=excluded.prioritize_inventory,exclude_low_stock=excluded.exclude_low_stock,only_in_stock=excluded.only_in_stock,filters_json=excluded.filters_json,notes=excluded.notes,description=excluded.description,risk_summary=excluded.risk_summary,updated_at=excluded.updated_at,completed_at=excluded.completed_at`)
        .run(id,g.name,g.type,input.status,g.targetMarket,g.countryRegion,g.salesChannel,g.targetAudience,g.useScenario,g.theme,g.budgetLimitCents,g.targetSkuCount,g.targetPurchaseQuantity,g.targetRetailMinCents,g.targetRetailMaxCents,g.targetWholesaleMinCents,g.targetWholesaleMaxCents,g.minMarginBps,g.prioritizeInventory?1:0,g.excludeLowStock?1:0,g.onlyInStock?1:0,JSON.stringify(input.filters),g.notes,input.description,input.riskSummary,existingScheme?.created_at??timestamp,timestamp,input.status==='completed'?timestamp:null)
      this.db.prepare('DELETE FROM scheme_items WHERE scheme_id=?').run(id)
      const insert = this.db.prepare(`INSERT INTO scheme_items (id,scheme_id,sku_id,quantity,role,locked,sort_order,selection_score,reasons_json,risks_json,snapshot_product_name,snapshot_sku_code,snapshot_frame_color,snapshot_lens_color,snapshot_purchase_cost_cents,snapshot_packaging_cost_cents,snapshot_domestic_shipping_cents,snapshot_retail_price_cents,snapshot_wholesale_price_cents,snapshot_stock,snapshot_image_path,snapshot_sku_updated_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      for (const item of input.items) {
        const old = !refreshSnapshots ? existingItems.find((row) => String(row.id) === item.id || String(row.sku_id) === item.skuId) : undefined
        const snap = old ? {
          snapshotProductName:String(old.snapshot_product_name),snapshotSkuCode:String(old.snapshot_sku_code),snapshotFrameColor:String(old.snapshot_frame_color),snapshotLensColor:String(old.snapshot_lens_color),snapshotPurchaseCostCents:Number(old.snapshot_purchase_cost_cents),snapshotPackagingCostCents:Number(old.snapshot_packaging_cost_cents),snapshotDomesticShippingCents:Number(old.snapshot_domestic_shipping_cents),snapshotRetailPriceCents:Number(old.snapshot_retail_price_cents),snapshotWholesalePriceCents:Number(old.snapshot_wholesale_price_cents),snapshotStock:Number(old.snapshot_stock),snapshotImagePath:String(old.snapshot_image_path),snapshotSkuUpdatedAt:String(old.snapshot_sku_updated_at)
        } : this.schemeItemSnapshot(item.skuId)
        insert.run(item.id??randomUUID(),id,item.skuId,item.quantity,item.role,item.locked?1:0,item.sortOrder,item.selectionScore,JSON.stringify(item.reasons),JSON.stringify(item.risks),snap.snapshotProductName,snap.snapshotSkuCode,snap.snapshotFrameColor,snap.snapshotLensColor,snap.snapshotPurchaseCostCents,snap.snapshotPackagingCostCents,snap.snapshotDomesticShippingCents,snap.snapshotRetailPriceCents,snap.snapshotWholesalePriceCents,snap.snapshotStock,snap.snapshotImagePath,snap.snapshotSkuUpdatedAt,old?.created_at??timestamp,timestamp)
      }
    })()
    return this.getScheme(id)
  }

  private mapSchemeItem(row: Row): SchemeItem {
    const currentCost = nullableNumber(row.currentPurchaseCostCents), currentStock = nullableNumber(row.currentStock), currentUpdated = row.currentSkuUpdatedAt === null ? null : String(row.currentSkuUpdatedAt)
    return {
      id:String(row.id),schemeId:String(row.schemeId),skuId:row.skuId===null?'':String(row.skuId),quantity:Number(row.quantity),role:row.role as SchemeItem['role'],locked:bool(row.locked),sortOrder:Number(row.sortOrder),selectionScore:Number(row.selectionScore),reasons:json(row.reasonsJson,[]),risks:json(row.risksJson,[]),
      snapshotProductName:String(row.snapshotProductName),snapshotSkuCode:String(row.snapshotSkuCode),snapshotFrameColor:String(row.snapshotFrameColor),snapshotLensColor:String(row.snapshotLensColor),snapshotPurchaseCostCents:Number(row.snapshotPurchaseCostCents),snapshotPackagingCostCents:Number(row.snapshotPackagingCostCents),snapshotDomesticShippingCents:Number(row.snapshotDomesticShippingCents),snapshotRetailPriceCents:Number(row.snapshotRetailPriceCents),snapshotWholesalePriceCents:Number(row.snapshotWholesalePriceCents),snapshotStock:Number(row.snapshotStock),snapshotImagePath:String(row.snapshotImagePath),snapshotSkuUpdatedAt:String(row.snapshotSkuUpdatedAt),currentPurchaseCostCents:currentCost,currentStock,currentSkuUpdatedAt:currentUpdated,isDataChanged:currentCost!==null&&(currentCost!==Number(row.snapshotPurchaseCostCents)||currentStock!==Number(row.snapshotStock)),createdAt:String(row.createdAt),updatedAt:String(row.updatedAt)
    }
  }

  private schemeTotals(items: SchemeItem[], type: string): SchemeTotals {
    const wholesale = type.includes('批发') || type.includes('铺货')
    const purchaseCostCents=items.reduce((s,i)=>s+i.snapshotPurchaseCostCents*i.quantity,0), packagingCostCents=items.reduce((s,i)=>s+i.snapshotPackagingCostCents*i.quantity,0), logisticsCostCents=items.reduce((s,i)=>s+i.snapshotDomesticShippingCents*i.quantity,0)
    const suggestedRevenueCents=items.reduce((s,i)=>s+(wholesale?i.snapshotWholesalePriceCents:i.snapshotRetailPriceCents)*i.quantity,0)
    const estimatedProfitCents=suggestedRevenueCents-purchaseCostCents-packagingCostCents-logisticsCostCents
    return { skuCount:items.length,totalQuantity:items.reduce((s,i)=>s+i.quantity,0),purchaseCostCents,packagingCostCents,logisticsCostCents,suggestedRevenueCents,estimatedProfitCents,estimatedMarginBps:suggestedRevenueCents?Math.round(estimatedProfitCents*10000/suggestedRevenueCents):0,insufficientSkuCount:items.filter((i)=>i.currentStock!==null&&i.currentStock<i.quantity).length }
  }

  getScheme(id: string): Scheme {
    const row=this.db.prepare('SELECT * FROM schemes WHERE id=?').get(id) as Row|undefined
    if(!row) throw new Error('找不到该方案。')
    const itemRows=this.db.prepare(`SELECT si.id,si.scheme_id AS schemeId,si.sku_id AS skuId,si.quantity,si.role,si.locked,si.sort_order AS sortOrder,si.selection_score AS selectionScore,si.reasons_json AS reasonsJson,si.risks_json AS risksJson,si.snapshot_product_name AS snapshotProductName,si.snapshot_sku_code AS snapshotSkuCode,si.snapshot_frame_color AS snapshotFrameColor,si.snapshot_lens_color AS snapshotLensColor,si.snapshot_purchase_cost_cents AS snapshotPurchaseCostCents,si.snapshot_packaging_cost_cents AS snapshotPackagingCostCents,si.snapshot_domestic_shipping_cents AS snapshotDomesticShippingCents,si.snapshot_retail_price_cents AS snapshotRetailPriceCents,si.snapshot_wholesale_price_cents AS snapshotWholesalePriceCents,si.snapshot_stock AS snapshotStock,si.snapshot_image_path AS snapshotImagePath,si.snapshot_sku_updated_at AS snapshotSkuUpdatedAt,s.purchase_cost_cents AS currentPurchaseCostCents,(s.stock_current+s.stock_in_transit-s.stock_reserved) AS currentStock,s.updated_at AS currentSkuUpdatedAt,si.created_at AS createdAt,si.updated_at AS updatedAt FROM scheme_items si LEFT JOIN skus s ON s.id=si.sku_id WHERE si.scheme_id=? ORDER BY si.sort_order`).all(id) as Row[]
    const items=itemRows.map((item)=>this.mapSchemeItem(item)), filters=json<SchemeFilters>(row.filters_json,defaultFilters())
    const goals={name:String(row.name),type:String(row.type),targetMarket:String(row.target_market),countryRegion:String(row.country_region),salesChannel:String(row.sales_channel),targetAudience:String(row.target_audience),useScenario:String(row.use_scenario),theme:String(row.theme),budgetLimitCents:nullableNumber(row.budget_limit_cents),targetSkuCount:Number(row.target_sku_count),targetPurchaseQuantity:Number(row.target_purchase_quantity),targetRetailMinCents:nullableNumber(row.target_retail_min_cents),targetRetailMaxCents:nullableNumber(row.target_retail_max_cents),targetWholesaleMinCents:nullableNumber(row.target_wholesale_min_cents),targetWholesaleMaxCents:nullableNumber(row.target_wholesale_max_cents),minMarginBps:nullableNumber(row.min_margin_bps),prioritizeInventory:bool(row.prioritize_inventory),excludeLowStock:bool(row.exclude_low_stock),onlyInStock:bool(row.only_in_stock),notes:String(row.notes)}
    return {id:String(row.id),goals,filters,status:row.status as Scheme['status'],description:String(row.description),riskSummary:String(row.risk_summary),items,createdAt:String(row.created_at),updatedAt:String(row.updated_at),completedAt:row.completed_at===null?null:String(row.completed_at),totals:this.schemeTotals(items,String(row.type))}
  }

  listSchemes(): Scheme[] { return (this.db.prepare('SELECT id FROM schemes ORDER BY updated_at DESC').all() as Array<{id:string}>).map((row)=>this.getScheme(row.id)) }
  duplicateScheme(id:string):Scheme { const s=this.getScheme(id); return this.saveScheme({...s,id:undefined,goals:{...s.goals,name:`${s.goals.name} 副本`},status:'draft',items:s.items.map((i)=>({...i,id:undefined}))}) }
  removeScheme(id:string):void { this.db.prepare('DELETE FROM schemes WHERE id=?').run(id) }
  refreshScheme(id:string):Scheme { const s=this.getScheme(id); return this.saveScheme({...s,items:s.items.map((i)=>({...i}))},true) }

  private mapProfitItem(row: Row): ProfitItemInput & {id:string} { return {id:String(row.id),skuId:row.sku_id===null?null:String(row.sku_id),sourceSchemeItemId:row.source_scheme_item_id===null?null:String(row.source_scheme_item_id),productName:String(row.product_name),skuCode:String(row.sku_code),quantity:Number(row.quantity),sellingPriceCents:Number(row.selling_price_cents),purchaseCostCents:Number(row.purchase_cost_cents),packagingCostCents:Number(row.packaging_cost_cents),domesticShippingCents:Number(row.domestic_shipping_cents),snapshotImagePath:String(row.snapshot_image_path)} }
  private mapScenario(row: Row): ScenarioInput & {id:string} {
    return {id:String(row.id),kind:row.kind as ScenarioInput['kind'],name:String(row.name),salesQuantity:Number(row.sales_quantity),priceAdjustmentBps:Number(row.price_adjustment_bps),discountBps:Number(row.discount_bps),shippingIncomeCents:Number(row.shipping_income_cents),otherIncomeCents:Number(row.other_income_cents),caseCostCents:Number(row.case_cost_cents),clothCostCents:Number(row.cloth_cost_cents),accessoryCostCents:Number(row.accessory_cost_cents),qualityCostCents:Number(row.quality_cost_cents),domesticTransportCents:Number(row.domestic_transport_cents),storageCostCents:Number(row.storage_cost_cents),laborCostCents:Number(row.labor_cost_cents),otherFixedCostCents:Number(row.other_fixed_cost_cents),otherUnitCostCents:Number(row.other_unit_cost_cents),platformCommissionBps:Number(row.platform_commission_bps),paymentFeeBps:Number(row.payment_fee_bps),influencerCommissionBps:Number(row.influencer_commission_bps),advertisingCostCents:Number(row.advertising_cost_cents),couponCents:Number(row.coupon_cents),campaignFeeCents:Number(row.campaign_fee_cents),otherChannelCostCents:Number(row.other_channel_cost_cents),domesticExpressCents:Number(row.domestic_express_cents),internationalFirstLegCents:Number(row.international_first_leg_cents),internationalLastLegCents:Number(row.international_last_leg_cents),customsCostCents:Number(row.customs_cost_cents),tariffCents:Number(row.tariff_cents),insuranceCents:Number(row.insurance_cents),overseasWarehouseCents:Number(row.overseas_warehouse_cents),returnRateBps:Number(row.return_rate_bps),returnHandlingCostCents:Number(row.return_handling_cost_cents),damageRateBps:Number(row.damage_rate_bps),lostRateBps:Number(row.lost_rate_bps),exchangeLossBps:Number(row.exchange_loss_bps),afterSalesBps:Number(row.after_sales_bps),exchangeRateMicros:Number(row.exchange_rate_micros),targetNetMarginBps:Number(row.target_net_margin_bps)}
  }

  getProfit(id:string):ProfitCalculation {
    const row=this.db.prepare('SELECT * FROM profit_calculations WHERE id=?').get(id) as Row|undefined
    if(!row) throw new Error('找不到该利润测算。')
    const items=(this.db.prepare('SELECT * FROM profit_items WHERE calculation_id=? ORDER BY created_at').all(id) as Row[]).map((r)=>this.mapProfitItem(r))
    const scenarios=(this.db.prepare('SELECT * FROM profit_scenarios WHERE calculation_id=? ORDER BY CASE kind WHEN \'conservative\' THEN 1 WHEN \'baseline\' THEN 2 ELSE 3 END').all(id) as Row[]).map((r)=>{const s=this.mapScenario(r);return {...s,result:calculateProfit(items,s)}})
    return {id:String(row.id),name:String(row.name),sourceType:row.source_type as ProfitCalculation['sourceType'],sourceSchemeId:row.source_scheme_id===null?null:String(row.source_scheme_id),salesMode:row.sales_mode as ProfitCalculation['salesMode'],status:row.status as ProfitCalculation['status'],currency:String(row.currency),notes:String(row.notes),items,scenarios,createdAt:String(row.created_at),updatedAt:String(row.updated_at)}
  }
  listProfits():ProfitCalculation[]{return (this.db.prepare('SELECT id FROM profit_calculations ORDER BY updated_at DESC').all() as Array<{id:string}>).map((r)=>this.getProfit(r.id))}

  saveProfit(input:ProfitCalculationInput):ProfitCalculation{
    if(!input.name.trim())throw new Error('测算名称不能为空。'); if(!input.items.length)throw new Error('至少需要一个测算 SKU。')
    for(const item of input.items){for(const [label,value] of Object.entries({数量:item.quantity,售价:item.sellingPriceCents,采购成本:item.purchaseCostCents,包装成本:item.packagingCostCents,国内运输:item.domesticShippingCents})){if(!Number.isInteger(value)||value<(label==='数量'?1:0))throw new Error(`${label}必须是有效的非负整数。`)}}
    const rateKeys:Array<keyof ScenarioInput>=['discountBps','platformCommissionBps','paymentFeeBps','influencerCommissionBps','returnRateBps','damageRateBps','lostRateBps','exchangeLossBps','afterSalesBps']
    for(const scenario of input.scenarios){if(!Number.isInteger(scenario.salesQuantity)||scenario.salesQuantity<1)throw new Error('场景销售数量必须是正整数。');for(const key of rateKeys){const value=Number(scenario[key]);if(!Number.isInteger(value)||value<0||value>10000)throw new Error(`${scenario.name}中的比例必须位于 0% 到 100% 之间。`)}if(!Number.isInteger(scenario.targetNetMarginBps)||scenario.targetNetMarginBps<0||scenario.targetNetMarginBps>10000)throw new Error('目标净利率必须位于 0% 到 100% 之间。');if(scenario.exchangeRateMicros<=0)throw new Error('汇率必须大于 0。');for(const [key,value] of Object.entries(scenario)){if((key.endsWith('Cents')||key==='exchangeRateMicros')&&(!Number.isInteger(value)||Number(value)<0))throw new Error(`${scenario.name}包含无效的金额或汇率。`)}}
    const id=input.id??randomUUID(),timestamp=now(),old=input.id?this.db.prepare('SELECT created_at FROM profit_calculations WHERE id=?').get(id) as {created_at:string}|undefined:undefined
    this.db.transaction(()=>{
      this.db.prepare(`INSERT INTO profit_calculations (id,name,source_type,source_scheme_id,sales_mode,status,currency,notes,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,source_type=excluded.source_type,source_scheme_id=excluded.source_scheme_id,sales_mode=excluded.sales_mode,status=excluded.status,currency=excluded.currency,notes=excluded.notes,updated_at=excluded.updated_at`).run(id,input.name,input.sourceType,input.sourceSchemeId,input.salesMode,input.status,input.currency,input.notes,old?.created_at??timestamp,timestamp)
      this.db.prepare('DELETE FROM profit_items WHERE calculation_id=?').run(id); this.db.prepare('DELETE FROM profit_scenarios WHERE calculation_id=?').run(id)
      const addItem=this.db.prepare('INSERT INTO profit_items (id,calculation_id,sku_id,source_scheme_item_id,product_name,sku_code,quantity,selling_price_cents,purchase_cost_cents,packaging_cost_cents,domestic_shipping_cents,snapshot_image_path,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      input.items.forEach((i)=>addItem.run(i.id??randomUUID(),id,i.skuId,i.sourceSchemeItemId,i.productName,i.skuCode,i.quantity,i.sellingPriceCents,i.purchaseCostCents,i.packagingCostCents,i.domesticShippingCents,i.snapshotImagePath,timestamp,timestamp))
      const addScenario=this.db.prepare(`INSERT INTO profit_scenarios (id,calculation_id,kind,name,sales_quantity,price_adjustment_bps,discount_bps,shipping_income_cents,other_income_cents,case_cost_cents,cloth_cost_cents,accessory_cost_cents,quality_cost_cents,domestic_transport_cents,storage_cost_cents,labor_cost_cents,other_fixed_cost_cents,other_unit_cost_cents,platform_commission_bps,payment_fee_bps,influencer_commission_bps,advertising_cost_cents,coupon_cents,campaign_fee_cents,other_channel_cost_cents,domestic_express_cents,international_first_leg_cents,international_last_leg_cents,customs_cost_cents,tariff_cents,insurance_cents,overseas_warehouse_cents,return_rate_bps,return_handling_cost_cents,damage_rate_bps,lost_rate_bps,exchange_loss_bps,after_sales_bps,exchange_rate_micros,target_net_margin_bps,result_json,created_at,updated_at) VALUES (${Array.from({length:43},()=>'?').join(',')})`)
      input.scenarios.forEach((s)=>{const result=calculateProfit(input.items,s);addScenario.run(s.id??randomUUID(),id,s.kind,s.name,s.salesQuantity,s.priceAdjustmentBps,s.discountBps,s.shippingIncomeCents,s.otherIncomeCents,s.caseCostCents,s.clothCostCents,s.accessoryCostCents,s.qualityCostCents,s.domesticTransportCents,s.storageCostCents,s.laborCostCents,s.otherFixedCostCents,s.otherUnitCostCents,s.platformCommissionBps,s.paymentFeeBps,s.influencerCommissionBps,s.advertisingCostCents,s.couponCents,s.campaignFeeCents,s.otherChannelCostCents,s.domesticExpressCents,s.internationalFirstLegCents,s.internationalLastLegCents,s.customsCostCents,s.tariffCents,s.insuranceCents,s.overseasWarehouseCents,s.returnRateBps,s.returnHandlingCostCents,s.damageRateBps,s.lostRateBps,s.exchangeLossBps,s.afterSalesBps,s.exchangeRateMicros,s.targetNetMarginBps,JSON.stringify(result),timestamp,timestamp)})
    })(); return this.getProfit(id)
  }

  createProfitFromScheme(schemeId:string):ProfitCalculation{
    const scheme=this.getScheme(schemeId),quantity=scheme.totals.totalQuantity
    const wholesale=scheme.goals.type.includes('批发')||scheme.goals.type.includes('铺货')
    return this.saveProfit({name:`${scheme.goals.name} - 利润测算`,sourceType:'scheme',sourceSchemeId:scheme.id,salesMode:wholesale?(scheme.goals.type.includes('海外')?'海外批发':'国内批发'):(scheme.goals.type.includes('海外')?'海外零售':'国内零售'),status:'draft',currency:'CNY',notes:'由方案自动带入 SKU、数量与历史成本快照。',items:scheme.items.map((i)=>({skuId:i.skuId||null,sourceSchemeItemId:i.id,productName:i.snapshotProductName,skuCode:i.snapshotSkuCode,quantity:i.quantity,sellingPriceCents:wholesale?i.snapshotWholesalePriceCents:i.snapshotRetailPriceCents,purchaseCostCents:i.snapshotPurchaseCostCents,packagingCostCents:i.snapshotPackagingCostCents,domesticShippingCents:i.snapshotDomesticShippingCents,snapshotImagePath:i.snapshotImagePath})),scenarios:[defaultScenario('conservative',quantity),defaultScenario('baseline',quantity),defaultScenario('optimistic',quantity)]})
  }
  removeProfit(id:string):void{this.db.prepare('DELETE FROM profit_calculations WHERE id=?').run(id)}

  getDashboard():DashboardData{
    const p=this.db.prepare('SELECT COUNT(*) count FROM products').get() as {count:number},s=this.db.prepare('SELECT COUNT(*) count,COALESCE(SUM(stock_current+stock_in_transit-stock_reserved),0) stock,COALESCE(SUM((stock_current+stock_in_transit-stock_reserved)*purchase_cost_cents),0) cost FROM skus').get() as {count:number;stock:number;cost:number},sc=this.db.prepare('SELECT COUNT(*) count FROM schemes').get() as {count:number},last=this.db.prepare('SELECT created_at FROM backups ORDER BY created_at DESC LIMIT 1').get() as {created_at:string}|undefined
    const products=this.listProducts(),schemes=this.listSchemes(),profits=this.listProfits(),reminders:DashboardData['reminders']=[]
    for(const product of products){for(const sku of product.skus){if(sku.availableStock<=sku.safetyStock)reminders.push({level:'warning',title:`${sku.code} 库存偏低`,detail:`可售 ${sku.availableStock}，安全库存 ${sku.safetyStock}`,target:'product',targetId:product.id});if(sku.purchaseCostCents===0)reminders.push({level:'warning',title:`${sku.code} 缺少成本`,detail:'采购成本为 0，请确认是否尚未录入。',target:'product',targetId:product.id})}if(product.completeness<80)reminders.push({level:'info',title:`${product.name} 资料完整度 ${product.completeness}%`,detail:product.completenessIssues.join('、'),target:'product',targetId:product.id})}
    for(const scheme of schemes){if(!profits.some((profit)=>profit.sourceSchemeId===scheme.id))reminders.push({level:'info',title:`${scheme.goals.name} 尚未利润测算`,detail:'可从历史方案一键进入利润计算器。',target:'scheme',targetId:scheme.id});if(scheme.totals.insufficientSkuCount)reminders.push({level:'warning',title:`${scheme.goals.name} 存在库存不足`,detail:`${scheme.totals.insufficientSkuCount} 个 SKU 低于计划数量。`,target:'scheme',targetId:scheme.id})}
    return {productCount:p.count,skuCount:s.count,totalStock:s.stock,inventoryCostCents:s.cost,schemeCount:sc.count,lastBackupAt:last?.created_at??null,recentProducts:products.slice(0,5),recentSchemes:schemes.slice(0,5),recentProfits:profits.slice(0,5),reminders:reminders.slice(0,20)}
  }

  getSettings():AppSettings & {encryptedApiKey:string}{const r=this.db.prepare('SELECT * FROM settings WHERE id=1').get() as Row;const encrypted=String(r.encrypted_api_key);return{aiEnabled:bool(r.ai_enabled),aiBaseUrl:String(r.ai_base_url),aiKeyMask:encrypted?`••••••••${String(r.api_key_suffix)}`:'未配置',aiHasKey:Boolean(encrypted),aiModel:String(r.ai_model),aiTemperature:Number(r.ai_temperature),currency:String(r.currency),autoBackup:bool(r.auto_backup),encryptedApiKey:encrypted}}
  saveSettings(input:AppSettings & {encryptedApiKey?:string;apiKeySuffix?:string}):AppSettings{const current=this.getSettings();this.db.prepare('UPDATE settings SET ai_enabled=?,ai_base_url=?,encrypted_api_key=?,api_key_suffix=?,ai_model=?,ai_temperature=?,currency=?,auto_backup=?,updated_at=? WHERE id=1').run(input.aiEnabled?1:0,input.aiBaseUrl.replace(/\/+$/,''),input.encryptedApiKey??current.encryptedApiKey,input.apiKeySuffix??current.aiKeyMask.slice(-4),input.aiModel,input.aiTemperature,input.currency,input.autoBackup?1:0,now());const{encryptedApiKey:_,...publicSettings}=this.getSettings();return publicSettings}
  addBackup(record:BackupRecord):void{this.db.prepare('INSERT INTO backups (id,path,reason,file_size,created_at) VALUES (?,?,?,?,?)').run(record.id,record.path,record.reason,record.fileSize,record.createdAt)}
  listBackups():BackupRecord[]{return (this.db.prepare('SELECT id,path,reason,file_size AS fileSize,created_at AS createdAt FROM backups ORDER BY created_at DESC').all() as Row[]) as unknown as BackupRecord[]}

  importRows(rows:Array<Record<string,string>>,mapping:Record<string,string>):ImportResult{
    const failures:ImportResult['failures']=[],prepared:Array<{row:number;key:string;product:Omit<ProductInput,'skus'>;sku:SkuInput}>=[],seenCodes=new Set<string>()
    const value=(row:Record<string,string>,field:string)=>{const header=Object.keys(mapping).find((h)=>mapping[h]===field);return header?row[header]?.trim()??'':''}
    rows.forEach((row,index)=>{const rowNumber=index+2;try{
      const name=value(row,'productName'),code=value(row,'skuCode');if(!name)throw new Error('商品名称不能为空');if(!code)throw new Error('SKU 编码不能为空');if(seenCodes.has(code))throw new Error(`CSV 内存在重复 SKU 编码：${code}`);seenCodes.add(code)
      const n=(field:string,multiplier=1)=>{const raw=value(row,field);if(!raw)return 0;const parsed=Number(raw);if(!Number.isFinite(parsed)||parsed<0)throw new Error(`${field} 必须为非负数字`);return Math.round(parsed*multiplier)}
      const internalSku=value(row,'internalSku'),product:Omit<ProductInput,'skus'>={name,shortName:value(row,'shortName'),category:value(row,'category')||'眼镜',status:'active',brand:value(row,'brand'),supplierId:null,supplierSku:value(row,'supplierSku'),internalSku,glassesType:value(row,'glassesType')||'其他',frameType:value(row,'frameType'),frameShape:value(row,'frameShape'),frameMaterial:value(row,'frameMaterial'),lensMaterial:value(row,'lensMaterial'),lensFunction:value(row,'lensFunction'),styleTags:value(row,'styleTags').split(/[|、]/).filter(Boolean),audienceTags:value(row,'audienceTags').split(/[|、]/).filter(Boolean),gender:value(row,'gender'),ageGroup:value(row,'ageGroup'),faceShapeTags:[],sceneTags:value(row,'sceneTags').split(/[|、]/).filter(Boolean),description:value(row,'description'),notes:`CSV 导入，起始行 ${rowNumber}`,frameWidthMm:n('frameWidthMm')||null,lensWidthMm:n('lensWidthMm')||null,lensHeightMm:n('lensHeightMm')||null,bridgeWidthMm:n('bridgeWidthMm')||null,templeLengthMm:n('templeLengthMm')||null,weightG:n('weightG')||null,primaryImagePath:''}
      const sku:SkuInput={code,frameColor:value(row,'frameColor'),lensColor:value(row,'lensColor'),lensFunction:value(row,'skuLensFunction'),barcode:value(row,'barcode'),stockCurrent:n('stockCurrent'),safetyStock:n('safetyStock'),stockInTransit:n('stockInTransit'),stockReserved:0,purchaseCostCents:n('purchaseCostYuan',100),packagingCostCents:n('packagingCostYuan',100),domesticShippingCents:n('domesticShippingYuan',100),suggestedRetailPriceCents:n('retailPriceYuan',100),suggestedWholesalePriceCents:n('wholesalePriceYuan',100),minimumPriceCents:n('minimumPriceYuan',100),moq:Math.max(1,n('moq')),restockDays:n('restockDays'),status:'active',imagePath:'',notes:''}
      prepared.push({row:rowNumber,key:internalSku?`internal:${internalSku}`:`name:${name}`,product,sku})
    }catch(error){failures.push({row:rowNumber,reason:error instanceof Error?error.message:String(error)})}})
    const groups=new Map<string,typeof prepared>();for(const item of prepared){const group=groups.get(item.key)??[];group.push(item);groups.set(item.key,group)}
    let successCount=0
    for(const group of groups.values()){try{this.saveProduct({...group[0].product,skus:group.map((item)=>item.sku)});successCount+=group.length}catch(error){const reason=error instanceof Error?error.message:String(error);group.forEach((item)=>failures.push({row:item.row,reason}))}}
    return{successCount,failureCount:failures.length,failures:failures.sort((a,b)=>a.row-b.row)}
  }

  private ensureSampleData():void{
    const count=(this.db.prepare('SELECT COUNT(*) count FROM products').get() as {count:number}).count;if(count>0)return
    const supplier=this.saveSupplier({name:'测试供应商（示例）',contactName:'示例联系人',notes:'仅用于开发测试，可一键删除示例商品。'})
    const samples=[
      ['黑色方框光学镜','光学镜框','方框','TR90','简约|校园','学生|通勤','校园|通勤'],['金属细框眼镜','光学镜框','椭圆','金属','轻盈|知性','职场|女性','办公|通勤'],['透明框眼镜','平光镜','方框','板材','清透|潮流','年轻人|学生','日常|校园'],['复古圆框眼镜','光学镜框','圆框','金属','复古|文艺','年轻人|中性','日常|拍照'],['大框显脸小眼镜','光学镜框','大框','板材','显脸小|时尚','女性|年轻人','日常|通勤'],['防蓝光眼镜','防蓝光眼镜','方框','TR90','实用|简约','学生|办公','网课|办公'],['儿童眼镜','儿童眼镜','圆角方框','TR90','活力|轻量','儿童','学习|户外'],['户外太阳镜','太阳镜','飞行员','金属','户外|经典','成人|中性','旅行|驾驶'],['运动太阳镜','运动眼镜','包裹式','PC','运动|机能','运动人群','骑行|跑步'],['复古茶色太阳镜','太阳镜','圆框','板材','复古|度假','年轻人|女性','旅行|拍照']
    ] as const
    samples.forEach((x,index)=>{const [name,type,shape,material,styles,audiences,scenes]=x;const base=`TEST-${String(index+1).padStart(2,'0')}`;this.saveProduct({name:`${name}（测试数据）`,shortName:name,category:'眼镜',status:'active',brand:'余光里测试品牌',supplierId:supplier.id,supplierSku:`SUP-${base}`,internalSku:base,glassesType:type,frameType:'全框',frameShape:shape,frameMaterial:material,lensMaterial:'树脂',lensFunction:type.includes('太阳')||type.includes('运动')?'UV400':'基础防护',styleTags:styles.split('|'),audienceTags:audiences.split('|'),gender:'中性',ageGroup:type==='儿童眼镜'?'6-12岁':'18-35岁',faceShapeTags:['圆脸','鹅蛋脸'],sceneTags:scenes.split('|'),description:'这是开发环境虚拟示例商品，不代表真实库存或价格。',notes:'测试数据，可在数据导入导出页一键删除。',frameWidthMm:140+index,lensWidthMm:50,lensHeightMm:42,bridgeWidthMm:18,templeLengthMm:145,weightG:22+index,primaryImagePath:'',isSample:true,skus:[0,1].map((variant):SkuInput=>({code:`${base}-${variant+1}`,frameColor:variant===0?(index===2?'透明':'黑色'):(index===9?'茶色':'玳瑁色'),lensColor:type.includes('太阳')||type.includes('运动')?(variant===0?'灰色':'茶色'):'透明',lensFunction:type.includes('太阳')||type.includes('运动')?'UV400 防晒':'可配光学镜片',barcode:`690000${index}${variant}`,stockCurrent:20+index*3+variant*7,safetyStock:8,stockInTransit:variant?10:0,stockReserved:0,purchaseCostCents:1500+index*180+variant*150,packagingCostCents:250,domesticShippingCents:180,suggestedRetailPriceCents:7900+index*900+variant*1000,suggestedWholesalePriceCents:3900+index*500+variant*500,minimumPriceCents:3500+index*400,moq:1,restockDays:7+index*2,status:'active',imagePath:'',notes:'测试 SKU',isSample:true}))})})
  }
}
