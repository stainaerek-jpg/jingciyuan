import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { GuidedSessionItem, LearningCockpit } from '../../../shared/types'
import { LearningHelpDialog } from './LearningHelpDialog'

const minutes = (seconds: number) => `${Math.floor(seconds / 3600)} 小时 ${Math.floor((seconds % 3600) / 60)} 分钟`

interface CockpitPageProps {
  refreshSignal: number
  hasLegacyPlans: boolean
  onOpenImport: () => void
  onOpenLegacyTasks: () => void
  onStart: (item?: GuidedSessionItem) => Promise<void>
}

export function CockpitPage({ refreshSignal, hasLegacyPlans, onOpenImport, onOpenLegacyTasks, onStart }: CockpitPageProps) {
  const [cockpit, setCockpit] = useState<LearningCockpit>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showLearningHelp, setShowLearningHelp] = useState(false)
  const helpButtonRef = useRef<HTMLButtonElement>(null)

  const refresh = async () => {
    try { setCockpit(await window.learningExecutor.getCockpit()) }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
  }
  useEffect(() => { void refresh() }, [refreshSignal])

  const switchNext = async (queueItemId: string) => {
    setBusy(true); setError('')
    try { setCockpit(await window.learningExecutor.switchNextGuidedSession(queueItemId)) }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
    finally { setBusy(false) }
  }

  const start = async (item?: GuidedSessionItem) => {
    setBusy(true); setError('')
    try { await onStart(item) }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
    finally { setBusy(false) }
  }

  if (!cockpit) return <section className="page"><div className="empty-state"><p>正在生成今天的学习路线…</p></div></section>
  const hasGuided = cockpit.courses.length > 0
  return <section className="page cockpit-page">
    <header className="page-header cockpit-header"><div><p className="eyebrow">{cockpit.localDate} · 自动学习驾驶舱</p><h1>下一步已经排好，只需开始</h1><p>调度只使用课程文件中的配额、先修关系、进度和复习日期。</p></div><div className="header-actions"><button ref={helpButtonRef} className="secondary learning-help-button" onClick={() => setShowLearningHelp(true)}>学习帮助</button><button className="secondary" onClick={onOpenLegacyTasks}>打开旧任务池</button><button className="secondary" onClick={onOpenImport}>导入课程</button></div></header>

    <div className="cockpit-metrics">
      <div><strong>{cockpit.today.completedCycles} / {cockpit.today.plannedCycles}</strong><span>今日学习周期</span></div>
      <div><strong>{minutes(cockpit.today.focusedSeconds)}</strong><span>今日实际专注</span></div>
      <div><strong>{cockpit.today.reviewCount}</strong><span>到期复习</span></div>
      <div><strong>{cockpit.today.streakDays}</strong><span>连续学习天数</span></div>
      <div><strong>{cockpit.today.deferredCycles}</strong><span>延期周期</span></div>
    </div>

    {!hasGuided ? <div className="empty-state cockpit-empty"><div className="empty-symbol">→</div><h2>尚未导入 V2 能力课程</h2><p>{hasLegacyPlans ? '现有 V1 计划继续保留在旧任务池中。V2 不会从旧任务猜测原子能力。' : '导入 schema_version 2.0 的课程后，这里会自动生成下一学习周期。'}</p><div className="empty-actions"><button className="primary" onClick={onOpenImport}>导入 V2 课程</button>{hasLegacyPlans && <button className="secondary" onClick={onOpenLegacyTasks}>继续旧计划</button>}</div></div> : <>
      <article className="next-session-card">
        {cockpit.nextSession ? <>
          <div className="next-session-top"><span>下一学习周期</span><span className="reason-pill">{cockpit.nextSession.sourceReasonLabel}</span></div>
          <p className="next-course">{cockpit.nextSession.courseName} · {cockpit.nextSession.capabilityGroupName}</p>
          <h2>{cockpit.nextSession.sessionTitle}</h2>
          <p>{cockpit.nextSession.capabilityName}</p>
          <div className="next-session-meta"><span>第 {cockpit.nextSession.sessionPosition} / {cockpit.nextSession.sessionTotal} 周期</span><span>{cockpit.nextSession.durationMinutes} 分钟</span><span>{cockpit.nextSession.sessionType}</span></div>
          <button className="primary next-start" disabled={busy || Boolean(cockpit.activeFocus)} onClick={() => void start(cockpit.nextSession)}>{cockpit.activeFocus ? '已有专注正在进行' : '开始下一轮学习'}</button>
        </> : <><p className="eyebrow">今天的路线</p><h2>当前没有待执行周期</h2><p>可以结束今天的学习，或检查课程日期与配额设置。</p></>}
      </article>

      <section className="course-progress-section"><div className="section-title"><div><p className="eyebrow">多课程进度</p><h2>能力与执行分开呈现</h2></div></div><div className="course-progress-grid">{cockpit.courses.map((course) => <article className="course-progress-card" key={course.courseId} style={{ '--course-color': course.courseColor ?? '#486a5a' } as CSSProperties}>
        <div className="course-card-title"><div><span className="course-dot" /><h3>{course.courseName}</h3></div><strong>{course.capabilityProgressPercent}%</strong></div>
        <div className="progress-line"><span style={{ width: `${course.capabilityProgressPercent}%` }} /></div>
        <dl><div><dt>能力进度</dt><dd>{course.capabilityMastered} / {course.capabilityTotal}</dd></div><div><dt>执行进度</dt><dd>{course.executionCompleted} / {course.executionTotal}</dd></div><div><dt>当前阶段</dt><dd>{course.currentGroup}</dd></div><div><dt>阶段进度</dt><dd>{course.currentGroupMastered} / {course.currentGroupTotal}</dd></div><div><dt>本周周期</dt><dd>{course.weeklyCompleted} / {course.weeklyTarget}</dd></div><div><dt>累计专注</dt><dd>{minutes(course.focusedSeconds)}</dd></div></dl>
      </article>)}</div></section>

      <section className="today-route"><div className="section-title"><div><p className="eyebrow">今日路线预览</p><h2>可临时调整，不影响原课程顺序</h2></div></div><ol>{cockpit.route.map((item, index) => <li key={item.queueItemId} className={index === 0 ? 'current' : ''}><span className="route-index">{index + 1}</span><div><strong>{item.courseName} · {item.sessionTitle}</strong><small>{item.durationMinutes} 分钟 · {item.sourceReasonLabel}</small></div>{index > 0 && <button className="ghost" disabled={busy || Boolean(cockpit.activeFocus)} onClick={() => void switchNext(item.queueItemId)}>更换为本轮</button>}</li>)}</ol></section>
    </>}
    {error && <p className="inline-error">{error}</p>}
    {showLearningHelp && <LearningHelpDialog onClose={() => setShowLearningHelp(false)} returnFocusTo={helpButtonRef.current} />}
  </section>
}
