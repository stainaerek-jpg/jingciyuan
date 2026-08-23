import { useEffect, useState } from 'react'
import type { ReviewItem, SchedulePreview, TaskExecutionItem, TodayWorkspace } from '../../../shared/types'
import { TaskCard } from './TaskCard'
import { ReviewCard } from './ReviewsPage'

const localDate = () => {
  const value = new Date()
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

const nextDate = (value: string) => {
  const date = new Date(`${value}T12:00:00`)
  date.setDate(date.getDate() + 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

interface TodayPageProps {
  refreshSignal: number
  onOpenTask: (task: TaskExecutionItem) => void
  onStartTask: (task: TaskExecutionItem) => void
  onWorkspace: (workspace: TodayWorkspace) => void
  onStartReview: (item: ReviewItem, minutes?: number) => void
}

export function TodayPage({ refreshSignal, onOpenTask, onStartTask, onWorkspace, onStartReview }: TodayPageProps) {
  const [workspace, setWorkspace] = useState<TodayWorkspace>()
  const [error, setError] = useState('')
  const [busyTask, setBusyTask] = useState('')
  const [preview, setPreview] = useState<SchedulePreview>()
  const [customDates, setCustomDates] = useState<Record<string, string>>({})
  const today = localDate()

  const load = async () => {
    try {
      const result = await window.learningExecutor.getToday(today)
      setWorkspace(result)
      onWorkspace(result)
      setError('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    }
  }

  useEffect(() => { void load() }, [refreshSignal])

  const move = async (task: TaskExecutionItem, date: string) => {
    setBusyTask(task.id)
    try {
      const result = await window.learningExecutor.moveTask({ taskId: task.id, localDate: date })
      if (date === today) {
        setWorkspace(result)
        onWorkspace(result)
      } else await load()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setBusyTask('')
    }
  }

  const skip = async (task: TaskExecutionItem) => {
    setBusyTask(task.id)
    try {
      await window.learningExecutor.skipTask(task.id)
      await load()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setBusyTask('')
    }
  }

  const nextStudyDay = async (task: TaskExecutionItem) => {
    setBusyTask(task.id)
    try { await window.learningExecutor.moveTaskToNextStudyDay({ taskId: task.id, fromDate: today }); await load() }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
    finally { setBusyTask('') }
  }

  const redistribute = async (planId: string) => {
    try { setPreview(await window.learningExecutor.previewRedistributeOverdue({ planId, localDate: today })) }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
  }

  const confirmPreview = async () => {
    if (!preview) return
    try { await window.learningExecutor.confirmSchedule(preview.id); setPreview(undefined); await load() }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
  }

  if (!workspace) return <section className="page"><div className="loading-card">正在读取今日任务…</div></section>

  const openTasks = workspace.tasks.filter((task) => task.status !== 'completed' && task.status !== 'skipped')
  const completedTasks = workspace.tasks.filter((task) => task.status === 'completed')

  return (
    <section className="page today-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{workspace.localDate}</p>
          <h1>今天想先跨过哪一块？</h1>
          <p>目标全部摆在这里，顺序由你决定。</p>
        </div>
      </header>
      <div className="metric-grid today-metrics">
        <div><strong>{workspace.totals.taskCount}</strong><span>今日任务</span></div>
        <div><strong>{workspace.totals.completedCount}</strong><span>已完成</span></div>
        <div><strong>{workspace.totals.estimatedMinutes}</strong><span>预计分钟</span></div>
        <div><strong>{Math.floor(workspace.totals.focusedSeconds / 60)}</strong><span>已专注分钟</span></div>
      </div>
      {error && <p className="inline-error">{error}</p>}
      {workspace.planResumeNotices.length > 0 && <div className="resume-notices">{workspace.planResumeNotices.map((notice) => <div key={notice.planId}><strong>{notice.planName}</strong><span>预计今天恢复，请到“学习计划”确认恢复和顺延预览。</span></div>)}</div>}
      {(workspace.overdueReviews.length > 0 || workspace.dueReviews.length > 0) && <section className="subsection review-today-section"><div className="section-heading"><div><p className="eyebrow">今日复习</p><h2>到期内容不会被普通任务淹没</h2></div><span>{workspace.overdueReviews.length} 项逾期 · {workspace.dueReviews.length} 项今日</span></div>
        <div className="review-grid">{[...workspace.overdueReviews, ...workspace.dueReviews].map((item) => <ReviewCard key={item.id} item={item} onStart={onStartReview} onChanged={() => void load()} />)}</div>
      </section>}
      {workspace.overdueTasks.length > 0 && <section className="subsection overdue-section"><div className="section-heading"><div><p className="eyebrow">逾期任务</p><h2>错过的任务需要重新决定</h2></div></div>
        {[...new Map(workspace.overdueTasks.map((task) => [task.planId, task])).values()].map((task) => <button className="secondary redistribute-button" key={task.planId} onClick={() => void redistribute(task.planId)}>预览“{task.planName}”本周自动均摊</button>)}
        <div className="overdue-list">{workspace.overdueTasks.map((task) => <article key={task.id} className={busyTask === task.id ? 'overdue-row busy-item' : 'overdue-row'}><button className="overdue-main" onClick={() => onOpenTask(task)}><strong>{task.name}</strong><span>{task.planName} · 原排期 {task.currentDate} · {task.estimatedMinutes} 分钟</span></button><div className="overdue-actions"><button className="primary" onClick={() => void move(task, today)}>加入今天</button><button className="secondary" onClick={() => void nextStudyDay(task)}>下个学习日</button><label><input type="date" value={customDates[task.id] ?? today} onChange={(event) => setCustomDates((value) => ({ ...value, [task.id]: event.target.value }))} /><button className="ghost" onClick={() => void move(task, customDates[task.id] ?? today)}>指定日期</button></label><button className="ghost danger-text" onClick={() => void skip(task)}>跳过</button></div></article>)}</div>
      </section>}
      {openTasks.length > 0 ? (
        <div className="task-pool">
          {openTasks.map((task) => (
            <div className={busyTask === task.id ? 'busy-item' : ''} key={task.id}>
              <TaskCard task={task} context="today" onOpen={onOpenTask} onStart={onStartTask}
                onDefer={(item) => void move(item, nextDate(today))} onSkip={(item) => void skip(item)} />
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state compact-empty">
          <div className="empty-symbol">✓</div>
          <h2>{workspace.tasks.length ? '今天的任务已经收好' : '今天尚未排入任务'}</h2>
          <p>{completedTasks.length
            ? '今天没有待办任务，已完成内容与学习证据保存在下方。'
            : (workspace.upcomingTasks.length
                ? '计划还没到开始日。你可以从下面提前挑一项加入今天。'
                : '导入计划或把未来任务移动到今天后，就能开始专注。')}
          </p>
        </div>
      )}
      {workspace.upcomingTasks.length > 0 && (
        <section className="subsection">
          <div className="section-heading"><div><p className="eyebrow">未来任务</p><h2>想现在开始，也可以</h2></div><span>提前开始不会改写原始建议日期</span></div>
          <div className="task-pool upcoming-pool">
            {workspace.upcomingTasks.map((task) => (
              <div className={busyTask === task.id ? 'busy-item' : ''} key={task.id}>
                <TaskCard task={task} context="upcoming" onOpen={onOpenTask} onMoveToday={(item) => void move(item, today)} />
              </div>
            ))}
          </div>
        </section>
      )}
      {completedTasks.length > 0 && (
        <section className="subsection completed-section">
          <div className="section-heading"><div><p className="eyebrow">今日完成</p><h2>已经留下的证据</h2></div></div>
          <div className="task-pool completed-pool">
            {completedTasks.map((task) => <TaskCard key={task.id} task={task} context="today" onOpen={onOpenTask} />)}
          </div>
        </section>
      )}
      {preview && <div className="modal-layer"><button className="modal-backdrop" aria-label="关闭" onClick={() => setPreview(undefined)} /><section className="schedule-preview-modal"><div className="modal-title-row"><div><p className="eyebrow">写入前预览</p><h2>{preview.planName} · 本周自动均摊</h2></div><button className="close-button" onClick={() => setPreview(undefined)}>×</button></div><p>将调整 {preview.moves.length} 项任务。原始建议日期保持不变。</p><div className="schedule-moves">{preview.moves.map((item) => <div key={item.entityId}><strong>{item.name}</strong><span>{item.fromDate} → {item.toDate}</span><small>{item.estimatedMinutes ?? 0} 分钟</small></div>)}</div><div className="modal-actions"><button className="secondary" onClick={() => setPreview(undefined)}>取消</button><button className="primary" onClick={() => void confirmPreview()}>确认写入排期</button></div></section></div>}
    </section>
  )
}
