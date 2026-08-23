import { useEffect, useState } from 'react'
import type {
  BrandOsAiRun, BrandOsInboxItem, BrandOsInboxPromotionTarget, BrandOsInboxSourceType, BrandOsInboxStatus,
  BrandOsCoreSection, CreateBrandOsInboxInput
} from '../../../shared/brand-os-types'
import { readableError, useAppStore } from '../store'

const statuses: Array<[BrandOsInboxStatus, string]> = [
  ['generated', '已捕获'], ['reviewing', '审阅中'], ['refined', '已提炼'], ['accepted', '已接受'], ['rejected', '已拒绝']
]
const sources: Array<[BrandOsInboxSourceType, string]> = [['chatgpt', 'GPT 对话'], ['manual', '手动输入'], ['file', '文本文件'], ['ai', 'AI 结果']]
const promotionLabels: Record<BrandOsInboxPromotionTarget, string> = { campaign: 'Candidate 企划', product: 'Product Concept', core_proposal: 'Core 修改提案' }

function emptyInbox(): CreateBrandOsInboxInput {
  return { title: '', sourceType: 'manual', sourceRef: '', rawContent: '', refinedContent: '', status: 'generated', suggestedCategories: [], suggestedKeywords: [], suggestedTargets: [] }
}

function ListField({ label, values, onChange }: { label: string; values: string[]; onChange: (values: string[]) => void }): React.JSX.Element {
  return <label><span>{label}</span><input value={values.join('，')} onChange={(event) => onChange(event.target.value.split(/[,，]/).map((item) => item.trim()).filter(Boolean))} /></label>
}

export function BrandInboxPage(): React.JSX.Element {
  const [items, setItems] = useState<BrandOsInboxItem[]>([])
  const [active, setActive] = useState<BrandOsInboxItem | null>(null)
  const [form, setForm] = useState<CreateBrandOsInboxInput>(emptyInbox())
  const [aiRun, setAiRun] = useState<BrandOsAiRun | null>(null)
  const [promotionTarget, setPromotionTarget] = useState<BrandOsInboxPromotionTarget>('campaign')
  const [promotionTitle, setPromotionTitle] = useState('')
  const [coreSections, setCoreSections] = useState<BrandOsCoreSection[]>([])
  const [coreSectionId, setCoreSectionId] = useState('')
  const [busy, setBusy] = useState(false)
  const setNotice = useAppStore((state) => state.setNotice)
  const notice = (text: string, kind: 'success' | 'error' | 'info' = 'success') => setNotice({ text, kind })
  const load = () => window.yuguangli.brandOs.inbox.list().then(setItems).catch((error) => notice(readableError(error), 'error'))
  useEffect(() => { void load(); void window.yuguangli.brandOs.core.list().then((sections) => { const proposable = sections.filter((section) => section.proposalAllowed); setCoreSections(proposable); setCoreSectionId(proposable[0]?.id ?? '') }) }, [])

  const edit = (item?: BrandOsInboxItem) => {
    setActive(item ?? null); setForm(item ? { ...item } : emptyInbox()); setAiRun(null); setPromotionTitle(item?.title ?? '')
  }
  const save = async () => {
    setBusy(true)
    try {
      const result = active
        ? await window.yuguangli.brandOs.inbox.save({ ...form, id: active.id, status: active.status, expectedHash: active.hash })
        : await window.yuguangli.brandOs.inbox.create(form)
      setActive(result); setForm({ ...result }); setPromotionTitle(result.title); await load(); notice('Brand Inbox 条目已保存；尚未成为正式品牌事实。')
    } catch (error) { notice(readableError(error), 'error') } finally { setBusy(false) }
  }
  const transition = async (status: BrandOsInboxStatus) => {
    if (!active || status === active.status || !window.confirm(`确认把“${active.title}”转换为“${statuses.find(([id]) => id === status)?.[1]}”？此动作只改变 Inbox 状态。`)) return
    try {
      const result = await window.yuguangli.brandOs.inbox.transition({ id: active.id, status, expectedHash: active.hash, note: '用户在 Brand Inbox 明确确认状态转换。', decidedBy: '用户' })
      setActive(result); setForm({ ...result }); await load(); notice('Inbox 状态已由用户确认更新。')
    } catch (error) { notice(readableError(error), 'error') }
  }

  return <section className="hub-page brand-os-page">
    <header className="page-heading"><div><p className="eyebrow">RAW THINKING LAYER</p><h1>品牌收件箱</h1><p>接收 GPT、手动文本、文件和 AI 结果；先做减法与确认，再提升为正式草稿或提案。</p></div><button className="primary" onClick={() => edit()}>＋ 新建条目</button></header>
    <div className="brand-boundary-note">Brand Inbox ≠ 素材收件箱 ≠ Idea Bank。accepted 也不会自动写入 Campaign、Product 或 Brand Core。</div>
    <div className="brand-master-detail brand-inbox-layout">
      <aside className="panel brand-list">{items.map((item) => <button className={active?.id === item.id ? 'active' : ''} key={item.id} onClick={() => edit(item)}><span>{item.title}</span><small>{sources.find(([id]) => id === item.sourceType)?.[1]} · {statuses.find(([id]) => id === item.status)?.[1]}</small><small>{item.updatedAt.slice(0, 10)} · 已提升 {item.promotionLinks.length} 次</small></button>)}{!items.length && <p className="muted">尚无原始思考条目。</p>}</aside>
      <section className="panel brand-form brand-inbox-editor">
        <header className="brand-campaign-identity"><div><span className="eyebrow">{active?.id ?? 'NEW INBOX ITEM'}</span><h2>{form.title || '未命名条目'}</h2></div><span className={`brand-status status-${active?.status ?? form.status}`}>{statuses.find(([id]) => id === (active?.status ?? form.status))?.[1]}</span></header>
        <div className="brand-form-grid"><label><span>标题 *</span><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label><label><span>来源</span><select value={form.sourceType} onChange={(event) => setForm({ ...form, sourceType: event.target.value as BrandOsInboxSourceType })}>{sources.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label></div>
        <label><span>来源引用（会话 ID、链接、文件路径或备注）</span><input value={form.sourceRef} onChange={(event) => setForm({ ...form, sourceRef: event.target.value })} /></label>
        {!active && <button onClick={async () => { try { const file = await window.yuguangli.brandOs.inbox.chooseFile(); if (file) setForm({ ...form, sourceType: 'file', sourceRef: file.path, rawContent: file.content }) } catch (error) { notice(readableError(error), 'error') } }}>从 .md / .txt / .json 读取</button>}
        <label><span>原始内容 *</span><textarea rows={10} readOnly={Boolean(active)} value={form.rawContent} onChange={(event) => setForm({ ...form, rawContent: event.target.value })} /></label>
        <label><span>提炼稿（不覆盖原文）</span><textarea rows={9} value={form.refinedContent} onChange={(event) => setForm({ ...form, refinedContent: event.target.value })} /></label>
        <div className="brand-form-grid"><ListField label="建议分类" values={form.suggestedCategories} onChange={(value) => setForm({ ...form, suggestedCategories: value })} /><ListField label="建议关键词" values={form.suggestedKeywords} onChange={(value) => setForm({ ...form, suggestedKeywords: value })} /></div>
        <fieldset className="brand-list-editor"><legend>建议归属（人工记录）</legend>{(['campaign', 'product', 'core_proposal'] as BrandOsInboxPromotionTarget[]).map((target) => <label key={target}><input type="checkbox" checked={form.suggestedTargets.includes(target)} onChange={(event) => setForm({ ...form, suggestedTargets: event.target.checked ? [...form.suggestedTargets, target] : form.suggestedTargets.filter((item) => item !== target) })} />{promotionLabels[target]}</label>)}</fieldset>
        <div className="hub-actions"><button className="primary" disabled={busy || !form.title.trim() || !form.rawContent.trim()} onClick={save}>{busy ? '保存中…' : '保存条目'}</button>{active && <button disabled={busy} onClick={async () => { setBusy(true); try { const run = await window.yuguangli.brandOs.inbox.suggest(active.id); setAiRun(run); notice(run.success ? 'AI 建议已生成，但未改变条目状态或内容。' : run.errorMessage, run.success ? 'success' : 'error') } catch (error) { notice(readableError(error), 'error') } finally { setBusy(false) } }}>AI 分类与减法建议</button>}</div>
        {aiRun?.result && <div className="brand-ai-result"><span className="eyebrow">AI SUGGESTION · NOT APPLIED</span><h3>{aiRun.result.title}</h3><p>{aiRun.result.summary}</p><ul>{aiRun.result.suggestions.map((item) => <li key={item}>{item}</li>)}</ul></div>}
        {active && <><h3>人工状态</h3><div className="brand-status-tabs compact">{statuses.map(([id, label]) => <button className={active.status === id ? 'active' : ''} key={id} onClick={() => void transition(id)}>{label}</button>)}</div></>}
        {active?.status === 'accepted' && <section className="brand-promotion-box"><h3>明确提升</h3><p>这会创建 Candidate Campaign、Product Concept 或 Core 修改提案；不会直接生成 Active/Approved 事实。</p><div className="brand-form-grid"><label><span>目标</span><select value={promotionTarget} onChange={(event) => setPromotionTarget(event.target.value as BrandOsInboxPromotionTarget)}>{Object.entries(promotionLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label><label><span>新实体标题</span><input value={promotionTitle} onChange={(event) => setPromotionTitle(event.target.value)} /></label>{promotionTarget === 'core_proposal' && <label><span>Core 分区</span><select value={coreSectionId} onChange={(event) => setCoreSectionId(event.target.value)}>{coreSections.map((section) => <option key={section.id} value={section.id}>{section.title}</option>)}</select></label>}</div><button disabled={!promotionTitle.trim() || (promotionTarget === 'core_proposal' && !coreSectionId)} onClick={async () => { if (!window.confirm(`确认把该内容提升为“${promotionLabels[promotionTarget]}”？`)) return; try { const result = await window.yuguangli.brandOs.inbox.promote({ id: active.id, target: promotionTarget, title: promotionTitle, coreSectionId: promotionTarget === 'core_proposal' ? coreSectionId : undefined, expectedHash: active.hash }); setActive(result.item); setForm({ ...result.item }); await load(); notice(`已创建 ${result.entityId}，Inbox 原文仍保留。`) } catch (error) { notice(readableError(error), 'error') } }}>确认提升</button></section>}
        {active?.promotionLinks.length ? <section><h3>提升记录</h3>{active.promotionLinks.map((link) => <p className="brand-row" key={`${link.target}-${link.entityId}`}><span>{promotionLabels[link.target]}</span><small>{link.entityId} · {link.at.slice(0, 10)}</small></p>)}</section> : null}
        {active && <small className="brand-source-note">Markdown 主数据：{active.sourcePath} · 原始内容保留 · SHA-256 冲突保护已启用</small>}
      </section>
    </div>
  </section>
}
