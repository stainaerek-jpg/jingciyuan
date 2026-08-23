import { useEffect, useRef, useState } from 'react'
import type { CapabilityAssessmentResult, FocusSessionSnapshot, GuidedCompletionResult, GuidedFeedbackResult, GuidedSessionItem } from '../../../shared/types'

const two = (value: number) => String(value).padStart(2, '0')
const clock = (seconds: number) => `${two(Math.floor(seconds / 60))}:${two(seconds % 60)}`
const resultLabels: Array<{ value: CapabilityAssessmentResult; label: string }> = [
  { value: 'mastered', label: '可以独立完成' },
  { value: 'passed_with_hint', label: '需要提示才能完成' },
  { value: 'needs_reinforcement', label: '仍需强化练习' },
  { value: 'failed', label: '暂时无法完成' },
  { value: 'skipped', label: '跳过本次评估' }
]

interface Props {
  focus: FocusSessionSnapshot
  item: GuidedSessionItem
  onFocusChange: (focus: FocusSessionSnapshot) => void
  onClose: () => void
  onContinue: () => Promise<void>
  onChanged: () => void
}

export function GuidedFocusOverlay({ focus, item, onFocusChange, onClose, onContinue, onChanged }: Props) {
  const [remaining, setRemaining] = useState(focus.remainingSeconds)
  const [stage, setStage] = useState<'focus' | 'feedback' | 'done'>('focus')
  const [completion, setCompletion] = useState<GuidedCompletionResult>()
  const [feedbackResult, setFeedbackResult] = useState<CapabilityAssessmentResult>('mastered')
  const [evidence, setEvidence] = useState('')
  const [feedbackNote, setFeedbackNote] = useState('')
  const [savedFeedback, setSavedFeedback] = useState<GuidedFeedbackResult>()
  const [showMaterial, setShowMaterial] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const autoArchive = useRef(false)

  useEffect(() => {
    setRemaining(focus.remainingSeconds)
    if (focus.state !== 'running') return
    const initial = focus.remainingSeconds
    const syncedAt = Date.now()
    const timer = window.setInterval(() => setRemaining(Math.max(0, initial - Math.floor((Date.now() - syncedAt) / 1000))), 250)
    return () => window.clearInterval(timer)
  }, [focus])

  const archive = async () => {
    if (busy || autoArchive.current) return
    autoArchive.current = true; setBusy(true); setError('')
    try {
      const result = await window.learningExecutor.finishGuidedSession({ sessionId: focus.id, completionToken: crypto.randomUUID() })
      setCompletion(result); setStage(result.requiresFeedback ? 'feedback' : 'done'); onChanged()
    } catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)); autoArchive.current = false }
    finally { setBusy(false) }
  }

  useEffect(() => { if (focus.state === 'running' && remaining === 0) void archive() }, [remaining, focus.state])

  const pauseOrResume = async () => {
    setBusy(true); setError('')
    try { onFocusChange(focus.state === 'paused' ? await window.learningExecutor.resumeFocus(focus.id) : await window.learningExecutor.pauseFocus(focus.id)) }
    catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
    finally { setBusy(false) }
  }

  const submitFeedback = async () => {
    if (item.outputRequirement.required && !evidence.trim()) return
    setBusy(true); setError('')
    try {
      const result = await window.learningExecutor.submitGuidedFeedback({ queueItemId: item.queueItemId, result: feedbackResult, evidenceText: evidence, feedback: feedbackNote })
      setSavedFeedback(result); setStage('done'); onChanged()
    } catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) }
    finally { setBusy(false) }
  }

  const continueNext = async () => { onClose(); await onContinue() }
  const progress = savedFeedback ?? completion
  return <div className="focus-overlay guided-focus-overlay" role="dialog" aria-modal="true" aria-label="能力课程专注">
    <div className="focus-backdrop" />
    <section className="focus-surface guided-focus-surface">
      {stage === 'focus' ? <>
        <div className="guided-context"><span>{item.courseName}</span><span>{item.capabilityGroupName}</span><span>{item.capabilityName}</span></div>
        <div className={`focus-timer ${focus.state}`}><span>{focus.state === 'paused' ? '已暂停' : '当前学习周期'}</span><strong>{clock(remaining)}</strong></div>
        <p className="eyebrow">第 {item.sessionPosition} / {item.sessionTotal} 周期</p><h1>{item.sessionTitle}</h1><p className="focus-purpose">{item.objective}</p>
        <div className="guided-steps"><h3>本轮操作</h3><ol>{item.instructions.map((step) => <li key={step}>{step}</li>)}</ol></div>
        {showMaterial && <div className="guided-material"><h3>学习材料</h3><pre>{JSON.stringify(item.material, null, 2)}</pre></div>}
        {error && <p className="inline-error">{error}</p>}
        <div className="focus-actions"><button className="secondary" disabled={busy} onClick={() => void pauseOrResume()}>{focus.state === 'paused' ? '继续' : '暂停'}</button><button className="ghost light" onClick={() => setShowMaterial((value) => !value)}>{showMaterial ? '收起材料' : '查看材料'}</button><button className="ghost light" disabled={busy} onClick={() => void archive()}>提交本轮结果</button></div>
      </> : stage === 'feedback' ? <div className="guided-feedback-form">
        <p className="eyebrow">即时反馈 · {item.feedback?.mode ?? '成果确认'}</p><h1>{item.outputRequirement.prompt ?? '这次能够独立完成吗？'}</h1>
        {item.feedback?.criteria?.length ? <div className="feedback-criteria"><h3>通过标准</h3>{item.feedback.criteria.map((criterion) => <label key={criterion}><input type="checkbox" />{criterion}</label>)}</div> : null}
        {item.feedback?.referenceAnswer && <details><summary>查看参考结构</summary><p>{item.feedback.referenceAnswer}</p></details>}
        {item.outputRequirement.required && <label>本轮成果<span>必填</span><textarea value={evidence} onChange={(event) => setEvidence(event.target.value)} placeholder="粘贴文字结果、文件位置或成果说明。" /></label>}
        <label>反馈结果<select value={feedbackResult} onChange={(event) => setFeedbackResult(event.target.value as CapabilityAssessmentResult)}>{resultLabels.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label>
        <label>补充说明<textarea value={feedbackNote} onChange={(event) => setFeedbackNote(event.target.value)} placeholder="可选；普通学习周期不要求写日志。" /></label>
        {error && <p className="inline-error">{error}</p>}<button className="primary" disabled={busy || (item.outputRequirement.required && !evidence.trim())} onClick={() => void submitFeedback()}>保存反馈并推进</button>
      </div> : <div className="guided-done"><div className="finished-mark">✓</div><p className="eyebrow">本轮学习已存档</p><h1>{item.sessionTitle}</h1><p>真实专注时间已保留，课程队列已定位到下一周期。</p>{progress && <div className="progress-change"><span>总体能力进度</span><strong>{progress.progressBefore}% → {progress.progressAfter}%</strong></div>}{savedFeedback && <p className="result-message">反馈结果：{resultLabels.find((option) => option.value === savedFeedback.result)?.label}</p>}<div className="finish-choices"><button className="primary" onClick={() => void continueNext()}>继续下一轮</button><button className="secondary" onClick={onClose}>结束今天的学习</button></div></div>}
    </section>
  </div>
}
