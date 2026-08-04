import { useEffect, useMemo, useState } from 'react'
import { ASSET_LEVEL_LABELS, STORY_STATUS_LABELS } from '../../../shared/story-defaults'
import type { CharacterImpact, StoryFilters, StoryListItem, StoryOverview, StoryRecord } from '../../../shared/story-types'
import { readableError, useAppStore } from '../store'

type View = 'home' | 'map' | 'archive' | 'growth'
const emptyOverview: StoryOverview = { total: 0, active: 0, archived: 0, storyboardConfirmed: 0, inProduction: 0, charactersWithGrowth: 0 }

export function NarrativeHome(): React.JSX.Element {
  const { stories, refreshStories, openStory, setPage, setNotice } = useAppStore()
  const [view, setView] = useState<View>('home')
  const [overview, setOverview] = useState<StoryOverview>(emptyOverview)
  const [filters, setFilters] = useState<StoryFilters>({ storyboard: 'all', handoff: 'all', product: 'all' })
  const [archive, setArchive] = useState<StoryListItem[]>(stories)
  const [records, setRecords] = useState<StoryRecord[]>([])

  useEffect(() => { void window.jingciyuan.narrative.overview().then(setOverview) }, [stories])
  useEffect(() => { if (view === 'archive') void window.jingciyuan.narrative.list(filters).then(setArchive).catch((error) => setNotice({ kind: 'error', text: readableError(error) })) }, [view, filters, setNotice])
  useEffect(() => { if (['growth','map'].includes(view) && records.length === 0) void Promise.all(stories.map((story) => window.jingciyuan.narrative.get(story.id))).then(setRecords) }, [view, stories, records.length])

  const map = useMemo(() => {
    const result = new Map<string, Map<string, StoryListItem[]>>()
    for (const story of stories) {
      const stage = story.brandStage || '未归入品牌阶段'
      const chapter = story.chapter || '未归入章节'
      if (!result.has(stage)) result.set(stage, new Map())
      const chapters = result.get(stage)!
      chapters.set(chapter, [...(chapters.get(chapter) ?? []), story])
    }
    return result
  }, [stories])

  const impacts = useMemo(() => records.flatMap((record) => record.impacts.filter((impact) => impact.confirmed).map((impact) => ({ ...impact, storyTitle: record.title }))), [records])
  const groupedImpacts = useMemo(() => impacts.reduce<Record<string, Array<CharacterImpact & { storyTitle: string }>>>((groups, impact) => { (groups[impact.characterName] ??= []).push(impact); return groups }, {}), [impacts])
  const trajectories = useMemo(() => records.reduce<Record<string, StoryRecord[]>>((groups, record) => { for (const character of record.characters.filter((value) => !value.isObserver)) (groups[character.characterName] ??= []).push(record); return groups }, {}), [records])
  const intersections = useMemo(() => records.filter((record) => record.characters.filter((value) => !value.isObserver).length > 1), [records])

  return <section className="narrative-page">
    <div className="narrative-hero">
      <div><p className="eyebrow">MIRROR WORLD · NARRATIVE</p><h1>镜·界品牌叙事仪表台</h1><p>把模糊任务、角色灵感或一个画面，整理成可进入制作的 30 秒故事与分镜交接方案。</p></div>
      <button className="primary large" onClick={() => setPage('story-create')}>＋ 新建故事</button>
    </div>
    <nav className="narrative-tabs">{([['home','总览'],['map','叙事地图'],['archive','故事档案库'],['growth','角色成长档案']] as Array<[View,string]>).map(([id,label]) => <button key={id} className={view === id ? 'active' : ''} onClick={() => setView(id)}>{label}</button>)}</nav>

    {view === 'home' && <>
      <div className="narrative-metrics"><article><strong>{overview.total}</strong><span>故事项目</span></article><article><strong>{overview.active}</strong><span>正在创作</span></article><article><strong>{overview.storyboardConfirmed}</strong><span>分镜已确认</span></article><article><strong>{overview.inProduction}</strong><span>已进入制作</span></article><article><strong>{overview.charactersWithGrowth}</strong><span>角色产生成长</span></article></div>
      <section className="narrative-section"><header><div><p className="eyebrow">THREE ENTRANCES</p><h2>从你现在拥有的东西开始</h2></div></header><div className="narrative-entry-row"><button onClick={() => setPage('story-create')}><i>任务</i><strong>我有一个任务</strong><span>先记录活动与情绪，再寻找人物处境。</span></button><button onClick={() => setPage('story-create')}><i>灵感</i><strong>我有一个故事</strong><span>先保护成立的故事，再判断商业用途。</span></button><button onClick={() => setPage('story-create')}><i>角色</i><strong>我想继续一个角色</strong><span>继承已经发生的成长，不重置人格。</span></button></div></section>
      <section className="narrative-section"><header><div><p className="eyebrow">RECENT STORIES</p><h2>最近故事</h2></div><button onClick={() => setView('archive')}>查看全部</button></header>{stories.length ? <div className="story-card-grid">{stories.slice(0, 6).map((story) => <StoryCard key={story.id} story={story} onOpen={() => void openStory(story.id)} />)}</div> : <div className="empty-state"><div className="empty-orbit">◇</div><h2>故事世界还没有发生第一件事</h2><p>从一个任务、画面或角色未解决的问题开始。AI 可以关闭。</p></div>}</section>
    </>}

    {view === 'map' && <div className="narrative-map panel">{stories.length === 0 ? <div className="empty-state"><p>创建故事后，这里会按品牌阶段与章节形成叙事树。</p></div> : <>{[...map].map(([stage, chapters]) => <section key={stage}><h2><span>世界阶段</span>{stage}</h2><div className="chapter-tree">{[...chapters].map(([chapter, items]) => <article key={chapter}><h3>{chapter}</h3><div>{items.map((story) => <button key={story.id} onClick={() => void openStory(story.id)}><strong>{story.title}</strong><small>{story.primaryCharacter} · {story.visibility === 'published' ? '已公开' : '未公开'}</small></button>)}</div></article>)}</div></section>)}<div className="map-insights"><section><h3>角色故事轨迹</h3>{Object.entries(trajectories).map(([character,items]) => <p key={character}><strong>{character}</strong><span>{items.map((item)=>item.title).join(' → ')}</span></p>)}</section><section><h3>已经发生的角色交集</h3>{intersections.length ? intersections.map((record)=><p key={record.id}><strong>{record.title}</strong><span>{record.characters.filter((value)=>!value.isObserver).map((value)=>value.characterName).join(' × ')}</span></p>) : <p>尚无主线角色交集。</p>}</section></div></>}</div>}

    {view === 'archive' && <div className="archive-layout"><aside className="archive-filters panel"><h2>筛选</h2><label><span>关键词</span><input value={filters.query ?? ''} onChange={(e) => setFilters({ ...filters, query: e.target.value })} /></label><label><span>品牌阶段</span><input value={filters.brandStage ?? ''} onChange={(e) => setFilters({ ...filters, brandStage: e.target.value })} /></label><label><span>章节</span><input value={filters.chapter ?? ''} onChange={(e) => setFilters({ ...filters, chapter: e.target.value })} /></label><label><span>活动</span><input value={filters.campaign ?? ''} onChange={(e) => setFilters({ ...filters, campaign: e.target.value })} /></label><label><span>主角</span><input value={filters.character ?? ''} onChange={(e) => setFilters({ ...filters, character: e.target.value })} /></label><label><span>角色资产等级</span><select value={filters.assetLevel ?? ''} onChange={(e)=>setFilters({...filters,assetLevel:e.target.value as StoryFilters['assetLevel']})}><option value="">全部</option>{Object.entries(ASSET_LEVEL_LABELS).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label><span>状态</span><select value={filters.status ?? ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as StoryFilters['status'] })}><option value="">全部</option>{Object.entries(STORY_STATUS_LABELS).map(([id,label]) => <option value={id} key={id}>{label}</option>)}</select></label><label><span>分镜</span><select value={filters.storyboard} onChange={(e) => setFilters({ ...filters, storyboard: e.target.value as StoryFilters['storyboard'] })}><option value="all">全部</option><option value="confirmed">已确认</option><option value="unconfirmed">未确认</option></select></label><label><span>交付制作</span><select value={filters.handoff} onChange={(e) => setFilters({ ...filters, handoff: e.target.value as StoryFilters['handoff'] })}><option value="all">全部</option><option value="yes">已生成</option><option value="no">未生成</option></select></label><label><span>商品关联</span><select value={filters.product} onChange={(e) => setFilters({ ...filters, product: e.target.value as StoryFilters['product'] })}><option value="all">全部</option><option value="yes">有关联</option><option value="no">无关联</option></select></label><label><span>创建日期从</span><input type="date" value={filters.createdFrom??''} onChange={(e)=>setFilters({...filters,createdFrom:e.target.value})}/></label><label><span>创建日期至</span><input type="date" value={filters.createdTo??''} onChange={(e)=>setFilters({...filters,createdTo:e.target.value})}/></label><label><span>发布日期从</span><input type="date" value={filters.publishFrom??''} onChange={(e)=>setFilters({...filters,publishFrom:e.target.value})}/></label><label><span>发布日期至</span><input type="date" value={filters.publishTo??''} onChange={(e)=>setFilters({...filters,publishTo:e.target.value})}/></label><button onClick={() => setFilters({ storyboard:'all', handoff:'all', product:'all' })}>清除筛选</button></aside><div><div className="archive-head"><strong>{archive.length} 个故事</strong><button onClick={() => void refreshStories()}>刷新</button></div><div className="story-card-grid compact">{archive.map((story) => <StoryCard key={story.id} story={story} onOpen={() => void openStory(story.id)} />)}</div></div></div>}

    {view === 'growth' && <div className="growth-grid">{Object.keys(groupedImpacts).length === 0 ? <div className="empty-state"><p>角色影响记录经用户确认后，会在这里形成连续成长轨迹。</p></div> : Object.entries(groupedImpacts).map(([character, items]) => <section key={character} className="growth-card panel"><header><span>角色轨迹</span><h2>{character}</h2></header>{items.map((impact) => <article key={impact.id}><time>{new Date(impact.updatedAt).toLocaleDateString()}</time><strong>{impact.storyTitle}</strong><p>{impact.beforeState} → {impact.afterState}</p><small>连续性：{impact.continuityConstraints || '未填写'}</small></article>)}</section>)}</div>}
  </section>
}

function StoryCard({ story, onOpen }: { story: StoryListItem; onOpen: () => void }): React.JSX.Element {
  return <article className="story-card"><div className="story-card-top"><span>{story.storyNumber}</span><i className={`story-status status-${story.status}`}>{STORY_STATUS_LABELS[story.status]}</i></div><h3>{story.title}</h3><p>{story.summary || '故事还在形成，尚未填写一句话摘要。'}</p><dl><div><dt>主角</dt><dd>{story.primaryCharacter}</dd></div><div><dt>阶段</dt><dd>{story.brandStage || '未归档'}</dd></div><div><dt>分镜</dt><dd>{story.storyboardConfirmed ? '已确认' : '未确认'}</dd></div></dl><footer><time>{new Date(story.updatedAt).toLocaleString()}</time><button className="primary-small" onClick={onOpen}>继续</button></footer></article>
}
