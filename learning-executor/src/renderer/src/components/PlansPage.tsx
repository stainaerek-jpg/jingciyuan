import { useEffect, useState } from 'react'
import type { PlanListItem, PlanWorkspace, SchedulePreview, TaskExecutionItem } from '../../../shared/types'

const localDate = () => {
  const value = new Date()
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

const taskStatus: Record<TaskExecutionItem['status'], string> = {
  not_started: '未开始', in_progress: '进行中', completed: '已完成', deferred: '已延后', skipped: '已跳过'
}

interface PlansPageProps {
  plans: PlanListItem[]
  refreshSignal: number
  onOpenTask: (task: TaskExecutionItem) => void
  onChanged: () => void
}

export function PlansPage({ plans, refreshSignal, onOpenTask, onChanged }: PlansPageProps) {
  const [selectedPlanId, setSelectedPlanId] = useState(plans[0]?.id ?? '')
  const [workspace, setWorkspace] = useState<PlanWorkspace>()
  const [error, setError] = useState('')
  const [busyTask, setBusyTask] = useState('')
  const [showPause, setShowPause] = useState(false)
  const [plannedResumeDate, setPlannedResumeDate] = useState('')
  const [pauseReviews, setPauseReviews] = useState(false)
  const [preview, setPreview] = useState<SchedulePreview>()
  const [busyPlan, setBusyPlan] = useState(false)

  useEffect(() => {
    if (!selectedPlanId && plans[0]) setSelectedPlanId(plans[0].id)
  }, [plans, selectedPlanId])

  useEffect(() => {
    if (!selectedPlanId) return
    window.learningExecutor.getPlanWorkspace(selectedPlanId)
      .then((value) => { setWorkspace(value); setError('') })
      .catch((caught) => setError(caught instanceof Error ? caught.message : String(caught)))
  }, [selectedPlanId, refreshSignal])

  const moveToday = async (task: TaskExecutionItem) => {
    setBusyTask(task.id)
    try {
      await window.learningExecutor.moveTask({ taskId: task.id, localDate: localDate() })
      setWorkspace(await window.learningExecutor.getPlanWorkspace(selectedPlanId))
      onChanged()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setBusyTask('')
    }
  }

  const pause = async () => {
    if (!workspace) return
    setBusyPlan(true)
    try {
      setWorkspace(await window.learningExecutor.pausePlan({ planId: workspace.id, plannedResumeDate: plannedResumeDate || undefined, pauseReviews }))
      setShowPause(false); onChanged()
    } catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
    finally { setBusyPlan(false) }
  }

  const previewResume = async () => {
    if (!workspace) return
    try { setPreview(await window.learningExecutor.previewResumePlan({ planId: workspace.id, resumedDate: localDate() })) }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
  }

  const confirmResume = async () => {
    if (!preview) return
    setBusyPlan(true)
    try {
      await window.learningExecutor.confirmSchedule(preview.id)
      setPreview(undefined); setWorkspace(await window.learningExecutor.getPlanWorkspace(selectedPlanId)); onChanged()
    } catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
    finally { setBusyPlan(false) }
  }

  return (
    <section className="page plans-page">
      <header className="page-header">
        <div><p className="eyebrow">完整路线</p><h1>学习计划</h1><p>查看阶段、周目标和已经拆分的每日任务。</p></div>
        {plans.length > 1 && <select value={selectedPlanId} onChange={(event) => setSelectedPlanId(event.target.value)}>
          {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
        </select>}
      </header>
      {error && <p className="inline-error">{error}</p>}
      {!workspace ? <div className="loading-card">正在读取计划结构…</div> : (
        <>
          <article className="plan-hero" style={{ '--plan-color': workspace.color ?? '#345c49' } as React.CSSProperties}>
            <div><p className="eyebrow">{workspace.status} · {workspace.startDate} — {workspace.expectedEndDate}</p><h2>{workspace.name}</h2><p>{workspace.purpose}</p><div className="plan-control-actions">{workspace.status === 'paused' ? <button className="primary" onClick={() => void previewResume()}>恢复计划</button> : <button className="secondary" onClick={() => setShowPause(true)}>暂停计划</button>}{workspace.pause?.plannedResumeDate && <span>预计 {workspace.pause.plannedResumeDate} 恢复</span>}{workspace.pause?.pauseReviews && <span>复习也已暂停</span>}</div></div>
            <div className="plan-outcomes"><strong>最终成果</strong><ul>{workspace.finalOutcomes.map((item) => <li key={item}>{item}</li>)}</ul></div>
          </article>
          <div className="stage-list">
            {workspace.stages.map((stage, stageIndex) => (
              <details key={stage.id} open={stageIndex === 0}>
                <summary><div><span>S{stageIndex + 1}</span><div><strong>{stage.name}</strong><small>第 {stage.startWeek}—{stage.endWeek} 周</small></div></div><p>{stage.purpose}</p></summary>
                <div className="stage-content">
                  {stage.weeks.map((week) => (
                    <section className="week-block" key={week.id}>
                      <div className="week-heading"><div><span>W{week.weekIndex}</span><h3>{week.name}</h3></div><p>{week.objectives.join(' · ')}</p></div>
                      <div className="plan-task-list">
                        {week.tasks.map((task) => (
                          <article className={busyTask === task.id ? 'plan-task busy-item' : 'plan-task'} key={task.id}>
                            <button className="plan-task-main" onClick={() => onOpenTask(task)}>
                              <span className={`task-status ${task.status}`}>{taskStatus[task.status]}</span>
                              <strong>{task.name}</strong>
                              <small>{task.currentDate ?? '未排期'} · {task.estimatedMinutes} 分钟 · 已专注 {Math.floor(task.actualFocusSeconds / 60)} 分钟</small>
                            </button>
                            {workspace.status !== 'paused' && !['completed', 'skipped'].includes(task.status) && task.currentDate !== localDate() &&
                              <button className="secondary small-button" onClick={() => void moveToday(task)}>加入今日</button>}
                          </article>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </>
      )}
      {showPause && workspace && <div className="modal-layer"><button className="modal-backdrop" aria-label="关闭" onClick={() => setShowPause(false)} /><section className="focus-setup"><div className="modal-title-row"><div><p className="eyebrow">安全中断</p><h2>暂停“{workspace.name}”</h2></div><button className="close-button" onClick={() => setShowPause(false)}>×</button></div><p className="setup-purpose">暂停会隐藏未完成的普通任务，但保留成果、完成记录和专注数据。默认仍继续复习。</p><label className="form-line">预计恢复日期（可选）<input type="date" min={localDate()} value={plannedResumeDate} onChange={(event) => setPlannedResumeDate(event.target.value)} /></label><label className="checkbox-line form-line"><input type="checkbox" checked={pauseReviews} onChange={(event) => setPauseReviews(event.target.checked)} />同时暂停复习</label><div className="modal-actions"><button className="secondary" onClick={() => setShowPause(false)}>取消</button><button className="primary" disabled={busyPlan} onClick={() => void pause()}>确认暂停</button></div></section></div>}
      {preview && <div className="modal-layer"><button className="modal-backdrop" aria-label="关闭" onClick={() => setPreview(undefined)} /><section className="schedule-preview-modal"><div className="modal-title-row"><div><p className="eyebrow">恢复前预览</p><h2>恢复“{preview.planName}”</h2></div><button className="close-button" onClick={() => setPreview(undefined)}>×</button></div><div className="resume-summary"><strong>整体顺延 {preview.shiftDays ?? 0} 天</strong><span>新的计划日期：{preview.newStartDate} — {preview.newExpectedEndDate}</span><span>调整 {preview.moves.filter((item) => item.entityKind === 'task').length} 个未完成任务 · {preview.moves.filter((item) => item.entityKind === 'review').length} 个复习</span></div><div className="schedule-moves">{preview.moves.map((item) => <div key={`${item.entityKind}-${item.entityId}`}><strong>{item.name}</strong><span>{item.fromDate} → {item.toDate}</span><small>{item.entityKind === 'task' ? '任务' : '复习'}</small></div>)}</div><div className="modal-actions"><button className="secondary" onClick={() => setPreview(undefined)}>取消</button><button className="primary" disabled={busyPlan} onClick={() => void confirmResume()}>确认恢复并顺延</button></div></section></div>}
    </section>
  )
}
