export type Id = string
export type ProductStatus = 'active' | 'disabled' | 'draft'
export type SkuStatus = 'active' | 'disabled' | 'out_of_stock'
export type SchemeStatus = 'draft' | 'completed'
export type SchemeRole = '主推款' | '引流款' | '利润款' | '形象款' | '补充款' | '测试款' | '清库存款'
export type SalesMode = '国内零售' | '国内批发' | '海外零售' | '海外批发'
export type ScenarioKind = 'conservative' | 'baseline' | 'optimistic'

export interface Supplier {
  id: Id
  name: string
  contactName: string
  phone: string
  email: string
  notes: string
  createdAt: string
  updatedAt: string
}

export interface SkuInput {
  id?: Id
  code: string
  frameColor: string
  lensColor: string
  lensFunction: string
  barcode: string
  stockCurrent: number
  safetyStock: number
  stockInTransit: number
  stockReserved: number
  purchaseCostCents: number
  packagingCostCents: number
  domesticShippingCents: number
  suggestedRetailPriceCents: number
  suggestedWholesalePriceCents: number
  minimumPriceCents: number
  moq: number
  restockDays: number
  status: SkuStatus
  imagePath: string
  notes: string
  isSample?: boolean
}

export interface Sku extends Required<SkuInput> {
  productId: Id
  productName: string
  productStatus: ProductStatus
  glassesType: string
  frameShape: string
  frameMaterial: string
  styleTags: string[]
  audienceTags: string[]
  sceneTags: string[]
  supplierId: Id | null
  supplierName: string
  availableStock: number
  createdAt: string
  updatedAt: string
}

export interface ProductInput {
  id?: Id
  name: string
  shortName: string
  category: string
  status: ProductStatus
  brand: string
  supplierId: Id | null
  supplierSku: string
  internalSku: string
  glassesType: string
  frameType: string
  frameShape: string
  frameMaterial: string
  lensMaterial: string
  lensFunction: string
  styleTags: string[]
  audienceTags: string[]
  gender: string
  ageGroup: string
  faceShapeTags: string[]
  sceneTags: string[]
  description: string
  notes: string
  frameWidthMm: number | null
  lensWidthMm: number | null
  lensHeightMm: number | null
  bridgeWidthMm: number | null
  templeLengthMm: number | null
  weightG: number | null
  primaryImagePath: string
  isSample?: boolean
  skus: SkuInput[]
}

export interface Product extends Omit<Required<ProductInput>, 'supplierId'> {
  supplierId: Id | null
  supplierName: string
  completeness: number
  completenessIssues: string[]
  totalStock: number
  skuCount: number
  minCostCents: number
  maxCostCents: number
  minRetailCents: number
  maxRetailCents: number
  createdAt: string
  updatedAt: string
  skus: Sku[]
}

export interface ProductFilters {
  search?: string
  glassesType?: string
  style?: string
  audience?: string
  inventory?: 'low' | 'in_stock' | 'out'
  supplierId?: string
  status?: ProductStatus | ''
  sort?: 'created_desc' | 'stock_asc' | 'stock_desc' | 'cost_asc' | 'cost_desc'
}

export interface SchemeGoals {
  name: string
  type: string
  targetMarket: string
  countryRegion: string
  salesChannel: string
  targetAudience: string
  useScenario: string
  theme: string
  budgetLimitCents: number | null
  targetSkuCount: number
  targetPurchaseQuantity: number
  targetRetailMinCents: number | null
  targetRetailMaxCents: number | null
  targetWholesaleMinCents: number | null
  targetWholesaleMaxCents: number | null
  minMarginBps: number | null
  prioritizeInventory: boolean
  excludeLowStock: boolean
  onlyInStock: boolean
  notes: string
}

export interface SchemeFilters {
  glassesTypes: string[]
  frameShapes: string[]
  frameMaterials: string[]
  frameColors: string[]
  lensColors: string[]
  lensFunctions: string[]
  styles: string[]
  audiences: string[]
  scenes: string[]
  supplierIds: string[]
  minCostCents: number | null
  maxCostCents: number | null
  minRetailCents: number | null
  maxRetailCents: number | null
  minStock: number | null
  maxRestockDays: number | null
  productStatus: ProductStatus | ''
}

export interface SchemeItemInput {
  id?: Id
  skuId: Id
  quantity: number
  role: SchemeRole
  locked: boolean
  sortOrder: number
  selectionScore: number
  reasons: string[]
  risks: string[]
}

export interface SchemeItem extends Required<SchemeItemInput> {
  schemeId: Id
  snapshotProductName: string
  snapshotSkuCode: string
  snapshotFrameColor: string
  snapshotLensColor: string
  snapshotPurchaseCostCents: number
  snapshotPackagingCostCents: number
  snapshotDomesticShippingCents: number
  snapshotRetailPriceCents: number
  snapshotWholesalePriceCents: number
  snapshotStock: number
  snapshotImagePath: string
  snapshotSkuUpdatedAt: string
  currentPurchaseCostCents: number | null
  currentStock: number | null
  currentSkuUpdatedAt: string | null
  isDataChanged: boolean
  createdAt: string
  updatedAt: string
}

export interface SchemeInput {
  id?: Id
  goals: SchemeGoals
  filters: SchemeFilters
  status: SchemeStatus
  description: string
  riskSummary: string
  items: SchemeItemInput[]
}

export interface Scheme extends SchemeInput {
  id: Id
  items: SchemeItem[]
  createdAt: string
  updatedAt: string
  completedAt: string | null
  totals: SchemeTotals
}

export interface SchemeTotals {
  skuCount: number
  totalQuantity: number
  purchaseCostCents: number
  packagingCostCents: number
  logisticsCostCents: number
  suggestedRevenueCents: number
  estimatedProfitCents: number
  estimatedMarginBps: number
  insufficientSkuCount: number
}

export interface CandidateGenerationInput {
  goals: SchemeGoals
  filters: SchemeFilters
  lockedItems: SchemeItemInput[]
}

export interface ScenarioInput {
  id?: Id
  kind: ScenarioKind
  name: string
  salesQuantity: number
  priceAdjustmentBps: number
  discountBps: number
  shippingIncomeCents: number
  otherIncomeCents: number
  caseCostCents: number
  clothCostCents: number
  accessoryCostCents: number
  qualityCostCents: number
  domesticTransportCents: number
  storageCostCents: number
  laborCostCents: number
  otherFixedCostCents: number
  otherUnitCostCents: number
  platformCommissionBps: number
  paymentFeeBps: number
  influencerCommissionBps: number
  advertisingCostCents: number
  couponCents: number
  campaignFeeCents: number
  otherChannelCostCents: number
  domesticExpressCents: number
  internationalFirstLegCents: number
  internationalLastLegCents: number
  customsCostCents: number
  tariffCents: number
  insuranceCents: number
  overseasWarehouseCents: number
  returnRateBps: number
  returnHandlingCostCents: number
  damageRateBps: number
  lostRateBps: number
  exchangeLossBps: number
  afterSalesBps: number
  exchangeRateMicros: number
  targetNetMarginBps: number
}

export interface ProfitItemInput {
  id?: Id
  skuId: Id | null
  sourceSchemeItemId: Id | null
  productName: string
  skuCode: string
  quantity: number
  sellingPriceCents: number
  purchaseCostCents: number
  packagingCostCents: number
  domesticShippingCents: number
  snapshotImagePath: string
}

export interface ProfitCalculationInput {
  id?: Id
  name: string
  sourceType: 'single_sku' | 'multi_sku' | 'scheme'
  sourceSchemeId: Id | null
  salesMode: SalesMode
  status: 'draft' | 'completed'
  currency: string
  notes: string
  items: ProfitItemInput[]
  scenarios: ScenarioInput[]
}

export interface ProfitCalculation extends ProfitCalculationInput {
  id: Id
  items: Array<ProfitItemInput & { id: Id }>
  scenarios: Array<ScenarioInput & { id: Id; result: ProfitResult }>
  createdAt: string
  updatedAt: string
}

export interface ProfitResult {
  productCostCents: number
  packagingCostCents: number
  logisticsCostCents: number
  channelCostCents: number
  advertisingCostCents: number
  riskCostCents: number
  totalRevenueCents: number
  grossProfitCents: number
  grossMarginBps: number
  netProfitCents: number
  netMarginBps: number
  unitProfitCents: number
  breakEvenUnitPriceCents: number | null
  breakEvenQuantity: number | null
  maxAdvertisingCostCents: number
  minimumSuggestedPriceCents: number | null
  inventoryCapitalCents: number
  targetPriceCents: number | null
  targetPriceGapCents: number | null
  maxAffordableCostCents: number | null
  minimumQuantityForTarget: number | null
  warnings: string[]
}

export interface DashboardData {
  productCount: number
  skuCount: number
  totalStock: number
  inventoryCostCents: number
  schemeCount: number
  lastBackupAt: string | null
  recentProducts: Product[]
  recentSchemes: Scheme[]
  recentProfits: ProfitCalculation[]
  reminders: Array<{ level: 'warning' | 'info'; title: string; detail: string; target: string; targetId: string }>
}

export interface ImportPreview {
  token: string
  headers: string[]
  rows: Array<Record<string, string>>
  totalRows: number
  suggestedMapping: Record<string, string>
}

export interface ImportResult {
  successCount: number
  failureCount: number
  failures: Array<{ row: number; reason: string }>
}

export interface BackupRecord {
  id: Id
  path: string
  reason: string
  fileSize: number
  createdAt: string
}

export interface AppSettings {
  aiEnabled: boolean
  aiBaseUrl: string
  aiKeyMask: string
  aiHasKey: boolean
  aiModel: string
  aiTemperature: number
  currency: string
  autoBackup: boolean
}

export interface AppSnapshot {
  version: string
  databasePath: string
  dataDirectory: string
  encryptionAvailable: boolean
}

export interface DesktopApi {
  app: { snapshot(): Promise<AppSnapshot> }
  dashboard: { get(): Promise<DashboardData> }
  products: {
    list(filters?: ProductFilters): Promise<Product[]>
    get(id: Id): Promise<Product>
    save(input: ProductInput): Promise<Product>
    duplicate(id: Id): Promise<Product>
    remove(id: Id): Promise<void>
    setStatus(ids: Id[], status: ProductStatus): Promise<void>
    removeSamples(): Promise<number>
    listSkus(filters?: ProductFilters): Promise<Sku[]>
  }
  suppliers: { list(): Promise<Supplier[]>; save(input: Partial<Supplier> & { name: string }): Promise<Supplier> }
  schemes: {
    list(): Promise<Scheme[]>
    get(id: Id): Promise<Scheme>
    generate(input: CandidateGenerationInput): Promise<SchemeItemInput[]>
    save(input: SchemeInput): Promise<Scheme>
    duplicate(id: Id): Promise<Scheme>
    remove(id: Id): Promise<void>
    refresh(id: Id): Promise<Scheme>
    export(id: Id, format: 'csv' | 'json' | 'pdf'): Promise<{ canceled: boolean; filePath?: string }>
  }
  profits: {
    list(): Promise<ProfitCalculation[]>
    get(id: Id): Promise<ProfitCalculation>
    createFromScheme(schemeId: Id): Promise<ProfitCalculation>
    save(input: ProfitCalculationInput): Promise<ProfitCalculation>
    remove(id: Id): Promise<void>
  }
  data: {
    previewImport(): Promise<ImportPreview | null>
    commitImport(token: string, mapping: Record<string, string>): Promise<ImportResult>
    exportProducts(scope: 'all' | 'filtered', filters: ProductFilters, format: 'csv' | 'json', includeCosts: boolean): Promise<{ canceled: boolean; filePath?: string }>
  }
  backup: {
    create(): Promise<BackupRecord | null>
    restore(): Promise<{ canceled: boolean; restored?: boolean }>
    list(): Promise<BackupRecord[]>
  }
  settings: {
    get(): Promise<AppSettings>
    save(input: AppSettings & { apiKey?: string }): Promise<AppSettings>
    test(): Promise<{ success: boolean; message: string }>
    aiSchemeSummary(schemeId: Id): Promise<{ source: 'ai' | 'rules'; text: string }>
  }
  files: {
    pickImage(): Promise<{ path: string; dataUrl: string } | null>
    imageData(path: string): Promise<string | null>
  }
}

export const GLASSES_TYPES = ['光学镜框', '平光镜', '防蓝光眼镜', '太阳镜', '老花镜', '儿童眼镜', '运动眼镜', '其他'] as const
export const SCHEME_TYPES = ['国内零售方案', '国内批发方案', '海外批发方案', '海外铺货方案', '活动方案', '开学季方案', '主题产品方案', '自定义方案'] as const
export const SCHEME_ROLES: SchemeRole[] = ['主推款', '引流款', '利润款', '形象款', '补充款', '测试款', '清库存款']
