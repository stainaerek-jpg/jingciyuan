import { useEffect, useState } from 'react'
import type { ReviewItem, ReviewWorkspace } from '../../../shared/types'

const localDate = () => {
  const value = new Date()
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

export function ReviewCard({ item, onStart, onChanged }: {
  item: ReviewItem
  onStart?: (item: ReviewItem, minutes?: number) => void
  onChanged: () => void
}) {
  const [custom, setCustom] = useState(15)
  const [showCustom, setShowCustom] = useState(false)
  const [busy, setBusy] = useState(false)
  const defer = async () => {
    setBusy(true)
    try {
      const date = new Date(`${item.dueDate}T12:00:00`)
      date.setDate(date.getDate() + 1)
      await window.learningExecutor.deferReview({ reviewItemId: item.id, dueDate: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` })
      onChanged()
    } finally { setBusy(false) }
  }
  return <article className={`review-card ${item.remedial ? 'remedial' : ''}`} style={{ '--plan-color': item.planColor ?? '#345c49' } as React.CSSProperties}>
    <div className="review-card-top"><div><p className="eyebrow">{item.planName} · {item.remedial ? '重新学习' : `第 ${item.sequence} 次复习`}</p><h3>{item.taskName}</h3></div><span className="review-date">{item.dueDate}</span></div>
    <p className="review-purpose">{item.taskPurpose}</p>
    {item.summary && <div className="review-context"><strong>上次总结</strong><p>{item.summary}</p></div>}
    {item.evidence && <div className="review-context"><strong>成果证据</strong><p>{item.evidence}</p></div>}
    <div className="review-meta"><span>{item.forms.length ? item.forms.join(' · ') : '回顾与重新表达'}</span><span>已专注 {Math.floor(item.focusedSeconds / 60)} 分钟</span></div>
    {onStart && !['completed', 'cancelled'].includes(item.status) && <div className="review-actions">
      <button className="primary" onClick={() => onStart(item, 10)}>快速复习 10 分钟</button>
      <button className="secondary" onClick={() => onStart(item, 25)}>实践复习 25 分钟</button>
      <button className="ghost" onClick={() => setShowCustom((value) => !value)}>自定义</button>
      <button className="ghost" disabled={busy} onClick={() => void defer()}>延后一天</button>
    </div>}
    {showCustom && <div className="review-custom"><input type="number" min="1" max="480" value={custom} onChange={(event) => setCustom(Number(event.target.value))} /><button className="secondary" disabled={custom < 1 || custom > 480} onClick={() => onStart?.(item, custom)}>开始</button></div>}
    {item.status === 'completed' && <div className="review-complete"><span>已完成</span><strong>{item.feedback ?? '已记录'}</strong>{item.completedAt && <small>{new Date(item.completedAt).toLocaleString('zh-CN')}</small>}</div>}
  </article>
}

export function ReviewsPage({ refreshSignal, onStartReview }: { refreshSignal: number; onStartReview: (item: ReviewItem, minutes?: number) => void }) {
  const [workspace, setWorkspace] = useState<ReviewWorkspace>()
  const [error, setError] = useState('')
  const load = async () => {
    try { setWorkspace(await window.learningExecutor.getReviews(localDate())); setError('') }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
  }
  useEffect(() => { void load() }, [refreshSignal])
  if (!workspace) return <section className="page"><div className="loading-card">正在读取复习队列…</div></section>
  const sections: Array<[string, string, ReviewItem[]]> = [
    ['逾期', '先把遗忘风险最高的内容找回来', workspace.overdue],
    ['今日', '今天到期', workspace.today],
    ['未来', '即将到来的复习', workspace.upcoming],
    ['已完成', '已经留下反馈的复习', workspace.completed]
  ]
  return <section className="page reviews-page">
    <header className="page-header"><div><p className="eyebrow">间隔复习</p><h1>复习</h1><p>反馈只调整复习节奏，不改写原课程结构。</p></div></header>
    <div className="metric-grid"><div><strong>{workspace.overdue.length}</strong><span>逾期</span></div><div><strong>{workspace.today.length}</strong><span>今日</span></div><div><strong>{workspace.upcoming.length}</strong><span>未来</span></div><div><strong>{workspace.completed.length}</strong><span>已完成</span></div></div>
    {error && <p className="inline-error">{error}</p>}
    {sections.map(([label, title, items]) => <section className="review-section" key={label}><div className="section-heading"><div><p className="eyebrow">{label}</p><h2>{title}</h2></div><span>{items.length} 项</span></div>
      {items.length ? <div className="review-grid">{items.map((item) => <ReviewCard item={item} key={item.id} onChanged={() => void load()} onStart={label === '已完成' ? undefined : onStartReview} />)}</div> : <div className="empty-inline">这一栏目前没有复习项目。</div>}
    </section>)}
  </section>
}
