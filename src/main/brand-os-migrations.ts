export const BRAND_OS_V02_APPROVAL_DECISION_ID = 'decision-20260809-brand-os-v02-approved'
export const BRAND_OS_V021_REFINEMENT_DECISION_ID = 'decision-20260810-brand-os-v021-refinement'
export const BRAND_OS_V022_INFORMATION_BOUNDARY_DECISION_ID = 'decision-20260810-brand-os-v022-information-boundary'
export const BRAND_OS_V022_CLASSIFICATION_AUTHORIZATION_DECISION_ID = 'decision-20260810-classification-is-not-authorization'
export const BRAND_OS_ARCHITECTURE_V1_DECISION_ID = 'decision-20260813-brand-os-architecture-v1'

export interface BrandOsManifestV02 {
  brand: string
  system_version: string
  architecture_version?: string
  updated_at?: string
  current_stage?: string
  top_priority?: string
  active_campaigns?: string[]
  always_load: string[]
  routes: Record<string, string[]>
  dynamic_routes?: Record<string, { entity_kind: string; statuses: string[]; selection: string }>
  priority_order: string[]
}

export function migrateBrandOsManifestToV02(raw: unknown, updatedAt: string): BrandOsManifestV02 {
  if (!raw || typeof raw !== 'object') throw new Error('context_manifest.json 不是有效对象。')
  const source = raw as Partial<BrandOsManifestV02>
  if (!Array.isArray(source.always_load) || !source.routes || typeof source.routes !== 'object' || !Array.isArray(source.priority_order)) {
    throw new Error('context_manifest.json 缺少 V0.1 必需字段，不能自动迁移。')
  }
  if (source.system_version !== '0.1' && source.system_version !== '0.2') {
    throw new Error(`不支持从 Brand OS ${source.system_version ?? '未知版本'} 自动迁移。`)
  }
  return {
    ...source,
    brand: source.brand ?? '余光里',
    system_version: '0.2',
    updated_at: updatedAt,
    always_load: [...new Set(source.always_load)],
    routes: Object.fromEntries(Object.entries(source.routes).map(([key, paths]) => [key, [...new Set(paths)]])),
    dynamic_routes: {
      ...(source.dynamic_routes ?? {}),
      campaign: { entity_kind: 'campaign', statuses: ['active'], selection: 'explicit_or_active' }
    },
    priority_order: [...new Set(source.priority_order)]
  }
}

export function migrateBrandOsManifestToV021(raw: unknown, updatedAt: string): BrandOsManifestV02 {
  const v02 = migrateBrandOsManifestToV02(raw, updatedAt)
  const systemPrinciple = '00_BRAND_CORE/brand_system_principles.md'
  return {
    ...v02,
    system_version: '0.2.1',
    updated_at: updatedAt,
    routes: {
      ...v02.routes,
      brand_strategy: [...new Set([...(v02.routes.brand_strategy ?? []), systemPrinciple])]
    }
  }
}

export function migrateBrandOsManifestToV022(raw: unknown, updatedAt: string): BrandOsManifestV02 {
  if (!raw || typeof raw !== 'object') throw new Error('context_manifest.json 不是有效对象。')
  const source = raw as Partial<BrandOsManifestV02>
  const v021 = source.system_version === '0.2.1'
    ? source as BrandOsManifestV02
    : migrateBrandOsManifestToV021(raw, updatedAt)
  if (!Array.isArray(v021.always_load) || !v021.routes || !Array.isArray(v021.priority_order)) {
    throw new Error('context_manifest.json 缺少 V0.2.1 必需字段，不能自动迁移。')
  }
  const boundaryPrinciple = '00_BRAND_CORE/information_boundary_principles.md'
  return {
    ...v021,
    system_version: '0.2.2',
    updated_at: updatedAt,
    routes: {
      ...v021.routes,
      brand_strategy: [...new Set([...(v021.routes.brand_strategy ?? []), boundaryPrinciple])]
    }
  }
}

export function migrateBrandOsManifestToV023(raw: unknown, updatedAt: string): BrandOsManifestV02 {
  if (!raw || typeof raw !== 'object') throw new Error('context_manifest.json 不是有效对象。')
  const source = raw as Partial<BrandOsManifestV02>
  const v022 = source.system_version === '0.2.2'
    ? source as BrandOsManifestV02
    : migrateBrandOsManifestToV022(raw, updatedAt)
  if (!Array.isArray(v022.always_load) || !v022.routes || !Array.isArray(v022.priority_order)) {
    throw new Error('context_manifest.json 缺少 V0.2.2 必需字段，不能自动迁移。')
  }
  const language = '00_BRAND_CORE/visual_expression/01_brand_core/brand_language_system_v1.md'
  const logo = '00_BRAND_CORE/visual_expression/02_brand_identity/logo_system_v1.md'
  const typography = '00_BRAND_CORE/visual_expression/02_brand_identity/typography_system_v1.md'
  const color = '00_BRAND_CORE/visual_expression/02_brand_identity/color_system_v1.md'
  const campaignFramework = '00_BRAND_CORE/visual_expression/03_campaign_system/campaign_visual_system_v1.md'
  return {
    ...v022,
    system_version: '0.2.3',
    updated_at: updatedAt,
    routes: {
      ...v022.routes,
      brand_strategy: [...new Set([...(v022.routes.brand_strategy ?? []), language])],
      campaign: [...new Set([...(v022.routes.campaign ?? []), language, typography, color, campaignFramework])],
      visual: [...new Set([language, logo, typography, color, campaignFramework, ...(v022.routes.visual ?? []).filter((path) => path !== '04_BRAND_ASSETS/visual/current_palette.md')])]
    },
    dynamic_routes: {
      ...(v022.dynamic_routes ?? {}),
      campaign: { entity_kind: 'campaign', statuses: ['active'], selection: 'explicit_or_active' },
      visual: { entity_kind: 'campaign', statuses: ['active'], selection: 'explicit_or_active' }
    }
  }
}

export function migrateBrandOsManifestToV030(raw: unknown, updatedAt: string): BrandOsManifestV02 {
  if (!raw || typeof raw !== 'object') throw new Error('context_manifest.json 不是有效对象。')
  const source = raw as Partial<BrandOsManifestV02>
  const v023 = source.system_version === '0.2.3'
    ? source as BrandOsManifestV02
    : migrateBrandOsManifestToV023(raw, updatedAt)
  if (!Array.isArray(v023.always_load) || !v023.routes || !Array.isArray(v023.priority_order)) {
    throw new Error('context_manifest.json 缺少 V0.2.3 必需字段，不能自动迁移。')
  }

  const bootFiles = [
    'README.md',
    'AI/architecture_contract.json',
    '00_Brand_Principle/Brand Philosophy V1.0.md',
    '01_Brand_Identity/README.md',
    '02_Visual_System/README.md',
    '03_Brand_Language/Brand Language V0.3.md',
    '04_Product_System/Product Language V0.3.md',
    '05_World_Building/World Building Principle V1.0.md',
    '06_Campaign_System/README.md',
    '07_Ecommerce_System/Language Architecture V1.0.md',
    '01_CURRENT_STATE/current_stage.md',
    '01_CURRENT_STATE/current_priorities.md',
    'AI/model_rules.md'
  ]
  const worldBalance = '05_World_Building/Reality Fantasy Balance V1.0.md'
  const productPage = '07_Ecommerce_System/Product Page Architecture V1.0.md'
  const evidence = '07_Ecommerce_System/Evidence Layer V1.0.md'

  return {
    ...v023,
    system_version: '0.3.0',
    architecture_version: '1.0.0',
    updated_at: updatedAt,
    always_load: [...new Set([...bootFiles, ...v023.always_load.filter((path) => !bootFiles.includes(path))])],
    routes: {
      ...v023.routes,
      brand_strategy: [...new Set([...(v023.routes.brand_strategy ?? []), worldBalance])],
      product: [...new Set([...(v023.routes.product ?? []), productPage, evidence])],
      character: [...new Set([...(v023.routes.character ?? []), worldBalance])],
      visual: [...new Set([...(v023.routes.visual ?? []), worldBalance])],
      world_building: ['00_BRAND_CORE/culture_language.md', '04_BRAND_ASSETS/characters/momo.md', worldBalance],
      ecommerce: [
        '00_BRAND_CORE/product_principles.md',
        '02_PRODUCTS/product_system.md',
        '07_Ecommerce_System/Shelf Language V1.0.md',
        '07_Ecommerce_System/Conversion Language V1.0.md',
        evidence,
        productPage
      ]
    }
  }
}
