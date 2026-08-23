import { useEffect, useMemo, useState } from 'react'
import type { AppOverview, FocusMode, FocusSessionSnapshot, GuidedSessionItem, ImportPreview, ReviewItem, TaskExecutionItem, TodayWorkspace } from '../../shared/types'
import { CockpitPage } from './components/CockpitPage'
import { FocusOverlay } from './components/FocusOverlay'
import { GuidedFocusOverlay } from './components/GuidedFocusOverlay'
import { PlansPage } from './components/PlansPage'
import { RecordsPage } from './components/RecordsPage'
import { TodayPage } from './components/TodayPage'
import { ReviewsPage } from './components/ReviewsPage'

type Page = 'overview' | 'today' | 'plans' | 'reviews' | 'import' | 'records'

const emptyOverview: AppOverview = { planCount: 0, taskCount: 0, capabilityCount: 0, capabilitySystemCount: 0, plans: [] }
const localDate = () => {
  const value = new Date()
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

function StatusPill({ valid }: { valid: boolean }) {
  return <span className={`status-pill ${valid ? 'success' : 'danger'}`}>{valid ? '可以导入' : '需要修正'}</span>
}

function PreviewCard({ preview, onConfirmed }: { preview: ImportPreview; onConfirmed: (overview: AppOverview) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const errors = preview.issues.filter((item) => item.severity === 'error')
  const warnings = preview.issues.filter((item) => item.severity === 'warning')
  const confirm = async () => {
    setBusy(true); setError('')
    try { onConfirmed(await window.learningExecutor.confirmImport(preview.importRunId)) }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
    finally { setBusy(false) }
  }
  return (
    <article className="preview-card">
      <div className="preview-title-row"><div><p className="eyebrow">{preview.sourceName}</p><h3>{preview.summary?.name ?? preview.guidedCourseSummary?.name ?? preview.capabilitySummary?.name ?? '无法读取数据包名称'}</h3></div><StatusPill valid={preview.valid} /></div>
      {preview.summary && <><div className="metric-grid compact">
        <div><strong>{preview.summary.totalWeeks}</strong><span>周</span></div><div><strong>{preview.summary.stageCount}</strong><span>阶段</span></div><div><strong>{preview.summary.taskCount}</strong><span>任务</span></div><div><strong>{preview.summary.capabilityCount}</strong><span>能力</span></div><div><strong>{preview.summary.suggestedDailyMinutes}</strong><span>建议分钟/日</span></div><div><strong>{preview.summary.averageScheduledDailyMinutes}</strong><span>已排期日均分钟</span></div>
      </div><dl className="preview-details"><div><dt>版本</dt><dd>{preview.summary.version}</dd></div><div><dt>日期</dt><dd>{preview.summary.startDate} — {preview.summary.expectedEndDate}</dd></div><div><dt>最终成果</dt><dd>{preview.summary.finalOutcomes.join('；')}</dd></div><div><dt>来源哈希</dt><dd className="mono">{preview.sourceHash.slice(0, 16)}…</dd></div></dl></>}
      {preview.capabilitySummary && <><div className="metric-grid compact capability-metrics"><div><strong>{preview.capabilitySummary.capabilityCount}</strong><span>能力</span></div><div><strong>{preview.capabilitySummary.rootCapabilityCount}</strong><span>根能力</span></div><div><strong>{preview.capabilitySummary.version}</strong><span>版本</span></div></div><dl className="preview-details"><div><dt>数据类型</dt><dd>独立能力系统</dd></div><div><dt>来源哈希</dt><dd className="mono">{preview.sourceHash.slice(0, 16)}…</dd></div></dl></>}
      {preview.guidedCourseSummary && <><div className="metric-grid compact"><div><strong>{preview.guidedCourseSummary.capabilityGroupCount}</strong><span>能力组</span></div><div><strong>{preview.guidedCourseSummary.atomicCapabilityCount}</strong><span>原子能力</span></div><div><strong>{preview.guidedCourseSummary.learningUnitCount}</strong><span>课程单元</span></div><div><strong>{preview.guidedCourseSummary.learningSessionCount}</strong><span>学习周期</span></div><div><strong>{preview.guidedCourseSummary.weeklyCycles}</strong><span>周期/周</span></div><div><strong>{preview.guidedCourseSummary.estimatedWeeklyMinutes}</strong><span>约分钟/周</span></div></div><dl className="preview-details"><div><dt>执行模式</dt><dd>能力导向自动推进</dd></div><div><dt>日期</dt><dd>{preview.guidedCourseSummary.startDate} — {preview.guidedCourseSummary.expectedEndDate}</dd></div><div><dt>反馈定义</dt><dd>{preview.guidedCourseSummary.feedbackDefinitionCount}</dd></div><div><dt>来源哈希</dt><dd className="mono">{preview.sourceHash.slice(0, 16)}…</dd></div></dl></>}
      {preview.dailyLoad.length > 0 && <div className="load-preview"><div className="load-title"><h4>按日期的建议负担</h4><span>{preview.dailyLoad.filter((item) => item.exceedsBudget).length} 天超过当前预算</span></div><div className="load-days">{preview.dailyLoad.slice(0, 8).map((item) => <div className={item.exceedsBudget ? 'over' : ''} key={item.date}><span>{item.date}</span><strong>{item.totalMinutes} 分钟</strong>{item.existingMinutes > 0 && <small>其中已有计划 {item.existingMinutes} 分钟</small>}</div>)}</div>{preview.dailyLoad.length > 8 && <p className="load-more">另有 {preview.dailyLoad.length - 8} 个排期日期已完成检查。</p>}</div>}
      {preview.issues.length > 0 && <div className="issue-list">{preview.issues.map((item, index) => <div className={`issue ${item.severity}`} key={`${item.code}-${item.path}-${index}`}><span>{item.severity === 'error' ? '错误' : item.severity === 'warning' ? '提醒' : '信息'}</span><p>{item.message}<small>{item.path}</small></p></div>)}</div>}
      {error && <p className="inline-error">{error}</p>}
      <div className="preview-actions"><span>{errors.length} 个错误 · {warnings.length} 个提醒</span><button className="primary" disabled={!preview.valid || busy} onClick={() => void confirm()}>{busy ? '正在导入…' : '确认并导入快照'}</button></div>
    </article>
  )
}

function TaskDetail({ task, onClose, onStart, onMoveToday }: { task: TaskExecutionItem; onClose: () => void; onStart: () => void; onMoveToday: () => void }) {
  const done = task.status === 'completed' || task.status === 'skipped'
  return <div className="modal-layer"><button className="modal-backdrop" aria-label="关闭" onClick={onClose} /><section className="task-detail-modal" role="dialog" aria-modal="true">
    <div className="modal-title-row"><div><p className="eyebrow">{task.planName} · {task.stageName ?? task.weekName ?? task.type}</p><h2>{task.name}</h2></div><button className="close-button" onClick={onClose}>×</button></div>
    <div className="detail-summary"><span>{task.estimatedMinutes} 分钟</span><span>{task.type}</span><span>{task.currentDate ?? '未排期'}</span><span>已专注 {Math.floor(task.actualFocusSeconds / 60)} 分钟</span></div>
    <div className="detail-purpose"><span>学习目的</span><p>{task.purpose}</p></div>
    <div className="detail-columns"><div><h3>操作要求</h3><ol>{task.operationRequirements.map((item) => <li key={item}>{item}</li>)}</ol></div><div><h3>完成标准</h3><ul>{task.completionCriteria.map((item) => <li key={item}>{item}</li>)}</ul></div></div>
    {task.outcomeRequirements.length > 0 && <div className="detail-block"><h3>需要留下的成果</h3><ul>{task.outcomeRequirements.map((item) => <li key={item}>{item}</li>)}</ul></div>}
    {task.materials.length > 0 && <div className="detail-block"><h3>学习材料</h3><ul>{task.materials.map((material, index) => <li key={`${material.title}-${index}`}><strong>{material.title}</strong>{material.description && `：${material.description}`}{material.uri && <small>{material.uri}</small>}</li>)}</ul></div>}
    {task.capabilities.length > 0 && <div className="capability-chips">{task.capabilities.map((capability) => <span key={capability.id}>{capability.name}</span>)}</div>}
    {!done && <div className="modal-actions">{task.currentDate === localDate() ? <button className="primary" onClick={onStart}>开始专注</button> : <button className="primary" onClick={onMoveToday}>加入今日</button>}</div>}
  </section></div>
}

function FocusSetup({ task, onClose, onStarted }: { task: TaskExecutionItem; onClose: () => void; onStarted: (session: FocusSessionSnapshot) => void }) {
  const remaining = Math.max(1, task.remainingEstimatedMinutes || task.estimatedMinutes)
  const [mode, setMode] = useState<FocusMode>('standard')
  const suggested = mode === 'standard' ? Math.min(25, remaining) : mode === 'deep' ? Math.min(50, remaining) : remaining
  const [customMinutes, setCustomMinutes] = useState(25)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const plannedMinutes = mode === 'custom' ? customMinutes : suggested
  const start = async () => {
    setBusy(true); setError('')
    try { onStarted(await window.learningExecutor.startFocus({ taskId: task.id, mode, plannedMinutes })) }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
    finally { setBusy(false) }
  }
  return <div className="modal-layer"><button className="modal-backdrop" aria-label="关闭" onClick={onClose} /><section className="focus-setup" role="dialog" aria-modal="true">
    <div className="modal-title-row"><div><p className="eyebrow">开始专注</p><h2>{task.name}</h2></div><button className="close-button" onClick={onClose}>×</button></div>
    <p className="setup-purpose">{task.purpose}</p>
    <div className="mode-grid">
      <button className={mode === 'standard' ? 'selected' : ''} onClick={() => setMode('standard')}><strong>25 / 5</strong><span>标准番茄</span></button>
      <button className={mode === 'deep' ? 'selected' : ''} onClick={() => setMode('deep')}><strong>50 / 10</strong><span>深度专注</span></button>
      <button className={mode === 'continuous' ? 'selected' : ''} onClick={() => setMode('continuous')}><strong>{remaining}</strong><span>连续完成</span></button>
      <button className={mode === 'custom' ? 'selected' : ''} onClick={() => setMode('custom')}><strong>自定</strong><span>自由时长</span></button>
    </div>
    {mode === 'custom' && <label className="custom-duration">本次专注分钟<input type="number" min="1" max="480" value={customMinutes} onChange={(event) => setCustomMinutes(Number(event.target.value))} /></label>}
    <div className="setup-summary"><span>任务预计 {task.estimatedMinutes} 分钟</span><strong>本轮 {plannedMinutes} 分钟</strong><span>可分多次完成</span></div>
    {error && <p className="inline-error">{error}</p>}
    <button className="primary wide-button" disabled={busy || plannedMinutes < 1 || plannedMinutes > 480} onClick={() => void start()}>{busy ? '正在开始…' : '进入专注'}</button>
  </section></div>
}

export function App() {
  const [page, setPage] = useState<Page>('overview')
  const [overview, setOverview] = useState<AppOverview>(emptyOverview)
  const [previews, setPreviews] = useState<ImportPreview[]>([])
  const [paste, setPaste] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dataLocation, setDataLocation] = useState('')
  const [refreshSignal, setRefreshSignal] = useState(0)
  const [detailTask, setDetailTask] = useState<TaskExecutionItem>()
  const [setupTask, setSetupTask] = useState<TaskExecutionItem>()
  const [activeTask, setActiveTask] = useState<TaskExecutionItem>()
  const [activeReview, setActiveReview] = useState<ReviewItem>()
  const [activeFocus, setActiveFocus] = useState<FocusSessionSnapshot>()
  const [guidedItem, setGuidedItem] = useState<GuidedSessionItem>()
  const [guidedFocus, setGuidedFocus] = useState<FocusSessionSnapshot>()

  const refreshOverview = async () => setOverview(await window.learningExecutor.getOverview())
  useEffect(() => {
    Promise.all([window.learningExecutor.getOverview(), window.learningExecutor.getDataLocation(), window.learningExecutor.getToday(localDate()), window.learningExecutor.getReviews(localDate()), window.learningExecutor.getCockpit(localDate())])
      .then(([nextOverview, location, today, reviews, cockpit]) => {
        setOverview(nextOverview); setDataLocation(location)
        if (today.activeFocus?.learningSessionId && today.activeFocus.queueItemId) {
          setGuidedFocus(today.activeFocus)
          setGuidedItem(cockpit.route.find((item) => item.queueItemId === today.activeFocus?.queueItemId))
        } else if (today.activeFocus) {
          setActiveFocus(today.activeFocus)
          if (today.activeFocus.reviewItemId) setActiveReview([...reviews.overdue, ...reviews.today, ...reviews.upcoming, ...reviews.completed].find((item) => item.id === today.activeFocus?.reviewItemId))
          else setActiveTask([...today.tasks, ...today.overdueTasks, ...today.upcomingTasks].find((task) => task.id === today.activeFocus?.taskId))
        }
      }).catch((caught) => setError(caught instanceof Error ? caught.message : String(caught)))
  }, [])

  const nav = useMemo(() => [
    { key: 'overview' as const, label: '学习驾驶舱', active: true },
    { key: 'today' as const, label: '旧任务池', active: true },
    { key: 'plans' as const, label: '学习计划', active: true },
    { key: 'capabilities', label: '能力地图', active: false },
    { key: 'timeline', label: '时间轴', active: false },
    { key: 'reviews' as const, label: '复习', active: true },
    { key: 'import' as const, label: '导入中心', active: true },
    { key: 'records' as const, label: '学习记录', active: true },
    { key: 'settings', label: '设置', active: false }
  ], [])

  const chooseFiles = async () => {
    setBusy(true); setError('')
    try { const next = await window.learningExecutor.chooseAndPreviewFiles(); if (next.length) setPreviews((current) => [...next, ...current]) }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
    finally { setBusy(false) }
  }
  const previewPaste = async () => {
    if (!paste.trim()) return
    setBusy(true); setError('')
    try { const preview = await window.learningExecutor.previewPastedText({ text: paste, displayName: '粘贴的学习计划' }); setPreviews((current) => [preview, ...current]) }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
    finally { setBusy(false) }
  }
  const onConfirmed = (nextOverview: AppOverview) => { setOverview(nextOverview); setPreviews([]); setPaste(''); setRefreshSignal((value) => value + 1); setPage('overview') }
  const changed = () => { setRefreshSignal((value) => value + 1); void refreshOverview() }
  const openSetup = (task: TaskExecutionItem) => { setDetailTask(undefined); setSetupTask(task) }
  const moveDetailToday = async () => {
    if (!detailTask) return
    const task = detailTask
    await window.learningExecutor.moveTask({ taskId: task.id, localDate: localDate() })
    setDetailTask(undefined); changed(); setPage('today')
  }
  const onTodayWorkspace = (workspace: TodayWorkspace) => {
    if (workspace.activeFocus) {
      setActiveFocus(workspace.activeFocus)
      if (!workspace.activeFocus.reviewItemId) setActiveTask([...workspace.tasks, ...workspace.overdueTasks, ...workspace.upcomingTasks].find((task) => task.id === workspace.activeFocus?.taskId))
    }
  }
  const startReview = async (review: ReviewItem, minutes = 10) => {
    try {
      const session = await window.learningExecutor.startReviewFocus({ reviewItemId: review.id, plannedMinutes: minutes })
      setActiveTask(undefined); setActiveReview(review); setActiveFocus(session); changed()
    } catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
  }
  const startGuided = async (item?: GuidedSessionItem) => {
    const started = await window.learningExecutor.startNextGuidedSession(item ? { queueItemId: item.queueItemId } : undefined)
    setActiveFocus(undefined); setActiveTask(undefined); setActiveReview(undefined)
    setGuidedItem(started.item); setGuidedFocus(started.focus); changed()
  }

  return <div className="app-shell">
    <aside className="sidebar"><div className="brand-mark">LE</div><div className="brand-copy"><strong>学习执行器</strong><span>本地 · 通用 · 可追溯</span></div>
      <nav>{nav.map((item) => <button key={item.key} className={page === item.key ? 'selected' : ''} disabled={!item.active} title={item.active ? undefined : '后续阶段开放'} onClick={() => item.active && setPage(item.key as Page)}><span>{item.label}</span>{!item.active && <small>后续</small>}</button>)}</nav>
      <p className="phase-label">0.4.1 · 学习帮助补丁</p>
    </aside>
    <main>
      {page === 'overview' && <CockpitPage refreshSignal={refreshSignal} hasLegacyPlans={overview.plans.some((plan) => plan.executionMode !== 'capability_guided')} onOpenImport={() => setPage('import')} onOpenLegacyTasks={() => setPage('today')} onStart={startGuided} />}
      {page === 'today' && <TodayPage refreshSignal={refreshSignal} onOpenTask={setDetailTask} onStartTask={openSetup} onWorkspace={onTodayWorkspace} onStartReview={startReview} />}
      {page === 'plans' && <PlansPage plans={overview.plans} refreshSignal={refreshSignal} onOpenTask={setDetailTask} onChanged={changed} />}
      {page === 'reviews' && <ReviewsPage refreshSignal={refreshSignal} onStartReview={startReview} />}
      {page === 'records' && <RecordsPage refreshSignal={refreshSignal} />}
      {page === 'import' && <section className="page import-page"><header className="page-header"><div><p className="eyebrow">受控导入</p><h1>导入中心</h1><p>选择文件或粘贴内容。确认前不会写入正式计划。</p></div><button className="secondary" onClick={() => setPage('overview')}>返回总览</button></header>
        <div className="import-grid"><article className="import-panel"><h2>本地文件</h2><p>支持单个或多个 JSON、Markdown 文件。软件只读取你主动选择的文件。</p><button className="primary" disabled={busy} onClick={() => void chooseFiles()}>{busy ? '正在读取…' : '选择学习计划文件'}</button></article><article className="import-panel paste-panel"><h2>粘贴结构化计划</h2><p>JSON 最稳定；Markdown 必须使用受约束结构。非规范文本不会静默猜测。</p><textarea value={paste} onChange={(event) => setPaste(event.target.value)} placeholder="在这里粘贴 JSON 或 Markdown…" /><button className="secondary" disabled={busy || !paste.trim()} onClick={() => void previewPaste()}>生成导入预览</button></article></div>
        {error && <p className="inline-error">{error}</p>}<div className="preview-list">{previews.map((preview) => <PreviewCard key={preview.importRunId} preview={preview} onConfirmed={onConfirmed} />)}</div></section>}
    </main>
    {detailTask && <TaskDetail task={detailTask} onClose={() => setDetailTask(undefined)} onStart={() => openSetup(detailTask)} onMoveToday={() => void moveDetailToday()} />}
    {setupTask && <FocusSetup task={setupTask} onClose={() => setSetupTask(undefined)} onStarted={(session) => { setActiveTask(setupTask); setActiveFocus(session); setSetupTask(undefined); changed() }} />}
    {activeFocus && <FocusOverlay session={activeFocus} task={activeTask} review={activeReview} onSessionChange={setActiveFocus} onClose={() => { setActiveFocus(undefined); setActiveReview(undefined); changed() }} onContinue={(task) => { setActiveFocus(undefined); setSetupTask(task); changed() }} onContinueReview={(review) => { setActiveFocus(undefined); void startReview(review, 10) }} onCompleted={changed} />}
    {guidedFocus && guidedItem && <GuidedFocusOverlay focus={guidedFocus} item={guidedItem} onFocusChange={setGuidedFocus} onClose={() => { setGuidedFocus(undefined); setGuidedItem(undefined); changed() }} onContinue={() => startGuided()} onChanged={changed} />}
  </div>
}
