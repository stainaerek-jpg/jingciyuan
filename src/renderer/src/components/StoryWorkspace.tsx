import { useEffect, useMemo, useState } from 'react'
import { randomUUID } from '../../../shared/browser-utils'
import { ASSET_LEVEL_LABELS, EMPTY_PRODUCT_ASSOCIATION, STORY_AI_TASK_LABELS, STORY_STATUS_LABELS, STORY_WEIGHT_LABELS } from '../../../shared/story-defaults'
import { runLocalStoryChecks } from '../../../shared/story-rules'
import type { CharacterListItem } from '../../../shared/types'
import type {
  CharacterImpact, SaveCharacterImpactInput, SaveStoryInput, StoryAiInput, StoryAiResult, StoryAiTask,
  StoryCharacterReference, StoryRecord, StoryboardShot
} from '../../../shared/story-types'
import { readableError, useAppStore } from '../store'

type Section = 'coordinates' | 'core' | 'story' | 'checks' | 'characters' | 'product' | 'storyboard' | 'handoff' | 'history'

const sections: Array<{ id: Section; label: string; gate?: (story: StoryRecord) => boolean }> = [
  { id: 'coordinates', label: '任务与灵感坐标' }, { id: 'core', label: '核心表述' }, { id: 'story', label: '故事正文', gate: (story) => story.coreLocked },
  { id: 'checks', label: '独立性检查', gate: (story) => Boolean(story.storyText.trim()) }, { id: 'characters', label: '角色成长写回', gate: (story) => ['story_confirmed','archived','storyboard_drafting','storyboard_confirmed','handoff_generated','in_production'].includes(story.status) },
  { id: 'product', label: '商品关联层', gate: (story) => story.coreLocked },
  { id: 'storyboard', label: '分镜设计', gate: (story) => ['archived','storyboard_drafting','storyboard_confirmed','handoff_generated','in_production'].includes(story.status) },
  { id: 'handoff', label: '制作交接包', gate: (story) => story.storyboard.status === 'confirmed' }, { id: 'history', label: '版本与 AI 记录' }
]

const coreQuestions: Array<{ key: keyof StoryRecord['core']; label: string; help: string }> = [
  { key: 'protagonist', label: '主角是谁？', help: '写人，不写产品或品牌。' },
  { key: 'startState', label: '故事开始时，他处于什么状态？', help: '心理、行动或关系状态。' },
  { key: 'externalEvent', label: '外部发生了什么？', help: '一次可被画面捕捉的事件。' },
  { key: 'internalQuestion', label: '他真正面对的内部问题是什么？', help: '不是商品功能问题。' },
  { key: 'action', label: '他做出了什么具体行动？', help: '尽量使用一个可被拍到的动词。' },
  { key: 'subtleChange', label: '故事结束后有什么细微变化？', help: '不要用一次短片彻底治愈长期困境。' },
  { key: 'audienceEmotion', label: '观众最后留下什么情绪？', help: '一种余味，而不是购买理由。' },
  { key: 'whyTell', label: '这条故事为什么值得被讲述？', help: '它让观众新看见了人物的什么？' }
]

const impactFields: Array<[keyof SaveCharacterImpactInput, string]> = [
  ['experience','经历'],['beforeState','故事前状态'],['afterState','故事后状态'],['cognitionChange','认知变化'],
  ['actionChange','行动变化'],['relationshipChange','关系变化'],['newMemory','新增记忆'],['unresolved','未解决内容'],
  ['publicInfoChange','公开信息变化'],['continuityConstraints','后续连续性约束']
]

function cloneStory(story: StoryRecord): StoryRecord { return JSON.parse(JSON.stringify(story)) as StoryRecord }

export function StoryWorkspace(): React.JSX.Element {
  const { activeStory, setActiveStory, setPage, refreshStories, setNotice } = useAppStore()
  const [draft, setDraft] = useState<StoryRecord | null>(activeStory ? cloneStory(activeStory) : null)
  const [section, setSection] = useState<Section>('core')
  const [coreIndex, setCoreIndex] = useState(0)
  const [characters, setCharacters] = useState<CharacterListItem[]>([])
  const [saving, setSaving] = useState(false)
  const [aiTask, setAiTask] = useState<StoryAiTask>('clarify')
  const [aiInput, setAiInput] = useState('')
  const [aiPrivacy, setAiPrivacy] = useState<Omit<StoryAiInput, 'storyId' | 'taskType' | 'instruction'>>({ sendWorld: true, sendCharacterPrivate: false, sendUnpublished: true, sendHistory: false, sendProduct: false })
  const [aiResult, setAiResult] = useState<StoryAiResult | null>(null)
  const [aiRecordId, setAiRecordId] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [draggedShot, setDraggedShot] = useState('')
  const [selectedImpactCharacter, setSelectedImpactCharacter] = useState('')

  useEffect(() => { if (activeStory) setDraft(cloneStory(activeStory)) }, [activeStory])
  useEffect(() => { void window.jingciyuan.characters.list().then(setCharacters) }, [])
  useEffect(() => {
    const defaults: Partial<Record<Section, StoryAiTask>> = { core: 'core_extract', story: 'story_generate', checks: 'story_diagnose', characters: 'impact_generate', product: 'product_independence', storyboard: 'storyboard_generate', handoff: 'handoff_organize' }
    if (defaults[section]) setAiTask(defaults[section]!)
  }, [section])

  const coreStatement = useMemo(() => {
    if (!draft) return ''
    const c = draft.core
    if (![c.protagonist,c.startState,c.externalEvent,c.action,c.subtleChange].every((value) => value.trim())) return c.statement
    return `一个${c.startState}的${c.protagonist}，在${c.externalEvent}时，${c.action}，因此${c.subtleChange}。`
  }, [draft])

  if (!draft) return <div className="empty-state"><p>没有打开的故事项目。</p><button onClick={() => setPage('narrative')}>返回叙事仪表台</button></div>

  const update = <K extends keyof StoryRecord>(key: K, value: StoryRecord[K]): void => setDraft((current) => current ? { ...current, [key]: value } : current)
  const updateCoordinates = (key: keyof StoryRecord['coordinates'], value: string | boolean): void => update('coordinates', { ...draft.coordinates, [key]: value })
  const updateCore = (key: keyof StoryRecord['core'], value: string): void => update('core', { ...draft.core, [key]: value })
  const updateMetadata = (key: keyof StoryRecord['metadata'], value: string): void => update('metadata', { ...draft.metadata, [key]: value })
  const updateProduct = (key: keyof StoryRecord['productAssociation'], value: string | boolean): void => update('productAssociation', { ...draft.productAssociation, [key]: value })

  const payload = (overrides: Partial<SaveStoryInput> = {}): SaveStoryInput => ({
    id: draft.id, title: draft.title, status: draft.status, creationMode: draft.creationMode, visibility: draft.visibility,
    coordinates: draft.coordinates, core: { ...draft.core, statement: coreStatement }, coreLocked: draft.coreLocked,
    storyText: draft.storyText, summary: draft.summary, metadata: draft.metadata,
    characters: draft.characters.map(({ characterId, characterName, assetLevel, storyWeight, isObserver, snapshotSummary }) => ({ characterId, characterName, assetLevel, storyWeight, isObserver, snapshotSummary })),
    productAssociation: draft.productAssociation, checks: draft.checks, ...overrides
  })

  const save = async (overrides: Partial<SaveStoryInput> = {}, message = '故事已保存到本地。'): Promise<StoryRecord | null> => {
    if (draft.readOnly) return draft
    setSaving(true)
    try {
      const saved = await window.jingciyuan.narrative.save(payload(overrides))
      setDraft(cloneStory(saved)); setActiveStory(saved); await refreshStories()
      if (aiRecordId) { await window.jingciyuan.narrative.setAiDecision(aiRecordId, true, true); setAiRecordId('') }
      setNotice({ kind: 'success', text: message })
      return saved
    } catch (error) { setNotice({ kind: 'error', text: readableError(error) }); return null }
    finally { setSaving(false) }
  }

  const lockCore = async (): Promise<void> => {
    if (!coreStatement || !draft.core.internalQuestion || !draft.core.whyTell) { setNotice({ kind: 'error', text: '请先完成八项核心表述内容。' }); return }
    await save({ core: { ...draft.core, statement: coreStatement }, coreLocked: true, status: 'core_confirmed' }, '核心表述已锁定并生成版本。')
  }

  const runChecks = (): void => update('checks', runLocalStoryChecks(draft.storyText, { ...draft.core, statement: coreStatement }, draft.productAssociation))

  const runAi = async (): Promise<void> => {
    setAiBusy(true); setAiResult(null)
    try {
      const response = await window.jingciyuan.narrative.runAi({ storyId: draft.id, taskType: aiTask, instruction: aiInput, ...aiPrivacy })
      setAiRecordId(response.record.id)
      if (!response.success || !response.result) { setNotice({ kind: 'error', text: response.error ?? 'AI 请求失败，现有内容未改变。' }); return }
      setAiResult(response.result)
      setNotice({ kind: 'info', text: response.repaired ? 'AI 结果经一次结构修复后返回；请审阅再采用。' : 'AI 候选已返回，尚未写入正式内容。' })
    } catch (error) { setNotice({ kind: 'error', text: readableError(error) }) }
    finally { setAiBusy(false) }
  }

  const applyAi = async (): Promise<void> => {
    if (!aiResult) return
    if (aiResult.core) update('core', { ...draft.core, ...aiResult.core })
    else if (aiResult.checks.length) update('checks', aiResult.checks)
    else if (aiResult.shots?.length) update('storyboard', { ...draft.storyboard, shots: aiResult.shots.map((partial, index) => normalizeAiShot(partial, index)) })
    else if (aiResult.content) update('storyText', aiResult.content)
    await window.jingciyuan.narrative.setAiDecision(aiRecordId, true, false)
    setAiResult(null)
    setNotice({ kind: 'info', text: 'AI 内容已放入可编辑草稿；点击保存后才进入正式内容。' })
  }

  const ignoreAi = async (): Promise<void> => { if (aiRecordId) await window.jingciyuan.narrative.setAiDecision(aiRecordId, false, false); setAiResult(null); setAiRecordId('') }

  const addCharacter = (id: string): void => {
    const character = characters.find((value) => value.id === id)
    if (!character || draft.characters.some((value) => value.characterId === id)) return
    const ref: StoryCharacterReference = { id: randomUUID(), storyId: draft.id, characterId: id, characterName: character.name,
      assetLevel: 'unclassified', storyWeight: draft.characters.length === 0 ? 'lead' : 'support', isObserver: false,
      snapshotSummary: character.summary, createdAt: new Date().toISOString() }
    update('characters', [...draft.characters, ref])
  }

  const saveImpact = async (impact: SaveCharacterImpactInput): Promise<void> => {
    try { const saved = await window.jingciyuan.narrative.saveImpact(impact); setDraft(cloneStory(saved)); setActiveStory(saved); setNotice({ kind: 'success', text: impact.confirmed ? '角色影响已确认写入成长档案。' : '角色影响草稿已保存。' }) }
    catch (error) { setNotice({ kind: 'error', text: readableError(error) }) }
  }

  const saveBoard = async (status: 'drafting' | 'confirmed'): Promise<void> => {
    try { const saved = await window.jingciyuan.narrative.saveStoryboard({ storyId: draft.id, status, shots: draft.storyboard.shots }); setDraft(cloneStory(saved)); setActiveStory(saved); await refreshStories(); setNotice({ kind: 'success', text: status === 'confirmed' ? '分镜已确认并生成版本。' : '分镜草稿已保存。' }) }
    catch (error) { setNotice({ kind: 'error', text: readableError(error) }) }
  }

  const generateHandoff = async (): Promise<void> => {
    try { const saved = await window.jingciyuan.narrative.generateHandoff(draft.id); setDraft(cloneStory(saved)); setActiveStory(saved); await refreshStories(); setNotice({ kind: 'success', text: '制作交接包已生成，项目已进入制作并切换为只读档案。' }) }
    catch (error) { setNotice({ kind: 'error', text: readableError(error) }) }
  }

  const restoreVersion = async (versionId: string): Promise<void> => {
    if (!window.confirm('恢复该版本会生成一条新的恢复版本记录，现有历史不会被删除。继续吗？')) return
    try { const saved = await window.jingciyuan.narrative.restoreVersion(draft.id, versionId); setDraft(cloneStory(saved)); setActiveStory(saved); setNotice({ kind: 'success', text: '历史版本已恢复为新的当前版本。' }) }
    catch (error) { setNotice({ kind: 'error', text: readableError(error) }) }
  }

  const copyVersion = async (versionId: string): Promise<void> => {
    try { const copied = await window.jingciyuan.narrative.copyVersion(draft.id, versionId); await refreshStories(); setActiveStory(copied); setDraft(cloneStory(copied)); setNotice({ kind: 'success', text: '已从历史版本创建新的可编辑故事项目。' }) }
    catch (error) { setNotice({ kind: 'error', text: readableError(error) }) }
  }

  const totalDuration = draft.storyboard.shots.reduce((sum, shot) => sum + shot.duration, 0)
  return <div className="story-workspace">
    <aside className="story-stage-sidebar"><div className="story-project-mark"><small>{draft.storyNumber}</small><strong>{draft.title}</strong><span>{STORY_STATUS_LABELS[draft.status]}</span></div><nav>{sections.map((item, index) => { const allowed = !item.gate || item.gate(draft); return <button key={item.id} disabled={!allowed} className={section === item.id ? 'active' : ''} onClick={() => allowed && setSection(item.id)}><i>{String(index + 1).padStart(2,'0')}</i><span>{item.label}<small>{allowed ? sectionHint(item.id, draft) : '完成前置步骤后开放'}</small></span></button> })}</nav><button className="save-exit" disabled={saving} onClick={async () => { await save(); setPage('narrative') }}>保存并退出</button></aside>

    <main className="story-main-pane"><header className="story-workspace-head"><div><p className="eyebrow">{section.toUpperCase()}</p><h1>{sections.find((item) => item.id === section)?.label}</h1></div><div><span className={`story-status status-${draft.status}`}>{STORY_STATUS_LABELS[draft.status]}</span>{draft.readOnly && <span className="readonly-badge">只读档案</span>}</div></header>
      {draft.readOnly && <div className="readonly-banner">项目已进入制作。这里保留故事、成长、分镜和交接包的只读版本，不继续管理制作进度。</div>}
      {section === 'coordinates' && <CoordinatesSection story={draft} update={updateCoordinates} setStory={(key,value) => update(key, value)} />}
      {section === 'core' && <CoreSection story={draft} index={coreIndex} setIndex={setCoreIndex} statement={coreStatement} update={updateCore} lock={() => void lockCore()} unlock={() => void save({ coreLocked: false, status: 'core_drafting' }, '核心表述已解锁；旧版本仍被保留。')} />}
      {section === 'story' && <StoryEditor story={draft} update={update} updateMetadata={updateMetadata} onSave={() => void save({ status: draft.storyText.trim() ? 'story_draft' : draft.status })} onConfirm={() => void save({ status: 'story_confirmed' }, '故事已确认。请完成独立性检查和角色影响记录。')} onArchive={() => void save({ status: 'archived' }, '故事已正式存档，分镜设计现已开放。')} />}
      {section === 'checks' && <ChecksSection story={draft} run={runChecks} onSave={() => void save({ checks: draft.checks })} />}
      {section === 'characters' && <CharactersSection story={draft} allCharacters={characters} selectedImpact={selectedImpactCharacter} setSelectedImpact={setSelectedImpactCharacter} add={addCharacter} updateRefs={(refs) => update('characters', refs)} saveRefs={() => void save()} saveImpact={(impact) => void saveImpact(impact)} />}
      {section === 'product' && <ProductSection story={draft} update={updateProduct} onSave={() => void save()} />}
      {section === 'storyboard' && <StoryboardSection story={draft} total={totalDuration} dragged={draggedShot} setDragged={setDraggedShot} updateShots={(shots) => update('storyboard', { ...draft.storyboard, shots })} save={(status) => void saveBoard(status)} />}
      {section === 'handoff' && <HandoffSection story={draft} total={totalDuration} generate={() => void generateHandoff()} />}
      {section === 'history' && <HistorySection story={draft} restore={(id) => void restoreVersion(id)} copy={(id) => void copyVersion(id)} />}

      {!draft.readOnly && <AiDock task={aiTask} setTask={setAiTask} instruction={aiInput} setInstruction={setAiInput} privacy={aiPrivacy} setPrivacy={setAiPrivacy} busy={aiBusy} result={aiResult} run={() => void runAi()} apply={() => void applyAi()} ignore={() => void ignoreAi()} />}
    </main>

    <aside className="story-continuity-sidebar"><p className="eyebrow">LIVE NARRATIVE</p><h2>故事连续性</h2><section><span>核心表述</span><p>{coreStatement || '尚未形成'}</p></section><section><span>人物变化</span><p>{draft.core.startState || '未填写'}{draft.core.subtleChange && ` → ${draft.core.subtleChange}`}</p></section><section><span>角色</span>{draft.characters.length ? draft.characters.map((c) => <p key={c.characterId}>{c.characterName} · {c.isObserver ? '观察层' : STORY_WEIGHT_LABELS[c.storyWeight]}</p>) : <p>尚未关联</p>}</section><section><span>商品边界</span><p>{draft.productAssociation.product ? `${draft.productAssociation.product} · 删除后${draft.productAssociation.survivesRemoval ? '仍成立' : '不成立'}` : '核心确认后再添加'}</p></section><section><span>30 秒时间线</span><div className="duration-mini"><i style={{ width: `${Math.min(100, totalDuration / 30 * 100)}%` }} /></div><p>{totalDuration.toFixed(1)} 秒 / 30 秒</p></section><section><span>检查结果</span><p>{draft.checks.filter((c) => c.verdict === 'deviation').length} 项明显偏离 · {draft.checks.filter((c) => c.verdict === 'attention').length} 项需注意</p></section><section><span>尚未确定</span><p>{[!draft.coreLocked && '核心未锁定', !draft.storyText && '故事正文', !draft.impacts.some((i) => i.confirmed) && '角色影响', draft.storyboard.shots.length === 0 && '分镜'].filter(Boolean).join('、') || '主要交接要素已齐备'}</p></section></aside>
  </div>
}

function CoordinatesSection({ story, update, setStory }: { story: StoryRecord; update: (key: keyof StoryRecord['coordinates'], value: string | boolean) => void; setStory: <K extends keyof StoryRecord>(key: K, value: StoryRecord[K]) => void }): React.JSX.Element {
  return <div className="story-form-stack"><div className="story-principle"><strong>商业目的前置，商品表达后置</strong><p>这里记录传播坐标，不需要填写产品功能。之后要寻找一个真实人物处境。</p></div><div className="story-field-grid panel padded">
    <label><span>活动类型</span><input value={story.coordinates.activityType} onChange={(e) => update('activityType',e.target.value)} /></label><label><span>计划发布时间</span><input type="date" value={story.coordinates.plannedPublishAt} onChange={(e) => update('plannedPublishAt',e.target.value)} /></label>
    <label><span>目标观众</span><input value={story.coordinates.targetAudience} onChange={(e) => update('targetAudience',e.target.value)} /></label><label><span>希望留下的情绪</span><input value={story.coordinates.desiredEmotion} onChange={(e) => update('desiredEmotion',e.target.value)} /></label>
    <label><span>内容传播任务</span><select value={story.coordinates.contentRole} onChange={(e) => update('contentRole',e.target.value)}><option value="">请选择</option><option>预热</option><option>正式发布</option><option>日常补充</option><option>品牌形象</option></select></label><label><span>故事可见性</span><select value={story.visibility} onChange={(e) => setStory('visibility',e.target.value as StoryRecord['visibility'])}><option value="reserve">故事储备库</option><option value="unpublished">尚未公开</option><option value="published">已经公开</option></select></label>
    <label><span>品牌世界阶段</span><input value={story.coordinates.brandStage} onChange={(e) => update('brandStage',e.target.value)} /></label><label><span>故事章节</span><input value={story.coordinates.chapter} onChange={(e) => update('chapter',e.target.value)} /></label><label><span>关联活动</span><input value={story.coordinates.campaign} onChange={(e) => update('campaign',e.target.value)} /></label><label><span>商品是否必须出现</span><select value={String(story.coordinates.productMustAppear)} onChange={(e) => update('productMustAppear',e.target.value === 'true')}><option value="false">不是必须</option><option value="true">任务要求出现</option></select></label>
    <label className="span-2"><span>为什么需要这条内容</span><textarea value={story.coordinates.businessPurpose} onChange={(e) => update('businessPurpose',e.target.value)} /></label><label className="span-2"><span>最初画面、情绪或角色状态</span><textarea value={story.coordinates.initialIdea} onChange={(e) => update('initialIdea',e.target.value)} /></label>
  </div></div>
}

function CoreSection({ story, index, setIndex, statement, update, lock, unlock }: { story: StoryRecord; index: number; setIndex: (index:number)=>void; statement:string; update:(key:keyof StoryRecord['core'],value:string)=>void; lock:()=>void; unlock:()=>void }): React.JSX.Element {
  const question = coreQuestions[index]
  return <div className="core-guide"><div className="core-progress"><i style={{width:`${(index+1)/coreQuestions.length*100}%`}} /></div><div className="core-question panel"><span>问题 {index+1} / {coreQuestions.length}</span><h2>{question.label}</h2><p>{question.help}</p><textarea disabled={story.coreLocked} value={story.core[question.key]} onChange={(e)=>update(question.key,e.target.value)} /><footer><button disabled={index===0} onClick={()=>setIndex(index-1)}>上一问</button><button disabled={index===coreQuestions.length-1} onClick={()=>setIndex(index+1)}>下一问</button></footer></div><div className="core-statement panel"><header><div><span>故事核心表述</span><strong>{story.coreLocked ? `已锁定 · v${story.coreVersion}` : '尚未锁定'}</strong></div>{story.coreLocked ? <button onClick={unlock}>解锁修改</button> : <button className="primary" onClick={lock}>确认并锁定</button>}</header><blockquote>{statement || '一个处于某种状态的人，在面对某件事情时，做出了某个行动，因此产生了一次细微变化。'}</blockquote><small>锁定后才开放商品关联；解锁会保留旧版本，不删除后续内容。</small></div></div>
}

function StoryEditor({story,update,updateMetadata,onSave,onConfirm,onArchive}:{story:StoryRecord;update:<K extends keyof StoryRecord>(key:K,value:StoryRecord[K])=>void;updateMetadata:(key:keyof StoryRecord['metadata'],value:string)=>void;onSave:()=>void;onConfirm:()=>void;onArchive:()=>void}):React.JSX.Element{
  return <div className="story-editor"><div className="creation-mode-row">{([['manual','完全手写'],['ai_collaboration','AI 协作'],['ai_draft_rewrite','AI 初稿后手动重写']] as const).map(([id,label])=><button key={id} className={story.creationMode===id?'selected':''} onClick={()=>update('creationMode',id)}>{label}</button>)}</div><div className="story-editor-paper panel"><div className="story-editor-meta"><label><span>标题</span><input value={story.title} onChange={(e)=>update('title',e.target.value)}/></label><label><span>一句话摘要</span><input value={story.summary} onChange={(e)=>update('summary',e.target.value)}/></label></div><label><span>完整故事</span><textarea className="story-body-editor" value={story.storyText} onChange={(e)=>update('storyText',e.target.value)} placeholder="故事必须能脱离商品独立成立。AI 内容也会进入这个普通文本编辑器，由你决定是否保存。"/></label><div className="story-field-grid compact"><label><span>世界时间</span><input value={story.metadata.worldTime} onChange={(e)=>updateMetadata('worldTime',e.target.value)}/></label><label><span>发生地点</span><input value={story.metadata.location} onChange={(e)=>updateMetadata('location',e.target.value)}/></label><label><span>观众新获得的信息</span><textarea value={story.metadata.audienceLearned} onChange={(e)=>updateMetadata('audienceLearned',e.target.value)}/></label><label><span>留下的未解决问题</span><textarea value={story.metadata.unresolvedQuestions} onChange={(e)=>updateMetadata('unresolvedQuestions',e.target.value)}/></label></div><footer><button onClick={onSave}>保存草稿</button><button onClick={onConfirm}>确认故事</button><button className="primary" disabled={!story.storyText.trim()} onClick={onArchive}>正式存档并进入分镜</button></footer></div></div>
}

function ChecksSection({story,run,onSave}:{story:StoryRecord;run:()=>void;onSave:()=>void}):React.JSX.Element{return <div className="checks-page"><div className="story-principle"><strong>最终决定权属于你</strong><p>本地规则只标记明显信号；角色一致性、历史重复与未公开设定仍需要人工或 AI 对照。</p><button className="primary" onClick={run}>运行本地检查</button></div><div className="check-grid">{story.checks.map((check)=><article key={check.id} className={`check-card ${check.verdict}`}><header><span>{check.verdict==='pass'?'通过':check.verdict==='attention'?'需要注意':'明显偏离'}</span><small>{check.source==='ai'?'AI':'本地规则'}</small></header><h3>{check.label}</h3><p>{check.reason}</p>{check.suggestion&&<footer>{check.suggestion}</footer>}</article>)}</div>{story.checks.length>0&&<button className="primary" onClick={onSave}>保存检查结果</button>}</div>}

function CharactersSection({story,allCharacters,selectedImpact,setSelectedImpact,add,updateRefs,saveRefs,saveImpact}:{story:StoryRecord;allCharacters:CharacterListItem[];selectedImpact:string;setSelectedImpact:(id:string)=>void;add:(id:string)=>void;updateRefs:(refs:StoryCharacterReference[])=>void;saveRefs:()=>void;saveImpact:(input:SaveCharacterImpactInput)=>void}):React.JSX.Element{
  const available=allCharacters.filter((c)=>!story.characters.some((r)=>r.characterId===c.id));const selected=story.characters.find((r)=>r.characterId===(selectedImpact||story.characters.find((r)=>!r.isObserver)?.characterId));
  const existing=story.impacts.find((impact)=>impact.characterId===selected?.characterId);const empty:SaveCharacterImpactInput={storyId:story.id,characterId:selected?.characterId??'',characterName:selected?.characterName??'',experience:'',beforeState:'',afterState:'',cognitionChange:'',actionChange:'',relationshipChange:'',newMemory:'',unresolved:'',publicInfoChange:'',continuityConstraints:'',confirmed:false};
  return <div className="characters-impact"><div className="character-ref-panel panel padded"><header><div><h2>参与角色与本次权重</h2><p>资产等级与本次故事权重是两套不同坐标。</p></div><select value="" onChange={(e)=>add(e.target.value)}><option value="">＋ 添加已有角色</option>{available.map((c)=><option key={c.id} value={c.id}>{c.name}</option>)}</select></header>{story.characters.map((ref)=><article key={ref.characterId}><div><strong>{ref.characterName}</strong><small>{ref.snapshotSummary}</small></div><select value={ref.assetLevel} onChange={(e)=>updateRefs(story.characters.map((value)=>value.characterId===ref.characterId?{...value,assetLevel:e.target.value as StoryCharacterReference['assetLevel']}:value))}>{Object.entries(ASSET_LEVEL_LABELS).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select><select value={ref.storyWeight} onChange={(e)=>updateRefs(story.characters.map((value)=>value.characterId===ref.characterId?{...value,storyWeight:e.target.value as StoryCharacterReference['storyWeight']}:value))}>{Object.entries(STORY_WEIGHT_LABELS).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select><label><input type="checkbox" checked={ref.isObserver} onChange={(e)=>updateRefs(story.characters.map((value)=>value.characterId===ref.characterId?{...value,isObserver:e.target.checked}:value))}/> 看板娘 / 观察层</label><button onClick={()=>updateRefs(story.characters.filter((value)=>value.characterId!==ref.characterId))}>移除</button></article>)}<button onClick={saveRefs}>保存角色引用</button></div>
    {story.characters.some((r)=>!r.isObserver)&&<ImpactForm key={`${selected?.characterId}-${existing?.version??0}`} refs={story.characters.filter((r)=>!r.isObserver)} selected={selected?.characterId??''} setSelected={setSelectedImpact} initial={existing?{...existing}:empty} save={saveImpact}/>} {story.characters.some((r)=>r.isObserver)&&<div className="observer-note">看板娘被记录为观察层：可以作为导览和观看入口，但不会生成主线成长档案，也不会进入叙事角色树。</div>}</div>
}

function ImpactForm({refs,selected,setSelected,initial,save}:{refs:StoryCharacterReference[];selected:string;setSelected:(id:string)=>void;initial:SaveCharacterImpactInput;save:(input:SaveCharacterImpactInput)=>void}):React.JSX.Element{const[form,setForm]=useState<SaveCharacterImpactInput>(initial);useEffect(()=>setForm(initial),[initial]);return <div className="impact-form panel padded"><header><div><h2>角色影响记录</h2><p>只有用户确认后，才进入角色成长档案。</p></div><select value={selected||refs[0]?.characterId} onChange={(e)=>setSelected(e.target.value)}>{refs.map((r)=><option key={r.characterId} value={r.characterId}>{r.characterName}</option>)}</select></header><div className="impact-grid">{impactFields.map(([key,label])=><label key={key}><span>{label}</span><textarea value={String(form[key]??'')} onChange={(e)=>setForm({...form,[key]:e.target.value})}/></label>)}</div><footer><button onClick={()=>save({...form,confirmed:false})}>保存草稿</button><button className="primary" onClick={()=>save({...form,confirmed:true})}>确认并写入成长档案</button></footer></div>}

function ProductSection({story,update,onSave}:{story:StoryRecord;update:(key:keyof StoryRecord['productAssociation'],value:string|boolean)=>void;onSave:()=>void}):React.JSX.Element{return <div className="product-layer"><div className="story-principle"><strong>商品只能进入生活，不能替人物成长</strong><p>可影响穿搭、当天状态、第一印象和画面记忆点；不得解决家庭、人际、自我认同或长期精神困境。</p></div><div className="story-field-grid panel padded"><label><span>关联产品</span><input value={story.productAssociation.product} onChange={(e)=>update('product',e.target.value)}/></label><label><span>关联系列</span><input value={story.productAssociation.series} onChange={(e)=>update('series',e.target.value)}/></label><label><span>露出方式</span><input value={story.productAssociation.exposureMethod} onChange={(e)=>update('exposureMethod',e.target.value)}/></label><label><span>角色佩戴状态</span><input value={story.productAssociation.wearingState} onChange={(e)=>update('wearingState',e.target.value)}/></label><label><span>商品与人物生活的关系</span><textarea value={story.productAssociation.lifeRelationship} onChange={(e)=>update('lifeRelationship',e.target.value)}/></label><label><span>外观调整</span><textarea value={story.productAssociation.appearanceAdjustment} onChange={(e)=>update('appearanceAdjustment',e.target.value)}/></label><label className="toggle"><input type="checkbox" checked={story.productAssociation.mustAppear} onChange={(e)=>update('mustAppear',e.target.checked)}/> 商品必须出现</label><label className="toggle"><input type="checkbox" checked={story.productAssociation.needsCloseup} onChange={(e)=>update('needsCloseup',e.target.checked)}/> 需要商品特写</label><label className="toggle span-2"><input type="checkbox" checked={story.productAssociation.survivesRemoval} onChange={(e)=>update('survivesRemoval',e.target.checked)}/> 删除商品名称、标志和特写后，故事仍然成立</label></div><button className="primary" onClick={onSave}>保存商品关联</button></div>}

function StoryboardSection({story,total,dragged,setDragged,updateShots,save}:{story:StoryRecord;total:number;dragged:string;setDragged:(id:string)=>void;updateShots:(shots:StoryboardShot[])=>void;save:(status:'drafting'|'confirmed')=>void}):React.JSX.Element{
  const dialogueSeconds=story.storyboard.shots.reduce((sum,s)=>sum+(s.dialogue+s.narration).replace(/\s/g,'').length/5,0);const silent=Math.max(0,total-dialogueSeconds);const ending=story.storyboard.shots.at(-1);const add=()=>updateShots([...story.storyboard.shots,emptyShot(story.storyboard.shots.length)]);const reorder=(target:string)=>{if(!dragged||dragged===target)return;const shots=[...story.storyboard.shots];const from=shots.findIndex((s)=>s.id===dragged),to=shots.findIndex((s)=>s.id===target);const[moved]=shots.splice(from,1);shots.splice(to,0,moved);updateShots(shots.map((s,i)=>({...s,order:i})));setDragged('')};
  return <div className="storyboard-page"><div className={`timeline-metrics ${total>30?'over':''}`}><article><strong>{total.toFixed(1)}s</strong><span>已使用</span></article><article><strong>{Math.max(0,30-total).toFixed(1)}s</strong><span>剩余</span></article><article><strong>{story.storyboard.shots.length}</strong><span>镜头数量</span></article><article><strong>{dialogueSeconds.toFixed(1)}s</strong><span>台词时长估算</span></article><article><strong>{silent.toFixed(1)}s</strong><span>无对白时长</span></article><article><strong>{ending&&!ending.dialogue&&!ending.narration?ending.duration.toFixed(1):'0.0'}s</strong><span>结尾停留</span></article></div>{total>30&&<div className="duration-warning">总时长超过 30 秒。系统不会删除镜头，请主动压缩或调整持续时间。</div>}<div className="shot-list">{story.storyboard.shots.map((shot,index)=><ShotEditor key={shot.id} shot={shot} index={index} draggable onDragStart={()=>setDragged(shot.id)} onDragOver={(e)=>e.preventDefault()} onDrop={()=>reorder(shot.id)} update={(next)=>updateShots(story.storyboard.shots.map((s)=>s.id===shot.id?next:s))} remove={()=>updateShots(story.storyboard.shots.filter((s)=>s.id!==shot.id))}/>)}</div><div className="board-actions"><button onClick={add}>＋ 添加镜头</button><button onClick={()=>save('drafting')}>保存分镜草稿</button><button className="primary" disabled={story.storyboard.shots.length===0} onClick={()=>save('confirmed')}>确认分镜</button></div></div>
}

function ShotEditor({shot,index,update,remove,...dragProps}:{shot:StoryboardShot;index:number;update:(shot:StoryboardShot)=>void;remove:()=>void;draggable:boolean;onDragStart:()=>void;onDragOver:(e:React.DragEvent)=>void;onDrop:()=>void}):React.JSX.Element{const[open,setOpen]=useState(index===0);return <article className="shot-editor panel" {...dragProps}><header onClick={()=>setOpen(!open)}><i>⋮⋮</i><strong>镜头 {String(index+1).padStart(2,'0')}</strong><span>{shot.startTime.toFixed(1)}s → {(shot.startTime+shot.duration).toFixed(1)}s</span><p>{shot.visual||'尚未描述画面'}</p><button onClick={(e)=>{e.stopPropagation();remove()}}>删除</button></header>{open&&<div className="shot-fields"><label><span>持续时间（秒）</span><input type="number" min="0.1" step="0.1" value={shot.duration} onChange={(e)=>update({...shot,duration:Number(e.target.value)})}/></label><label><span>景别</span><input value={shot.shotSize} onChange={(e)=>update({...shot,shotSize:e.target.value})}/></label>{([['visual','画面内容'],['scene','场景'],['characters','角色'],['action','角色动作'],['expression','表情'],['cameraMovement','摄像机运动'],['dialogue','台词'],['narration','旁白'],['ambience','环境音'],['soundEffect','音效'],['musicState','音乐状态'],['musicChange','音乐变化节点'],['transition','转场方式'],['productMethod','商品出现方式'],['requiredAssets','所需素材'],['productionNotes','制作备注']] as Array<[keyof StoryboardShot,string]>).map(([key,label])=><label key={key} className={['visual','action','dialogue','productionNotes'].includes(key)?'wide':''}><span>{label}</span><textarea value={String(shot[key]??'')} onChange={(e)=>update({...shot,[key]:e.target.value})}/></label>)}<label className="toggle"><input type="checkbox" checked={shot.productAppears} onChange={(e)=>update({...shot,productAppears:e.target.checked})}/> 商品出现</label></div>}</article>}

function HandoffSection({story,total,generate}:{story:StoryRecord;total:number;generate:()=>void}):React.JSX.Element{return <div className="handoff-page"><div className="handoff-cover panel"><p className="eyebrow">PRODUCTION HANDOFF</p><h2>{story.title}</h2><blockquote>{story.core.statement}</blockquote><dl><div><dt>故事</dt><dd>{story.storyText?'已确认':'缺失'}</dd></div><div><dt>成长写回</dt><dd>{story.impacts.filter((i)=>i.confirmed).length} 条</dd></div><div><dt>分镜</dt><dd>{story.storyboard.shots.length} 镜头 / {total.toFixed(1)} 秒</dd></div><div><dt>状态</dt><dd>{story.handoff?`交接包 v${story.handoff.version}`:'尚未生成'}</dd></div></dl>{!story.handoff&&<button className="primary large" onClick={generate}>生成交接包并进入制作</button>}</div>{story.handoff&&<div className="handoff-actions"><button onClick={()=>void window.jingciyuan.narrative.export(story.id,'markdown')}>导出 Markdown</button><button onClick={()=>void window.jingciyuan.narrative.export(story.id,'json')}>导出 JSON</button><button onClick={()=>void window.jingciyuan.narrative.export(story.id,'html')}>导出可打印 HTML</button></div>}<p className="handoff-boundary">交接完成后，本平台到此结束：不管理绘制、配音、剪辑、音乐、素材生产或发布排期。</p></div>}

function HistorySection({story,restore,copy}:{story:StoryRecord;restore:(id:string)=>void;copy:(id:string)=>void}):React.JSX.Element{
  const [left,setLeft]=useState(story.versions[0]?.id??'');const [right,setRight]=useState(story.versions[1]?.id??'');
  const leftVersion=story.versions.find((version)=>version.id===left),rightVersion=story.versions.find((version)=>version.id===right)
  return <div className="history-page"><section className="panel padded"><h2>内容版本</h2>{story.versions.length>1&&<div className="version-compare"><label><span>版本 A</span><select value={left} onChange={(e)=>setLeft(e.target.value)}>{story.versions.map((v)=><option key={v.id} value={v.id}>{v.kind} v{v.version}</option>)}</select></label><label><span>版本 B</span><select value={right} onChange={(e)=>setRight(e.target.value)}>{story.versions.map((v)=><option key={v.id} value={v.id}>{v.kind} v{v.version}</option>)}</select></label><pre>{JSON.stringify(leftVersion?.content,null,2)}</pre><pre>{JSON.stringify(rightVersion?.content,null,2)}</pre></div>}{story.versions.length===0?<p>修改核心、正文、成长记录或分镜后会自动生成版本。</p>:<div className="version-list">{story.versions.map((v)=><article key={v.id}><span>{v.kind} · v{v.version}</span><strong>{v.source==='ai'?'AI 草稿':v.source==='restore'?'恢复版本':'用户修改'}</strong><time>{new Date(v.createdAt).toLocaleString()}</time><div className="version-actions">{!story.readOnly&&<button onClick={()=>restore(v.id)}>恢复</button>}<button onClick={()=>copy(v.id)}>复制为新项目</button></div><details><summary>查看内容</summary><pre>{JSON.stringify(v.content,null,2)}</pre></details></article>)}</div>}</section><section className="panel padded"><h2>AI 调用记录</h2>{story.aiRecords.length===0?<p>尚未调用 AI。手写主流程不受影响。</p>:<div className="version-list">{story.aiRecords.map((r)=><article key={r.id}><span>{STORY_AI_TASK_LABELS[r.taskType]}</span><strong>{r.providerName} / {r.model} · {r.success?'成功':'失败'}</strong><time>{new Date(r.createdAt).toLocaleString()}</time><p>提示词 {r.promptVersion} · {r.accepted?'已接受':'未接受'} · {r.written?'已写入':'未写入'}</p>{(r.errorMessage||r.rawOutput)&&<details><summary>查看原始记录</summary><pre>{r.errorMessage||r.rawOutput}</pre></details>}</article>)}</div>}</section></div>
}

function AiDock({task,setTask,instruction,setInstruction,privacy,setPrivacy,busy,result,run,apply,ignore}:{task:StoryAiTask;setTask:(task:StoryAiTask)=>void;instruction:string;setInstruction:(value:string)=>void;privacy:Omit<StoryAiInput,'storyId'|'taskType'|'instruction'>;setPrivacy:(value:Omit<StoryAiInput,'storyId'|'taskType'|'instruction'>)=>void;busy:boolean;result:StoryAiResult|null;run:()=>void;apply:()=>void;ignore:()=>void}):React.JSX.Element{return <section className="narrative-ai-dock"><header><div><span>可控 AI 协作</span><strong>发送前预览</strong></div><select value={task} onChange={(e)=>setTask(e.target.value as StoryAiTask)}>{Object.entries(STORY_AI_TASK_LABELS).map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></header><div className="ai-send-preview"><p>本次将发送：故事核心、任务指令，以及你在下方开启的上下文。</p>{([['sendWorld','世界观与商业坐标'],['sendCharacterPrivate','角色私密设定与成长'],['sendUnpublished','未公开故事正文'],['sendHistory','历史版本全文'],['sendProduct','商品资料']] as Array<[keyof typeof privacy,string]>).map(([key,label])=><label key={key}><input type="checkbox" checked={privacy[key]} onChange={(e)=>setPrivacy({...privacy,[key]:e.target.checked})}/>{label}</label>)}</div><div className="ai-command"><input value={instruction} onChange={(e)=>setInstruction(e.target.value)} placeholder="补充本次要求（可留空）"/><button className="primary" disabled={busy} onClick={run}>{busy?'正在请求…':'运行 AI 任务'}</button></div>{result&&<div className="ai-candidate"><span>AI 候选 · 尚未写入</span><h3>{result.title}</h3><p>{result.message}</p>{result.content&&<textarea value={result.content} readOnly/>}{result.suggestions.length>0&&<div>{result.suggestions.map((s)=><article key={s.id}><strong>{s.title}</strong><p>{s.content}</p><small>{s.rationale}</small></article>)}</div>}<footer><button onClick={ignore}>忽略</button><button className="primary" onClick={apply}>应用为可编辑草稿</button></footer></div>}</section>}

function emptyShot(order:number):StoryboardShot{return{id:randomUUID(),order,shotNumber:'',startTime:0,duration:3,visual:'',scene:'',characters:'',action:'',expression:'',shotSize:'',cameraMovement:'',dialogue:'',narration:'',ambience:'',soundEffect:'',musicState:'',musicChange:'',transition:'',productAppears:false,productMethod:'',requiredAssets:'',productionNotes:''}}
function normalizeAiShot(partial:Partial<StoryboardShot>,index:number):StoryboardShot{return{...emptyShot(index),...partial,id:partial.id||randomUUID(),order:index,shotNumber:String(index+1).padStart(2,'0'),startTime:0}}
function sectionHint(section:Section,story:StoryRecord):string{if(section==='core')return story.coreLocked?`已锁定 v${story.coreVersion}`:'等待确认';if(section==='story')return story.storyText?'已有正文':'尚未开始';if(section==='checks')return `${story.checks.length} 项`;if(section==='characters')return `${story.impacts.filter((i)=>i.confirmed).length} 条已确认`;if(section==='storyboard')return `${story.storyboard.shots.length} 镜头`;if(section==='handoff')return story.handoff?'已生成':'待生成';return '可编辑'}
