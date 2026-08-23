import { useEffect, useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { BrandOsCoreProposal, BrandOsCoreSection } from '../../../shared/brand-os-types'
import { readableError, useAppStore } from '../store'
import { buildCompassDomains, compassDomainFor, resolveCompassSectionLink, type CompassDomainId } from './brand-compass-navigation'

type CompassTab = 'content' | 'proposal' | 'history'
type ProposalView = 'edit' | 'preview'

const proposalStatusLabels: Record<BrandOsCoreProposal['status'], string> = { pending: '待审批', approved: '已批准', rejected: '已拒绝' }

function stamp(value?: string): string {
  return value ? new Date(value).toLocaleString('zh-CN') : '—'
}

function BrandMarkdownImage({ currentPath, source, alt, title }: { currentPath: string; source: string; alt: string; title?: string }): React.JSX.Element {
  const [dataUrl, setDataUrl] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    setDataUrl(''); setFailed(false)
    void window.yuguangli.brandOs.core.assetDataUrl(currentPath, source)
      .then((value) => { if (active) setDataUrl(value) })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [currentPath, source])
  if (failed) return <span className="brand-markdown-image-status" role="status">图片引用不可用：{alt}</span>
  if (!dataUrl) return <span className="brand-markdown-image-status" role="status">正在读取图片…</span>
  return <span className="brand-markdown-image"><img src={dataUrl} alt={alt} title={title} /></span>
}

export function MarkdownDocument({ content, currentPath, sections, onNavigate }: { content: string; currentPath: string; sections: BrandOsCoreSection[]; onNavigate: (id: string) => void }): React.JSX.Element {
  return <article className="brand-markdown-document">
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        img: ({ src, alt, title }) => typeof src === 'string'
          ? <BrandMarkdownImage currentPath={currentPath} source={src} alt={alt ?? ''} title={title} />
          : <span className="brand-markdown-image-status" role="status">图片引用不可用。</span>,
        a: ({ href, children }) => {
          const target = resolveCompassSectionLink(currentPath, href, sections)
          return target
            ? <button type="button" className="brand-markdown-link" title={`打开 ${target.title}`} onClick={() => onNavigate(target.id)}>{children}</button>
            : <span className="brand-markdown-link is-inert" title={href ? `未收录的安全引用：${href}` : undefined}>{children}</span>
        }
      }}
    >{content}</ReactMarkdown>
  </article>
}

export function BrandCorePage(): React.JSX.Element {
  const [sections, setSections] = useState<BrandOsCoreSection[]>([])
  const [proposals, setProposals] = useState<BrandOsCoreProposal[]>([])
  const [activeId, setActiveId] = useState('')
  const [expandedDomains, setExpandedDomains] = useState<Set<CompassDomainId>>(new Set())
  const [tab, setTab] = useState<CompassTab>('content')
  const [proposalView, setProposalView] = useState<ProposalView>('edit')
  const [proposed, setProposed] = useState('')
  const [reason, setReason] = useState('')
  const setNotice = useAppStore((state) => state.setNotice)
  const notice = (message: string, kind: 'success' | 'error' | 'info' = 'success') => setNotice({ text: message, kind })

  const load = async (resetDraft = false): Promise<void> => {
    try {
      const [core, nextProposals] = await Promise.all([window.yuguangli.brandOs.core.list(), window.yuguangli.brandOs.core.proposals()])
      setSections(core)
      setProposals(nextProposals)
      setActiveId((currentId) => {
        const nextActive = core.find((item) => item.id === currentId) ?? core[0]
        if (nextActive && (resetDraft || !currentId)) {
          setProposed(nextActive.content)
          setReason('')
          setExpandedDomains(new Set([compassDomainFor(nextActive)]))
        }
        return nextActive?.id ?? ''
      })
    } catch (error) {
      notice(readableError(error), 'error')
    }
  }

  useEffect(() => { void load(true) }, [])

  const active = sections.find((item) => item.id === activeId)
  const domains = useMemo(() => buildCompassDomains(sections), [sections])
  const activeProposals = useMemo(() => proposals.filter((item) => item.sectionId === activeId), [activeId, proposals])
  const draftDirty = Boolean(active && (proposed !== active.content || reason.trim()))

  const confirmDiscard = (): boolean => !draftDirty || window.confirm('当前修改提案尚未提交。放弃这些修改吗？')

  const selectSection = (id: string): void => {
    if (id === activeId) return
    if (!confirmDiscard()) return
    const next = sections.find((item) => item.id === id)
    if (!next) return
    setActiveId(id)
    setExpandedDomains((current) => new Set([...current, compassDomainFor(next)]))
    setProposed(next.content)
    setReason('')
    setProposalView('edit')
    setTab('content')
  }

  const changeTab = (nextTab: CompassTab): void => {
    if (nextTab === tab) return
    if (tab === 'proposal' && !confirmDiscard()) return
    if (tab === 'proposal') {
      setProposed(active?.content ?? '')
      setReason('')
      setProposalView('edit')
    }
    setTab(nextTab)
  }

  const submitProposal = async (): Promise<void> => {
    if (!active) return
    try {
      await window.yuguangli.brandOs.core.propose({ sectionId: active.id, originalHash: active.hash, proposedContent: proposed, reason })
      setProposed(active.content)
      setReason('')
      setProposalView('edit')
      setTab('history')
      await load(false)
      notice('修改提案已保存，Brand Core 尚未改变。')
    } catch (error) {
      notice(readableError(error), 'error')
    }
  }

  const decideProposal = async (id: string, approve: boolean): Promise<void> => {
    if (approve && !window.confirm('批准后将修改 Brand Core，并自动写入 Decision Log。继续吗？')) return
    try {
      await window.yuguangli.brandOs.core.decide({ id, approve, decidedBy: '用户' })
      await load(approve)
      if (approve) setTab('content')
      notice(approve ? 'Core 已更新并记录决策。' : '提案已拒绝，Core 未改变。')
    } catch (error) {
      notice(readableError(error), 'error')
    }
  }

  return <section className="hub-page brand-os-page">
    <header className="page-heading"><div><p className="eyebrow">BRAND COMPASS</p><h1>品牌罗盘</h1><p>按品牌原则、身份、视觉、语言、产品、世界观、企划与电商归纳；治理资料保持独立，正式内容默认只读。</p></div><span className="brand-lock">🔒 Core 只读</span></header>
    <div className="brand-core-layout">
      <aside className="panel brand-core-tabs" aria-label="品牌罗盘内容分类">
        <div className="brand-core-nav-heading"><strong>内容分类</strong><small>{sections.length} 份正式资料</small></div>
        {domains.map((domain) => {
          const expanded = expandedDomains.has(domain.id)
          return <section className="brand-core-domain" key={domain.id}>
            <button type="button" className="brand-core-domain-toggle" aria-expanded={expanded} onClick={() => setExpandedDomains((current) => { const next = new Set(current); if (next.has(domain.id)) next.delete(domain.id); else next.add(domain.id); return next })}>
              <span><i aria-hidden="true">{expanded ? '−' : '+'}</i>{domain.label}</span><em>{domain.items.length}</em>
            </button>
            {expanded && <div className="brand-core-domain-items">{domain.items.map(({ section, roleLabel }) => <button type="button" className={`brand-core-nav-item ${section.id === activeId ? 'active' : ''}`} aria-current={section.id === activeId ? 'page' : undefined} key={section.id} onClick={() => selectSection(section.id)}><span>{section.title}</span><small><b>{roleLabel}</b><i>{section.priority}</i></small></button>)}</div>}
          </section>
        })}
      </aside>

      <section className="panel brand-core-editor">{active ? <>
        <header className="brand-core-document-header">
          <div><p className="brand-core-breadcrumb">Brand Compass / {domains.find((domain) => domain.id === compassDomainFor(active))?.shortLabel} / {active.title}</p><small>{active.path}</small></div>
          <div className="brand-core-document-badges"><span>{active.priority}</span><span>{active.proposalAllowed ? 'Core 正式内容' : 'Campaign 只读投影'}</span></div>
        </header>
        {!active.proposalAllowed && <p className="brand-boundary-note">P3 Campaign Profile · 这里只做只读投影；不得通过 Core Proposal 覆盖，需在 Campaign Layer 中维护。</p>}
        <nav className="brand-core-view-tabs" role="tablist" aria-label="文档视图">
          <button type="button" role="tab" aria-selected={tab === 'content'} className={tab === 'content' ? 'active' : ''} onClick={() => changeTab('content')}>正式内容</button>
          {active.proposalAllowed && <button type="button" role="tab" aria-selected={tab === 'proposal'} className={tab === 'proposal' ? 'active' : ''} onClick={() => changeTab('proposal')}>修改提案</button>}
          <button type="button" role="tab" aria-selected={tab === 'history'} className={tab === 'history' ? 'active' : ''} onClick={() => changeTab('history')}>提案记录 <span>{activeProposals.length}</span></button>
        </nav>

        {tab === 'content' && <MarkdownDocument content={active.content} currentPath={active.path} sections={sections} onNavigate={selectSection} />}

        {tab === 'proposal' && active.proposalAllowed && <section className="brand-proposal-workspace">
          <header><div><h2>提出修改</h2><p>这里编辑的是待人工审批的 Markdown 草稿，不会直接改动正式内容。</p></div><div className="brand-proposal-view-toggle"><button type="button" className={proposalView === 'edit' ? 'active' : ''} onClick={() => setProposalView('edit')}>编辑</button><button type="button" className={proposalView === 'preview' ? 'active' : ''} onClick={() => setProposalView('preview')}>预览</button></div></header>
          {proposalView === 'edit' ? <label><span>Markdown 修改稿</span><textarea className="brand-proposal-editor" value={proposed} onChange={(event) => setProposed(event.target.value)} /></label> : <MarkdownDocument content={proposed} currentPath={active.path} sections={sections} onNavigate={selectSection} />}
          <label><span>为什么需要修改 *</span><textarea rows={4} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="说明修改依据、影响范围和希望解决的问题" /></label>
          <footer><button type="button" onClick={() => { setProposed(active.content); setReason(''); setProposalView('edit'); setTab('content') }}>取消并返回正文</button><button type="button" className="primary" disabled={!reason.trim() || proposed === active.content} onClick={() => void submitProposal()}>提交人工审批</button></footer>
        </section>}

        {tab === 'history' && <section className="brand-proposal-history"><header><h2>当前文档的修改提案</h2><p>只显示与“{active.title}”关联的审批记录。</p></header>{activeProposals.length ? activeProposals.map((item) => <article className="brand-proposal" key={item.id}><div><span className={`brand-status status-${item.status}`}>{proposalStatusLabels[item.status]}</span><p>{item.reason}</p><small>{stamp(item.createdAt)}{item.decidedAt ? ` · 处理于 ${stamp(item.decidedAt)}` : ''}</small></div>{item.status === 'pending' && <div className="hub-actions"><button type="button" onClick={() => void decideProposal(item.id, false)}>拒绝</button><button type="button" className="primary" onClick={() => void decideProposal(item.id, true)}>批准并写入</button></div>}</article>) : <p className="muted">当前文档暂无修改提案。</p>}</section>}
      </> : <p>读取中…</p>}</section>
    </div>
  </section>
}
