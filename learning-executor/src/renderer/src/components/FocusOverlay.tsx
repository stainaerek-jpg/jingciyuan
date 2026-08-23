import { useEffect, useRef, useState } from 'react'
import type { CompleteTaskInput, FocusSessionSnapshot, ReviewFeedback, ReviewItem, TaskExecutionItem } from '../../../shared/types'

const two = (value: number) => String(value).padStart(2, '0')
const clock = (seconds: number) => `${two(Math.floor(seconds / 60))}:${two(seconds % 60)}`
const modeLabel = { standard: '标准专注', deep: '深度专注', continuous: '连续模式', custom: '自定义' }

interface FocusOverlayProps {
  session: FocusSessionSnapshot
  task?: TaskExecutionItem
  review?: ReviewItem
  onSessionChange: (session: FocusSessionSnapshot) => void
  onClose: () => void
  onContinue: (task: TaskExecutionItem) => void
  onContinueReview?: (review: ReviewItem) => void
  onCompleted: () => void
}

export function FocusOverlay({ session, task, review, onSessionChange, onClose, onContinue, onContinueReview, onCompleted }: FocusOverlayProps) {
  const [remaining, setRemaining] = useState(session.remainingSeconds)
  const [showDetails, setShowDetails] = useState(false)
  const [showCompletion, setShowCompletion] = useState(false)
  const [breakSeconds, setBreakSeconds] = useState<number>()
  const [summary, setSummary] = useState('')
  const [evidence, setEvidence] = useState('')
  const [confusion, setConfusion] = useState('')
  const [difficulty, setDifficulty] = useState<CompleteTaskInput['difficulty']>('as_expected')
  const [extraReview, setExtraReview] = useState(false)
  const [reviewFeedback, setReviewFeedback] = useState<ReviewFeedback>('basic')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const autoFinishing = useRef(false)

  useEffect(() => {
    setRemaining(session.remainingSeconds)
    if (session.state !== 'running') return
    const syncedAt = Date.now()
    const initial = session.remainingSeconds
    const timer = window.setInterval(() => setRemaining(Math.max(0, initial - Math.floor((Date.now() - syncedAt) / 1000))), 250)
    return () => window.clearInterval(timer)
  }, [session])

  useEffect(() => {
    if (breakSeconds == null || breakSeconds <= 0) return
    const timer = window.setInterval(() => setBreakSeconds((value) => value == null ? value : Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [breakSeconds != null])

  const finish = async (normalEnd: boolean, endReason?: string) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      onSessionChange(await window.learningExecutor.finishFocus({ sessionId: session.id, normalEnd, endReason }))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (session.state === 'running' && remaining === 0 && !autoFinishing.current) {
      autoFinishing.current = true
      void finish(true, 'timer_complete')
    }
  }, [remaining, session.state])

  const pauseOrResume = async () => {
    setBusy(true)
    setError('')
    try {
      const next = session.state === 'paused'
        ? await window.learningExecutor.resumeFocus(session.id)
        : await window.learningExecutor.pauseFocus(session.id)
      onSessionChange(next)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setBusy(false)
    }
  }

  const completeTask = async () => {
    if (!task || !summary.trim()) return
    setBusy(true)
    setError('')
    try {
      await window.learningExecutor.completeTask({ taskId: task.id, summary, evidence, confusion, difficulty, extraReview })
      onCompleted()
      onClose()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setBusy(false)
    }
  }

  const completeReview = async () => {
    if (!review || !summary.trim()) return
    setBusy(true); setError('')
    try {
      await window.learningExecutor.completeReview({ reviewItemId: review.id, feedback: reviewFeedback, note: summary })
      onCompleted(); onClose()
    } catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
    finally { setBusy(false) }
  }

  const finished = session.state === 'finished'
  const restLength = session.mode === 'deep' ? 10 : 5

  return (
    <div className="focus-overlay" role="dialog" aria-modal="true" aria-label="专注计时">
      <div className="focus-backdrop" />
      <section className="focus-surface">
        {!finished ? (
          <>
            <div className="focus-topline"><span>{modeLabel[session.mode]}</span><span>{session.planName}</span></div>
            <div className={`focus-timer ${session.state}`}>
              <span>{session.state === 'paused' ? '已暂停' : '当前专注'}</span>
              <strong>{clock(remaining)}</strong>
            </div>
            <h1>{session.taskName}</h1>
            <p className="focus-purpose">{review?.taskPurpose ?? task?.purpose}</p>
            {review?.summary && <div className="current-step"><span>上次学习总结</span><strong>{review.summary}</strong></div>}
            {task?.operationRequirements[0] && <div className="current-step"><span>当前可以先做</span><strong>{task.operationRequirements[0]}</strong></div>}
            {showDetails && task && (
              <div className="focus-details">
                <div><h3>操作要求</h3><ul>{task.operationRequirements.map((item) => <li key={item}>{item}</li>)}</ul></div>
                <div><h3>完成标准</h3><ul>{task.completionCriteria.map((item) => <li key={item}>{item}</li>)}</ul></div>
              </div>
            )}
            {error && <p className="inline-error">{error}</p>}
            <div className="focus-actions">
              <button className="secondary" disabled={busy} onClick={() => void pauseOrResume()}>{session.state === 'paused' ? '继续' : '暂停'}</button>
              <button className="ghost light" onClick={() => setShowDetails((value) => !value)}>{showDetails ? '收起任务' : '查看任务内容'}</button>
              <button className="ghost light" disabled={busy} onClick={() => void finish(false, 'ended_early')}>提前结束</button>
            </div>
          </>
        ) : showCompletion && review ? (
          <div className="completion-form">
            <p className="eyebrow">复习反馈</p><h1>这次回忆得怎么样？</h1>
            <label>简短记录<span>必填</span><textarea value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="写下能回忆的重点、仍然模糊的地方，或重新练习的结果。" /></label>
            <label>掌握情况<select value={reviewFeedback} onChange={(event) => setReviewFeedback(event.target.value as ReviewFeedback)}><option value="mastered">熟练掌握 · 取消紧邻复习并延长间隔</option><option value="basic">基本掌握 · 保持原计划</option><option value="vague">有些模糊 · 3 天后复习</option><option value="forgot">无法回忆 · 次日复习</option><option value="relearn">需要重新学习 · 次日生成补救复习</option></select></label>
            {error && <p className="inline-error">{error}</p>}
            <div className="completion-actions"><button className="ghost light" onClick={() => setShowCompletion(false)}>返回</button><button className="primary" disabled={busy || !summary.trim()} onClick={() => void completeReview()}>保存复习反馈</button></div>
          </div>
        ) : showCompletion ? (
          <div className="completion-form">
            <p className="eyebrow">收尾记录</p><h1>这次学习留下了什么？</h1>
            <label>一句学习总结<span>必填</span><textarea value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="例如：我能区分明度和纯度，但实际配色时仍容易混淆。" /></label>
            <label>成果或证据<textarea value={evidence} onChange={(event) => setEvidence(event.target.value)} placeholder="作品、分析结论、实践结果或文件位置（可选）" /></label>
            <label>仍有的困惑<textarea value={confusion} onChange={(event) => setConfusion(event.target.value)} placeholder="不清楚的地方（可选）" /></label>
            <div className="completion-options">
              <label>实际难度<select value={difficulty} onChange={(event) => setDifficulty(event.target.value as CompleteTaskInput['difficulty'])}><option value="easier">比预计容易</option><option value="as_expected">符合预计</option><option value="harder">比预计困难</option></select></label>
              <label className="checkbox-line"><input type="checkbox" checked={extraReview} onChange={(event) => setExtraReview(event.target.checked)} />需要额外复习</label>
            </div>
            {error && <p className="inline-error">{error}</p>}
            <div className="completion-actions"><button className="ghost light" onClick={() => setShowCompletion(false)}>返回</button><button className="primary" disabled={busy || !summary.trim()} onClick={() => void completeTask()}>完成整个任务</button></div>
          </div>
        ) : breakSeconds != null ? (
          <div className="break-view"><p className="eyebrow">把注意力放松一下</p><strong>{clock(breakSeconds)}</strong><h1>{breakSeconds ? '休息中' : '休息完成'}</h1><button className="secondary" onClick={() => setBreakSeconds(undefined)}>{breakSeconds ? '跳过休息' : '返回任务'}</button></div>
        ) : (
          <div className="focus-finished">
            <div className="finished-mark">✓</div><p className="eyebrow">本次专注结束</p><h1>{session.taskName}</h1>
            <strong className="actual-time">{clock(session.actualSeconds ?? session.elapsedSeconds)}</strong><span>真实专注时间</span>
            <div className="finish-choices">
              <button className="primary" disabled={!task && !review} onClick={() => setShowCompletion(true)}>{review ? '复习已完成' : '任务已完成'}</button>
              <button className="secondary" disabled={!task && !review} onClick={() => review ? onContinueReview?.(review) : task && onContinue(task)}>还需要继续</button>
              <button className="ghost light" onClick={() => setBreakSeconds(restLength * 60)}>休息 {restLength} 分钟</button>
              <button className="ghost light" onClick={onClose}>今天先到这里</button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
