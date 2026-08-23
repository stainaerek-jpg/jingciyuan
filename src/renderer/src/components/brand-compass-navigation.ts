import type { BrandOsCoreSection } from '../../../shared/brand-os-types'

export type CompassDomainId = 'principle' | 'identity' | 'visual' | 'language' | 'product' | 'world' | 'campaign' | 'ecommerce' | 'governance'
export type CompassDocumentRole = 'entry' | 'standard' | 'supplement' | 'projection'

export interface CompassSectionItem {
  section: BrandOsCoreSection
  role: CompassDocumentRole
  roleLabel: string
}

export interface CompassDomain {
  id: CompassDomainId
  label: string
  shortLabel: string
  items: CompassSectionItem[]
}

const DOMAIN_DEFINITIONS: Array<Omit<CompassDomain, 'items'>> = [
  { id: 'principle', label: '00 品牌原则', shortLabel: '品牌原则' },
  { id: 'identity', label: '01 品牌身份', shortLabel: '品牌身份' },
  { id: 'visual', label: '02 视觉系统', shortLabel: '视觉系统' },
  { id: 'language', label: '03 品牌语言', shortLabel: '品牌语言' },
  { id: 'product', label: '04 产品系统', shortLabel: '产品系统' },
  { id: 'world', label: '05 世界观', shortLabel: '世界观' },
  { id: 'campaign', label: '06 企划系统', shortLabel: '企划系统' },
  { id: 'ecommerce', label: '07 电商系统', shortLabel: '电商系统' },
  { id: 'governance', label: '治理与信息边界', shortLabel: '治理资料' }
]

const ROLE_ORDER: Record<CompassDocumentRole, number> = { entry: 0, standard: 1, supplement: 2, projection: 3 }
const ROLE_LABELS: Record<CompassDocumentRole, string> = { entry: '模块入口', standard: '正式标准', supplement: '补充资料', projection: '只读投影' }

function normalizedPath(path: string): string {
  return path.replaceAll('\\', '/').replace(/^\.\//, '')
}

export function compassDomainFor(section: BrandOsCoreSection): CompassDomainId {
  const path = normalizedPath(section.path).toLowerCase()
  if (path.startsWith('00_brand_principle/') || path.endsWith('/brand_philosophy.md') || path === '00_brand_core/brand_philosophy.md') return 'principle'
  if (path.startsWith('01_brand_identity/') || path === '00_brand_core/brand_identity.md') return 'identity'
  if (path.startsWith('02_visual_system/') || path.includes('/visual_expression/02_brand_identity/')) return 'visual'
  if (path.startsWith('03_brand_language/') || path === '00_brand_core/culture_language.md' || path.includes('/visual_expression/01_brand_core/')) return 'language'
  if (path.startsWith('04_product_system/') || path === '00_brand_core/product_principles.md') return 'product'
  if (path.startsWith('05_world_building/')) return 'world'
  if (path.startsWith('06_campaign_system/') || path.includes('/visual_expression/03_campaign_system/') || path.startsWith('03_campaigns/')) return 'campaign'
  if (path.startsWith('07_ecommerce_system/')) return 'ecommerce'
  return 'governance'
}

export function compassRoleFor(section: BrandOsCoreSection): CompassDocumentRole {
  const path = normalizedPath(section.path).toLowerCase()
  if (!section.proposalAllowed || section.priority === 'P3') return 'projection'
  if (path.endsWith('/readme.md') || path === 'readme.md') return 'entry'
  if (/^(?:00_brand_principle|01_brand_identity|02_visual_system|03_brand_language|04_product_system|05_world_building|06_campaign_system|07_ecommerce_system)\//.test(path)) return 'standard'
  if (path === '00_brand_core/brand_system_principles.md' || path === '00_brand_core/information_boundary_principles.md' || path === '00_brand_core/brand_redlines.md') return 'standard'
  return 'supplement'
}

export function buildCompassDomains(sections: BrandOsCoreSection[]): CompassDomain[] {
  const originalOrder = new Map(sections.map((section, index) => [section.id, index]))
  const byDomain = new Map<CompassDomainId, CompassSectionItem[]>()
  for (const section of sections) {
    const role = compassRoleFor(section)
    const domain = compassDomainFor(section)
    const items = byDomain.get(domain) ?? []
    items.push({ section, role, roleLabel: ROLE_LABELS[role] })
    byDomain.set(domain, items)
  }
  return DOMAIN_DEFINITIONS.map((domain) => ({
    ...domain,
    items: (byDomain.get(domain.id) ?? []).sort((left, right) => ROLE_ORDER[left.role] - ROLE_ORDER[right.role] || (originalOrder.get(left.section.id) ?? 0) - (originalOrder.get(right.section.id) ?? 0))
  })).filter((domain) => domain.items.length > 0)
}

function resolveRelativePath(currentPath: string, href: string): string | undefined {
  const cleanHref = href.split(/[?#]/, 1)[0]?.trim()
  if (!cleanHref || /^(?:[a-z]+:|#|\/)/i.test(cleanHref)) return undefined
  let decoded = cleanHref
  try { decoded = decodeURIComponent(cleanHref) } catch { /* Keep malformed URLs inert. */ }
  const parts = [...normalizedPath(currentPath).split('/').slice(0, -1), ...normalizedPath(decoded).split('/')]
  const resolved: string[] = []
  for (const part of parts) {
    if (!part || part === '.') continue
    if (part === '..') { resolved.pop(); continue }
    resolved.push(part)
  }
  return resolved.join('/')
}

export function resolveCompassSectionLink(currentPath: string, href: string | undefined, sections: BrandOsCoreSection[]): BrandOsCoreSection | undefined {
  if (!href) return undefined
  const targetPath = resolveRelativePath(currentPath, href)?.toLowerCase()
  if (!targetPath) return undefined
  return sections.find((section) => normalizedPath(section.path).toLowerCase() === targetPath)
}
