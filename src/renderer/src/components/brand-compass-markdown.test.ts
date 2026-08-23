import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { BrandOsCoreSection } from '../../../shared/brand-os-types'
import { MarkdownDocument } from './BrandCompassPage'

function section(id: string, path: string, title: string): BrandOsCoreSection {
  return { id, path, title, breadcrumb: ['Brand OS Architecture V1', 'Test'], priority: 'P1', proposalAllowed: true, content: '', hash: id, locked: true }
}

describe('Brand Compass Markdown reader', () => {
  it('renders document structure and turns indexed relative links into in-app navigation', () => {
    const current = section('current', '03_Brand_Language/README.md', '语言入口')
    const target = section('target', '03_Brand_Language/Brand Language V0.3.md', '品牌语言')
    const html = renderToStaticMarkup(createElement(MarkdownDocument, {
      content: '# 标题\n\n- 列表项\n\n| 列 | 值 |\n| --- | --- |\n| A | B |\n\n`code`\n\n[打开语言标准](./Brand%20Language%20V0.3.md)',
      currentPath: current.path,
      sections: [current, target],
      onNavigate: vi.fn()
    }))
    expect(html).toContain('<h1>标题</h1>')
    expect(html).toContain('<li>列表项</li>')
    expect(html).toContain('<table>')
    expect(html).toContain('<code>code</code>')
    expect(html).toContain('<button type="button" class="brand-markdown-link"')
    expect(html).toContain('打开语言标准</button>')
  })

  it('keeps raw HTML inert and does not navigate unknown links', () => {
    const current = section('current', '07_Ecommerce_System/README.md', '电商入口')
    const html = renderToStaticMarkup(createElement(MarkdownDocument, {
      content: '<script>window.compromised = true</script>\n\n[未知资料](../private.md)',
      currentPath: current.path,
      sections: [current],
      onNavigate: vi.fn()
    }))
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;window.compromised = true&lt;/script&gt;')
    expect(html).toContain('brand-markdown-link is-inert')
    expect(html).not.toContain('<a ')
  })

  it('renders local Markdown images through the protected Brand OS preview channel', () => {
    const current = section('current', '00_BRAND_CORE/visual_expression/02_brand_identity/logo_system_v1.md', 'Logo System')
    const html = renderToStaticMarkup(createElement(MarkdownDocument, {
      content: '![余光里正式 Logo](../../../04_BRAND_ASSETS/visual/brand_identity/yuguangli_official_logo_v1.png)',
      currentPath: current.path,
      sections: [current],
      onNavigate: vi.fn()
    }))
    expect(html).toContain('正在读取图片…')
    expect(html).not.toContain('src="../../../04_BRAND_ASSETS')
  })
})
