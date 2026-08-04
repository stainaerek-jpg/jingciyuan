import { useEffect, useMemo, useState } from 'react'
import type { CharacterListItem } from '../../../shared/types'
import type { StoryEntryType } from '../../../shared/story-types'
import { readableError, useAppStore } from '../store'

const entries: Array<{ id: StoryEntryType; mark: string; title: string; detail: string }> = [
  { id: 'task', mark: '01', title: '我有一个任务', detail: '从活动、时间、观众与情绪出发，先找人物处境，不先写商品卖点。' },
  { id: 'idea', mark: '02', title: '我有一个故事', detail: '从一句话、一个画面、一段情绪或人物行为开始。' },
  { id: 'continue_character', mark: '03', title: '我想继续一个角色', detail: '继承角色已经发生的经历、关系与未解决问题。' }
]

export function CreateStory(): React.JSX.Element {
  const { setPage, openStory, setNotice } = useAppStore()
  const [step, setStep] = useState(0)
  const [entryType, setEntryType] = useState<StoryEntryType>('idea')
  const [title, setTitle] = useState('')
  const [initialIdea, setInitialIdea] = useState('')
  const [activityType, setActivityType] = useState('')
  const [plannedPublishAt, setPlannedPublishAt] = useState('')
  const [targetAudience, setTargetAudience] = useState('')
  const [desiredEmotion, setDesiredEmotion] = useState('')
  const [characters, setCharacters] = useState<CharacterListItem[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => { void window.jingciyuan.characters.list().then(setCharacters) }, [])
  const canContinue = useMemo(() => step === 0 || (step === 1 && title.trim() && (entryType !== 'continue_character' || selected.length > 0)) || step === 2, [step, title, entryType, selected])

  const create = async (): Promise<void> => {
    setSaving(true)
    try {
      const story = await window.jingciyuan.narrative.create({ title, entryType, initialIdea, activityType, plannedPublishAt, targetAudience, desiredEmotion, characterIds: selected })
      await openStory(story.id)
      setNotice({ kind: 'success', text: '故事项目已保存到本地，可以随时退出后继续。' })
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    } finally { setSaving(false) }
  }

  return <section className="story-create-page">
    <button className="back-link" onClick={() => setPage('narrative')}>← 返回叙事仪表台</button>
    <div className="narrow-heading"><p className="eyebrow">NEW NARRATIVE</p><h1>新建故事</h1><p>先确定从哪里开始。三个入口最终进入同一条可保存、可回看的故事流程。</p></div>
    <div className="story-stepper"><span className={step >= 0 ? 'active' : ''}>1 选择入口</span><i /><span className={step >= 1 ? 'active' : ''}>2 放下第一块材料</span><i /><span className={step >= 2 ? 'active' : ''}>3 确认起点</span></div>

    {step === 0 && <div className="story-entry-grid">{entries.map((entry) => <button key={entry.id} className={`story-entry-card ${entryType === entry.id ? 'selected' : ''}`} onClick={() => setEntryType(entry.id)}>
      <span>{entry.mark}</span><h2>{entry.title}</h2><p>{entry.detail}</p></button>)}</div>}

    {step === 1 && <div className="story-onboarding panel">
      <label><span>先给这个项目一个工作标题</span><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder={entryType === 'task' ? '例如：开学季 · 第一条短片' : '可以稍后再改'} /></label>
      {entryType === 'task' && <div className="story-field-grid">
        <label><span>这是什么活动</span><input value={activityType} onChange={(e) => setActivityType(e.target.value)} placeholder="开学季、节日内容、系列宣传…" /></label>
        <label><span>计划发布时间</span><input type="date" value={plannedPublishAt} onChange={(e) => setPlannedPublishAt(e.target.value)} /></label>
        <label><span>目标观众是谁</span><input value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} /></label>
        <label><span>希望观众感受到什么</span><input value={desiredEmotion} onChange={(e) => setDesiredEmotion(e.target.value)} /></label>
        <label className="span-2"><span>为什么需要这条内容</span><textarea value={initialIdea} onChange={(e) => setInitialIdea(e.target.value)} placeholder="这里只记录传播任务，不需要写商品功能。" /></label>
      </div>}
      {entryType === 'idea' && <label><span>把你已经看见或感觉到的东西放在这里</span><textarea className="story-seed-text" value={initialIdea} onChange={(e) => setInitialIdea(e.target.value)} placeholder="一句话、一个画面、一段情绪、一小段故事、一句对话或一个动作都可以。" /></label>}
      {entryType === 'continue_character' && <><p className="field-note">先选择要延续的角色。系统会在工作台显示其基础摘要和已确认成长记录。</p><div className="character-picker">{characters.map((character) => <button key={character.id} className={selected.includes(character.id) ? 'selected' : ''} onClick={() => setSelected((items) => items.includes(character.id) ? items.filter((id) => id !== character.id) : [...items, character.id])}><strong>{character.name}</strong><small>{character.summary}</small></button>)}</div><label><span>这一次想从角色的哪个状态继续</span><textarea value={initialIdea} onChange={(e) => setInitialIdea(e.target.value)} /></label></>}
    </div>}

    {step === 2 && <div className="story-confirm-card panel"><p className="eyebrow">STARTING POINT</p><h2>{title}</h2><dl><div><dt>入口</dt><dd>{entries.find((entry) => entry.id === entryType)?.title}</dd></div><div><dt>第一块材料</dt><dd>{initialIdea || '暂时留空，进入后再写'}</dd></div><div><dt>角色</dt><dd>{characters.filter((character) => selected.includes(character.id)).map((character) => character.name).join('、') || '暂未指定'}</dd></div></dl><p>创建后先进入核心表述引导。项目会立即保存到本地，不配置 AI 也能继续。</p></div>}

    <div className="story-create-actions"><button onClick={() => step === 0 ? setPage('narrative') : setStep((value) => value - 1)}>返回</button>{step < 2 ? <button className="primary" disabled={!canContinue} onClick={() => setStep((value) => value + 1)}>继续</button> : <button className="primary" disabled={saving} onClick={() => void create()}>{saving ? '正在创建…' : '创建并进入工作台'}</button>}</div>
  </section>
}
