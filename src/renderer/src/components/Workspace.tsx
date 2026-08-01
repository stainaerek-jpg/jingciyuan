import { useEffect, useMemo, useRef, useState } from 'react'
import { buildBasicSummary, defaultAnswerFor, isAnswered, STAGE_BY_ID, STAGES, stageIndex } from '../../../shared/stages'
import type { AiAction, AiAssistResponse, AiStructuredResult, AnswerMap, AnswerValue, ConflictItem, InspirationItem, StageId, StageStatus } from '../../../shared/types'
import { readableError, useAppStore } from '../store'
import { QuestionInput } from './QuestionInput'

const statusLabel: Record<StageStatus, string> = {
  not_started: '未开始',
  in_progress: '进行中',
  waiting_confirmation: '等待确认',
  completed: '已完成',
  affected: '受前置影响'
}

export function Workspace(): React.JSX.Element {
  const { activeCharacter, setActiveCharacter, setPage, refreshCharacters, setNotice } = useAppStore()
  const [stageId, setStageId] = useState<StageId>(activeCharacter?.currentStage ?? 'seed')
  const [questionIndex, setQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<AnswerMap>({})
  const [inspirations, setInspirations] = useState<InspirationItem[]>([])
  const [conflicts, setConflicts] = useState<ConflictItem[]>([])
  const [aiResponse, setAiResponse] = useState<AiAssistResponse | null>(null)
  const [lastAiAction, setLastAiAction] = useState<AiAction>('suggest')
  const [aiLoading, setAiLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const dirtyRef = useRef(false)

  const stage = STAGE_BY_ID[stageId]
  const record = activeCharacter?.stages.find((item) => item.stageId === stageId)
  const question = stage.questions[Math.min(questionIndex, stage.questions.length - 1)]

  useEffect(() => {
    if (!activeCharacter) return
    const next = activeCharacter.stages.find((item) => item.stageId === stageId)
    if (!next) return
    setAnswers(next.answers)
    setInspirations(next.inspirations)
    setConflicts(next.conflicts)
    setQuestionIndex(0)
    setAiResponse(null)
    dirtyRef.current = false
  }, [activeCharacter?.id, stageId])

  useEffect(() => {
    if (!activeCharacter || !record || !dirtyRef.current) return
    const timer = window.setTimeout(() => {
      const status: StageStatus = JSON.stringify(answers) === JSON.stringify(record.confirmed)
        ? record.status
        : 'waiting_confirmation'
      void window.jingciyuan.characters.saveStage({
        characterId: activeCharacter.id,
        stageId,
        answers,
        confirmed: record.confirmed,
        summary: record.summary,
        status,
        conflicts,
        inspirations
      }).then(setActiveCharacter).catch((error) => setNotice({ kind: 'error', text: `自动保存失败：${readableError(error)}` }))
      dirtyRef.current = false
    }, 600)
    return () => window.clearTimeout(timer)
  }, [answers, activeCharacter, conflicts, inspirations, record, setNotice, stageId])

  const formalSummary = useMemo(() => {
    if (!activeCharacter) return []
    return STAGES.map((definition) => ({ definition, record: activeCharacter.stages.find((item) => item.stageId === definition.id)! }))
  }, [activeCharacter])

  if (!activeCharacter || !record) {
    return <div className="empty-state"><p>没有打开的角色。</p><button onClick={() => setPage('home')}>返回首页</button></div>
  }

  const changeAnswer = (value: AnswerValue): void => {
    dirtyRef.current = true
    setAnswers((current) => ({ ...current, [question.id]: value }))
  }

  const savePayload = (status: StageStatus, confirmed: AnswerMap, summary: string) => {
    return window.jingciyuan.characters.saveStage({
      characterId: activeCharacter.id,
      stageId,
      answers,
      confirmed,
      summary,
      status,
      conflicts,
      inspirations
    })
  }

  const navigateStage = async (nextStageId: StageId): Promise<void> => {
    try {
      if (dirtyRef.current) {
        const status: StageStatus = JSON.stringify(answers) === JSON.stringify(record.confirmed) ? record.status : 'waiting_confirmation'
        await savePayload(status, record.confirmed, record.summary)
        dirtyRef.current = false
      }
      setStageId(nextStageId)
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    }
  }

  const confirmStage = async (): Promise<void> => {
    const missing = stage.questions.filter((item) => item.required && !isAnswered(answers[item.id]))
    if (missing.length > 0) {
      setQuestionIndex(stage.questions.indexOf(missing[0]))
      setNotice({ kind: 'info', text: `请先回答必填问题：${missing[0].prompt}` })
      return
    }
    setSaving(true)
    try {
      const summary = aiResponse?.result.summary?.trim() || buildBasicSummary(stageId, answers)
      let character = await savePayload('completed', answers, summary)
      if (stageId === 'generation' && typeof answers.finalName === 'string' && answers.finalName.trim() && answers.finalName.trim() !== character.name) {
        character = await window.jingciyuan.characters.rename(character.id, answers.finalName)
      }
      setActiveCharacter(character)
      dirtyRef.current = false
      await refreshCharacters()
      const nextIndex = stageIndex(stageId) + 1
      if (nextIndex < STAGES.length) setStageId(STAGES[nextIndex].id)
      setNotice({ kind: 'success', text: `${stage.title}已确认。后续阶段会继承这次结果。` })
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    } finally {
      setSaving(false)
    }
  }

  const skipStage = async (): Promise<void> => {
    try {
      const character = await savePayload(Object.keys(answers).length > 0 ? 'waiting_confirmation' : 'in_progress', record.confirmed, record.summary)
      setActiveCharacter(character)
      dirtyRef.current = false
      const next = STAGES[stageIndex(stageId) + 1]
      if (next) setStageId(next.id)
      setNotice({ kind: 'info', text: '已保留当前内容并暂时跳过。' })
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    }
  }

  const saveAndExit = async (): Promise<void> => {
    setSaving(true)
    try {
      const status: StageStatus = JSON.stringify(answers) === JSON.stringify(record.confirmed) ? record.status : 'waiting_confirmation'
      await savePayload(status, record.confirmed, record.summary)
      await refreshCharacters()
      setActiveCharacter(null)
      setPage('home')
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    } finally {
      setSaving(false)
    }
  }

  const runAi = async (action: AiAction): Promise<void> => {
    setAiLoading(true)
    setLastAiAction(action)
    try {
      if (dirtyRef.current) {
        await savePayload('waiting_confirmation', record.confirmed, record.summary)
        dirtyRef.current = false
      }
      const response = await window.jingciyuan.ai.assist({
        characterId: activeCharacter.id,
        stageId,
        action,
        focus: `${question.prompt}\n当前回答：${String(answers[question.id] ?? '')}`
      })
      setAiResponse(response)
      if (action === 'conflict' && response.result.conflicts.length > 0) {
        const merged = [...conflicts]
        for (const conflict of response.result.conflicts) if (!merged.some((item) => item.title === conflict.title)) merged.push(conflict)
        setConflicts(merged)
        dirtyRef.current = true
      }
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    } finally {
      setAiLoading(false)
    }
  }

  const adopt = (content: string): void => {
    changeAnswer(content)
    setNotice({ kind: 'info', text: '已放入当前回答草稿；确认阶段前仍可继续修改。' })
  }

  const saveInspiration = async (content: string, title = 'AI 灵感'): Promise<void> => {
    const item: InspirationItem = { id: crypto.randomUUID(), title, content, source: 'ai', createdAt: new Date().toISOString() }
    const next = [...inspirations, item]
    setInspirations(next)
    dirtyRef.current = true
    setNotice({ kind: 'success', text: '已保存为灵感碎片，不会进入正式设定。' })
  }

  return (
    <div className="workspace">
      <aside className="stage-sidebar">
        <div className="workspace-character">
          <small>正在创建</small>
          <strong>{activeCharacter.name}</strong>
          <span>{activeCharacter.completedCount}/8 阶段已完成</span>
        </div>
        <div className="stage-nav">
          {STAGES.map((definition) => {
            const item = activeCharacter.stages.find((stage) => stage.stageId === definition.id)!
            return (
              <button key={definition.id} className={`${definition.id === stageId ? 'active' : ''} status-${item.status}`} onClick={() => void navigateStage(definition.id)}>
                <i>{item.status === 'completed' ? '✓' : definition.number}</i>
                <span><strong>{definition.title}</strong><small>{statusLabel[item.status]} · v{item.version}</small></span>
              </button>
            )
          })}
        </div>
        <button className="save-exit" disabled={saving} onClick={() => void saveAndExit()}>保存并退出</button>
      </aside>

      <section className="interaction-pane">
        <div className="stage-heading">
          <div><p>阶段 {stage.number} / 8</p><h1>{stage.title}</h1><span>{stage.goal}</span></div>
          <div className="question-count">{questionIndex + 1} / {stage.questions.length}</div>
        </div>
        {record.status === 'affected' && <div className="affected-banner"><strong>前置设定已改变</strong><span>这里的内容仍被完整保留。请复核后重新确认，不会自动删除。</span></div>}
        <div className="question-progress"><i style={{ width: `${(questionIndex + 1) / stage.questions.length * 100}%` }} /></div>

        <article className="question-panel">
          <div className="question-label">{question.required ? '核心问题' : '引导问题'}</div>
          <h2>{question.prompt}</h2>
          {question.help && <p>{question.help}</p>}
          <QuestionInput question={question} value={answers[question.id] ?? defaultAnswerFor(question.type)} onChange={changeAnswer} />
          <div className="question-navigation">
            <button disabled={questionIndex === 0} onClick={() => setQuestionIndex((value) => Math.max(0, value - 1))}>← 上一题</button>
            {questionIndex < stage.questions.length - 1
              ? <button className="primary" onClick={() => setQuestionIndex((value) => Math.min(stage.questions.length - 1, value + 1))}>下一题 →</button>
              : <button className="primary" disabled={saving} onClick={() => void confirmStage()}>{saving ? '正在保存…' : '确认本阶段'}</button>}
          </div>
        </article>

        {aiResponse && <AiPanel response={aiResponse} loading={aiLoading} onAdopt={adopt} onRegenerate={() => void runAi(lastAiAction)} onIgnore={() => setAiResponse(null)} onInspiration={(content, title) => void saveInspiration(content, title)} />}

        <div className="assist-bar">
          <button disabled={aiLoading} onClick={() => void runAi('followup')}>继续问我</button>
          <button disabled={aiLoading} onClick={() => void runAi('suggest')}>我说不清楚</button>
          <button disabled={aiLoading} onClick={() => void runAi('directions')}>给我三个方向</button>
          <button disabled={aiLoading} onClick={() => void runAi('suggest')}>根据已有内容建议</button>
          {stageId === 'expression' && <button disabled={aiLoading} onClick={() => void runAi('roleplay')}>模拟她的反应</button>}
          <button disabled={aiLoading} onClick={() => void runAi('conflict')}>检查冲突</button>
          <button onClick={() => void skipStage()}>暂时跳过</button>
        </div>
      </section>

      <aside className="summary-sidebar">
        <div className="summary-heading"><span>实时摘要</span><small>仅显示已确认内容</small></div>
        <div className="one-liner">{activeCharacter.summary}</div>
        <div className="completion-block">
          <div><strong>{activeCharacter.completedCount}/8</strong><span>完成阶段</span></div>
          <div><strong>{activeCharacter.conflictCount + conflicts.filter((item) => !item.resolved).length}</strong><span>冲突提示</span></div>
        </div>
        <div className="summary-sections">
          {formalSummary.map(({ definition, record: item }) => (
            <section key={definition.id} className={item.summary ? '' : 'empty'}>
              <h3>{definition.title}</h3>
              <p>{item.summary || '尚未确定'}</p>
            </section>
          ))}
        </div>
        {inspirations.length > 0 && <div className="inspiration-count">已保存 {inspirations.length} 条本阶段灵感碎片</div>}
      </aside>
    </div>
  )
}

function AiPanel({ response, loading, onAdopt, onRegenerate, onIgnore, onInspiration }: {
  response: AiAssistResponse
  loading: boolean
  onAdopt: (content: string) => void
  onRegenerate: () => void
  onIgnore: () => void
  onInspiration: (content: string, title?: string) => void
}): React.JSX.Element {
  const result: AiStructuredResult = response.result
  const [editable, setEditable] = useState(result.roleplay?.line ?? result.suggestions[0]?.content ?? result.summary ?? result.message)
  const [rating, setRating] = useState('')
  useEffect(() => setEditable(result.roleplay?.line ?? result.suggestions[0]?.content ?? result.summary ?? result.message), [result])
  const roleplayRecord = result.roleplay ? `AI 原文：${result.roleplay.line}\n用户评价：${rating || '未评价'}\n用户修改：${editable}` : editable
  return (
    <section className="ai-panel">
      <div className="ai-panel-head">
        <div><span className={`mode-badge mode-${response.mode}`}>{response.mode === 'ai' ? 'AI 共创' : '基础引导'}</span><strong>{result.title}</strong></div>
        <button onClick={onIgnore}>忽略 ×</button>
      </div>
      {response.fallbackReason && <div className="fallback-note">{response.fallbackReason}</div>}
      <p>{result.message}</p>
      {result.questions.length > 0 && <div className="followups">{result.questions.map((item) => <button key={item} onClick={() => onAdopt(item)}>{item}</button>)}</div>}
      {result.suggestions.length > 0 && <div className="suggestion-grid">{result.suggestions.map((item) => (
        <article key={item.id}>
          <h4>{item.title}</h4><p>{item.content}</p><div>{item.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
          <footer><button className="primary-small" onClick={() => onAdopt(item.content)}>接受到草稿</button><button onClick={() => onInspiration(item.content, item.title)}>保存灵感</button></footer>
        </article>
      ))}</div>}
      {result.roleplay && <div className="roleplay-card">
        <blockquote>“{result.roleplay.line}”</blockquote><p className="roleplay-action">{result.roleplay.action}</p><small>依据：{result.roleplay.rationale}</small>
        <div className="rating-row">{['很像她', '有一点像', '完全不像', '太普通', '太刻意', '太像已有角色'].map((item) => <button className={rating === item ? 'selected' : ''} key={item} onClick={() => setRating(item)}>{item}</button>)}</div>
      </div>}
      {(result.summary || result.roleplay) && <label className="editable-ai"><span>{result.roleplay ? '修改台词后接受' : '修改后接受'}</span><textarea value={editable} onChange={(event) => setEditable(event.target.value)} /></label>}
      {result.conflicts.length > 0 && <div className="conflict-list">{result.conflicts.map((item) => <article key={item.id} className={`severity-${item.severity}`}><strong>{item.title}</strong><p>{item.description}</p><small>{item.suggestion}</small></article>)}</div>}
      <div className="ai-actions">
        <button className="primary" onClick={() => onAdopt(roleplayRecord)}>修改后接受</button>
        <button disabled={loading} onClick={onRegenerate}>{loading ? '生成中…' : '重新生成'}</button>
        <button onClick={() => onInspiration(editable)}>保存为灵感</button>
      </div>
    </section>
  )
}
