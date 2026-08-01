import { useState } from 'react'
import type { StageQuestion } from '../../../shared/stages'
import type { AnswerValue } from '../../../shared/types'

interface Props {
  question: StageQuestion
  value: AnswerValue | undefined
  onChange: (value: AnswerValue) => void
}

function arrayValue(value: AnswerValue | undefined): string[] {
  return Array.isArray(value) ? value : []
}

export function QuestionInput({ question, value, onChange }: Props): React.JSX.Element {
  if (question.type === 'slider') {
    const numeric = typeof value === 'number' ? value : 50
    return (
      <div className="slider-input">
        <input type="range" min="0" max="100" step="5" value={numeric} onChange={(event) => onChange(Number(event.target.value))} />
        <div><span>{question.minLabel}</span><strong>{numeric}</strong><span>{question.maxLabel}</span></div>
      </div>
    )
  }

  if (question.type === 'single') {
    return (
      <div className="option-stack">
        {question.options?.map((item) => (
          <button key={item.value} className={`option-card ${value === item.value ? 'selected' : ''}`} onClick={() => onChange(item.value)}>
            <i>{value === item.value ? '●' : '○'}</i><span><strong>{item.label}</strong>{item.description && <small>{item.description}</small>}</span>
          </button>
        ))}
      </div>
    )
  }

  if (question.type === 'multi') {
    const selected = arrayValue(value)
    return (
      <div className="chip-grid">
        {question.options?.map((item) => {
          const active = selected.includes(item.value)
          return <button key={item.value} className={active ? 'selected' : ''} onClick={() => onChange(active ? selected.filter((value) => value !== item.value) : [...selected, item.value])}>{active ? '✓ ' : ''}{item.label}</button>
        })}
      </div>
    )
  }

  if (question.type === 'tags') {
    return (
      <div>
        <input
          className="large-input"
          value={arrayValue(value).join('，')}
          placeholder={question.placeholder ?? '输入关键词，用逗号分隔'}
          onChange={(event) => onChange(event.target.value.split(/[,，]/).map((item) => item.trim()).filter(Boolean))}
        />
        <div className="tag-preview">{arrayValue(value).map((tag) => <span key={tag}>{tag}</span>)}</div>
      </div>
    )
  }

  if (question.type === 'rank') {
    return <RankInput question={question} value={arrayValue(value)} onChange={onChange} />
  }

  return (
    <textarea
      className={question.type === 'scenario' ? 'answer-area scenario-area' : 'answer-area'}
      value={typeof value === 'string' ? value : ''}
      onChange={(event) => onChange(event.target.value)}
      placeholder={question.placeholder ?? (question.type === 'scenario' ? '写下台词、动作或你的直觉；不需要一次写对。' : '写下你的想法…')}
      autoFocus
    />
  )
}

function RankInput({ question, value, onChange }: { question: StageQuestion; value: string[]; onChange: (value: string[]) => void }): React.JSX.Element {
  const [dragged, setDragged] = useState<string | null>(null)
  const all = question.options?.map((item) => item.value) ?? []
  const available = all.filter((item) => !value.includes(item))
  const move = (item: string, direction: -1 | 1): void => {
    const index = value.indexOf(item)
    const target = index + direction
    if (target < 0 || target >= value.length) return
    const next = [...value]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }
  const dropOn = (target: string): void => {
    if (!dragged || dragged === target) return
    const next = value.filter((item) => item !== dragged)
    next.splice(next.indexOf(target), 0, dragged)
    onChange(next)
    setDragged(null)
  }
  return (
    <div className="rank-input">
      {value.length > 0 && <div className="ranked-list">{value.map((item, index) => (
        <div key={item} draggable onDragStart={() => setDragged(item)} onDragOver={(event) => event.preventDefault()} onDrop={() => dropOn(item)}>
          <span className="drag-handle">⋮⋮</span><strong>{index + 1}</strong><span>{item}</span>
          <button onClick={() => move(item, -1)} disabled={index === 0}>↑</button><button onClick={() => move(item, 1)} disabled={index === value.length - 1}>↓</button>
          <button onClick={() => onChange(value.filter((value) => value !== item))}>×</button>
        </div>
      ))}</div>}
      <div className="chip-grid subdued">{available.map((item) => <button key={item} onClick={() => onChange([...value, item])}>＋ {item}</button>)}</div>
      <small>可拖拽排序，也可使用上下箭头。</small>
    </div>
  )
}
