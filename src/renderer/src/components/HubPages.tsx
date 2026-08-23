import { useEffect, useMemo, useState } from 'react'
import type {
  HubAssetDetail,
  HubAssetStatus,
  HubAssetSummary,
  HubBackupRecord,
  HubCharacterSummary,
  HubDashboard,
  HubImportMode,
  HubImportResult,
  HubMigrationPreview,
  HubMigrationResult,
  HubScanResult,
  HubSettings as HubSettingsState
} from '../../../shared/hub-types'
import { readableError, useAppStore } from '../store'

function stamp(value?: string): string { return value ? new Date(value).toLocaleString('zh-CN') : '—' }

function useNotice(): (message: string, kind?: 'success' | 'error' | 'info') => void {
  const setNotice = useAppStore((state) => state.setNotice)
  return (message, kind = 'success') => setNotice({ kind, text: message })
}

function AssetPreview({ fileId, alt }: { fileId?: string; alt: string }): React.JSX.Element {
  const [url, setUrl] = useState('')
  useEffect(() => {
    let active = true
    setUrl('')
    if (fileId) void window.yuguangli.hub.assets.previewDataUrl(fileId).then((value) => { if (active) setUrl(value) }).catch(() => undefined)
    return () => { active = false }
  }, [fileId])
  return url ? <img className="hub-asset-image" src={url} alt={alt} /> : <div className="hub-asset-placeholder">YGL</div>
}

function AssetCard({ asset, onOpen, selectable, selected, onSelect }: { asset: HubAssetSummary; onOpen?: () => void; selectable?: boolean; selected?: boolean; onSelect?: () => void }): React.JSX.Element {
  return <article className={`hub-asset-card ${selected ? 'selected' : ''}`}>
    {selectable && <label className="hub-select"><input type="checkbox" checked={selected} onChange={onSelect} /> 加入对比</label>}
    <AssetPreview fileId={asset.previewFileId} alt={asset.title} />
    <div className="hub-asset-body">
      <span>{asset.assetNo} · {asset.category}</span>
      <h3>{asset.title}</h3>
      <p>{asset.tags.length ? asset.tags.join(' · ') : '暂无标签'} · {asset.versionCount} 个版本</p>
      <footer><i className={`hub-status status-${asset.status}`}>{asset.status}</i><strong>{'★'.repeat(asset.rating)}{'☆'.repeat(5 - asset.rating)}</strong>{onOpen && <button onClick={onOpen}>查看详情</button>}</footer>
    </div>
  </article>
}

export function HubDashboardPage(): React.JSX.Element {
  const [data, setData] = useState<HubDashboard | null>(null)
  const notice = useNotice()
  useEffect(() => { void window.yuguangli.hub.dashboard.get().then(setData).catch((error) => notice(readableError(error), 'error')) }, [])
  if (!data) return <div className="empty-state"><span className="empty-orbit">余</span><p>正在读取内容中枢…</p></div>
  const metrics = [['资产', data.assets], ['图片', data.images], ['角色', data.characters], ['待整理', data.inbox], ['已确认', data.confirmed], ['待返工', data.rework]]
  return <section className="hub-page">
    <header className="page-heading"><div><p className="eyebrow">YUGUANGLI · CONTENT HUB</p><h1>品牌内容总览</h1><p>本地资产、角色版本和整理状态的唯一入口。</p></div></header>
    <div className="hub-metrics">{metrics.map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
    <div className="hub-two-columns"><section className="panel hub-section"><h2>最近新增</h2>{data.recentAdded.length ? <div className="hub-compact-list">{data.recentAdded.map((asset) => <p key={asset.id}><strong>{asset.assetNo}</strong><span>{asset.title}</span><time>{stamp(asset.createdAt)}</time></p>)}</div> : <p className="muted">尚未导入视觉资产。</p>}</section>
      <section className="panel hub-section"><h2>分类计数</h2>{data.categories.length ? data.categories.map((item) => <p className="hub-category" key={item.name}><span>{item.name}</span><strong>{item.count}</strong></p>) : <p className="muted">分类会在导入后出现。</p>}</section></div>
  </section>
}

export function HubInbox(): React.JSX.Element {
  const [sources, setSources] = useState<Array<{ path: string; enabled: boolean }>>([])
  const [scan, setScan] = useState<HubScanResult | null>(null)
  const [mode, setMode] = useState<HubImportMode>('copy')
  const [result, setResult] = useState<HubImportResult | null>(null)
  const [busy, setBusy] = useState(false); const notice = useNotice()
  const load = () => window.yuguangli.hub.inbox.sources().then(setSources).catch((error) => notice(readableError(error), 'error'))
  useEffect(() => { void load() }, [])
  const chooseDirectories = async () => {
    const paths = await window.yuguangli.hub.inbox.chooseDirectories(); if (!paths.length) return
    const next = [...sources, ...paths.filter((path) => !sources.some((source) => source.path === path)).map((path) => ({ path, enabled: true }))]
    setSources(await window.yuguangli.hub.inbox.saveSources(next))
  }
  const runScan = async () => { setBusy(true); try { setScan(await window.yuguangli.hub.inbox.scan()) } catch (error) { notice(readableError(error), 'error') } finally { setBusy(false) } }
  const runImport = async (paths: string[]) => { if (!paths.length) return; setBusy(true); try { const imported = await window.yuguangli.hub.inbox.importFiles({ paths, mode }); setResult(imported); notice(`导入完成：成功 ${imported.success}、重复 ${imported.duplicate}、失败 ${imported.failed}、警告 ${imported.warning}`) } catch (error) { notice(readableError(error), 'error') } finally { setBusy(false) } }
  return <section className="hub-page"><header className="page-heading"><div><p className="eyebrow">INBOX</p><h1>收件箱</h1><p>递归扫描多个目录；跳过符号链接和中枢自身存储。</p></div><div className="hub-actions"><select value={mode} onChange={(event) => setMode(event.target.value as HubImportMode)}><option value="copy">复制导入</option><option value="move">移动导入</option><option value="index">仅索引</option></select><button onClick={chooseDirectories}>添加目录</button><button className="primary" disabled={busy} onClick={async () => runImport(await window.yuguangli.hub.inbox.chooseFiles())}>选择图片导入</button></div></header>
    <section className="panel hub-section"><h2>监控目录</h2>{sources.length ? sources.map((source, index) => <div className="hub-source" key={source.path}><label><input type="checkbox" checked={source.enabled} onChange={async (event) => { const next = sources.map((item, at) => at === index ? { ...item, enabled: event.target.checked } : item); setSources(await window.yuguangli.hub.inbox.saveSources(next)) }} />{source.path}</label><button className="danger-text" onClick={async () => setSources(await window.yuguangli.hub.inbox.saveSources(sources.filter((_, at) => at !== index)))}>移除</button></div>) : <p className="muted">尚未配置收件箱目录。</p>}<button className="primary" disabled={busy || !sources.some((source) => source.enabled)} onClick={runScan}>{busy ? '处理中…' : '扫描启用目录'}</button></section>
    {scan && <section className="panel hub-section"><header className="hub-section-head"><h2>扫描结果 · {scan.items.length} 个文件</h2><button className="primary" disabled={busy || !scan.items.length} onClick={() => runImport(scan.items.map((item) => item.path))}>全部导入</button></header><p className="muted">跳过符号链接 {scan.skippedSymlinks}，跳过自身存储 {scan.skippedStorage}，警告 {scan.warnings.length}</p><div className="hub-file-list">{scan.items.slice(0, 200).map((item) => <p key={item.path}><strong>{item.filename}</strong><span>{item.path}</span><small>{Math.ceil(item.byteSize / 1024)} KB</small></p>)}</div></section>}
    {result && <section className="panel hub-section"><h2>导入明细</h2>{result.items.map((item) => <p className={`hub-result result-${item.status}`} key={item.sourcePath}><strong>{item.status}</strong><span>{item.sourcePath}</span><small>{item.message}</small></p>)}</section>}
  </section>
}

function AssetDetailPanel({ assetId, onClose, onChanged }: { assetId: string; onClose: () => void; onChanged: () => void }): React.JSX.Element {
  const [asset, setAsset] = useState<HubAssetDetail | null>(null); const [characters, setCharacters] = useState<HubCharacterSummary[]>([]); const notice = useNotice()
  useEffect(() => { void Promise.all([window.yuguangli.hub.assets.get(assetId), window.yuguangli.hub.characters.list()]).then(([detail, characterList]) => { setAsset(detail); setCharacters(characterList) }).catch((error) => notice(readableError(error), 'error')) }, [assetId])
  if (!asset) return <aside className="hub-detail"><p>读取中…</p></aside>
  const save = async () => { try { const updated = await window.yuguangli.hub.assets.update({ id: asset.id, title: asset.title, description: asset.description, category: asset.category, status: asset.status, source: asset.source, rating: asset.rating, notes: asset.notes, prompt: asset.prompt, tags: asset.tags, skuRefs: asset.externalRefs.filter((ref) => ref.type === 'sku').map((ref) => ref.value), characterIds: asset.characterRefs.map((ref) => ref.id) }); setAsset(updated); onChanged(); notice('资产信息已保存。') } catch (error) { notice(readableError(error), 'error') } }
  return <aside className="hub-detail"><header><div><span>{asset.assetNo}</span><h2>资产详情</h2></div><button onClick={onClose}>关闭</button></header><AssetPreview fileId={asset.previewFileId} alt={asset.title} />
    <label><span>标题</span><input value={asset.title} onChange={(event) => setAsset({ ...asset, title: event.target.value })} /></label>
    <div className="hub-form-grid"><label><span>分类</span><input value={asset.category} onChange={(event) => setAsset({ ...asset, category: event.target.value })} /></label><label><span>状态</span><select value={asset.status} onChange={(event) => setAsset({ ...asset, status: event.target.value as HubAssetStatus })}><option value="inbox">待整理</option><option value="confirmed">已确认</option><option value="rework">待返工</option><option value="archived">归档</option><option value="duplicate">重复</option></select></label><label><span>评分</span><select value={asset.rating} onChange={(event) => setAsset({ ...asset, rating: Number(event.target.value) })}>{[0,1,2,3,4,5].map((n) => <option key={n} value={n}>{n}</option>)}</select></label><label><span>来源</span><input value={asset.source} onChange={(event) => setAsset({ ...asset, source: event.target.value })} /></label></div>
    <label><span>标签（逗号分隔）</span><input value={asset.tags.join(', ')} onChange={(event) => setAsset({ ...asset, tags: event.target.value.split(/[,，]/).map((item) => item.trim()).filter(Boolean) })} /></label>
    <label><span>SKU 外部关联</span><input value={asset.externalRefs.filter((ref) => ref.type === 'sku').map((ref) => ref.value).join(', ')} onChange={(event) => setAsset({ ...asset, externalRefs: event.target.value.split(/[,，]/).map((value) => ({ type: 'sku', value: value.trim() })).filter((ref) => ref.value) })} /></label>
    <fieldset className="hub-character-links"><legend>关联角色</legend>{characters.map((character) => <label key={character.id}><input type="checkbox" checked={asset.characterRefs.some((ref) => ref.id === character.id)} onChange={(event) => setAsset({ ...asset, characterRefs: event.target.checked ? [...asset.characterRefs, { id: character.id, publicId: character.publicId, name: character.name }] : asset.characterRefs.filter((ref) => ref.id !== character.id) })} />{character.publicId} · {character.name}</label>)}</fieldset>
    <label><span>Prompt</span><textarea value={asset.prompt} onChange={(event) => setAsset({ ...asset, prompt: event.target.value })} /></label><label><span>备注</span><textarea value={asset.notes} onChange={(event) => setAsset({ ...asset, notes: event.target.value })} /></label>
    <section><div className="hub-section-head"><h3>版本</h3><button onClick={async () => { const result = await window.yuguangli.hub.assets.addVersion(asset.id); if (result.asset) setAsset(result.asset); if (result.duplicate) notice('该内容哈希已存在，未创建重复版本。', 'info') }}>＋ 添加版本</button></div>{asset.versions.map((version) => <div className="hub-version" key={version.id}><span>V{version.versionNumber} · {stamp(version.createdAt)}</span><strong>{version.isBest ? '当前最佳版本' : version.label}</strong>{!version.isBest && <button onClick={async () => setAsset(await window.yuguangli.hub.assets.setBestVersion(asset.id, version.id))}>设为最佳</button>}</div>)}</section>
    <footer><button className="danger-text" onClick={async () => { if (!window.confirm('资产将软删除并归档，原文件不会被永久删除。继续吗？')) return; await window.yuguangli.hub.assets.softDelete(asset.id); onChanged(); onClose() }}>软删除</button><button className="primary" onClick={save}>保存修改</button></footer>
  </aside>
}

export function HubAssetLibrary(): React.JSX.Element {
  const [assets, setAssets] = useState<HubAssetSummary[]>([]); const [query, setQuery] = useState(''); const [status, setStatus] = useState(''); const [active, setActive] = useState(''); const notice = useNotice()
  const load = () => window.yuguangli.hub.assets.list({ query, status: status as HubAssetStatus | '' }).then(setAssets).catch((error) => notice(readableError(error), 'error'))
  useEffect(() => { void load() }, [])
  return <section className="hub-page"><header className="page-heading"><div><p className="eyebrow">VISUAL ASSETS</p><h1>视觉资产库</h1><p>按状态、分类和标签管理原图、预览、版本与关系。</p></div><div className="hub-actions"><input placeholder="资产 ID、文件名、标签、备注…" value={query} onChange={(event) => setQuery(event.target.value)} /><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">全部状态</option><option value="inbox">待整理</option><option value="confirmed">已确认</option><option value="rework">待返工</option><option value="archived">归档</option></select><button className="primary" onClick={load}>筛选</button></div></header>{assets.length ? <div className="hub-asset-grid">{assets.map((asset) => <AssetCard asset={asset} key={asset.id} onOpen={() => setActive(asset.id)} />)}</div> : <div className="empty-state"><span className="empty-orbit">◇</span><h2>资产库还是空的</h2><p>前往收件箱导入图片；不会覆盖原图。</p></div>}{active && <AssetDetailPanel assetId={active} onClose={() => setActive('')} onChanged={load} />}</section>
}

export function HubCompare(): React.JSX.Element {
  const [assets, setAssets] = useState<HubAssetSummary[]>([]); const [selected, setSelected] = useState<string[]>([])
  useEffect(() => { void window.yuguangli.hub.assets.list({ limit: 200 }).then(setAssets) }, [])
  const shown = selected.map((id) => assets.find((asset) => asset.id === id)).filter(Boolean) as HubAssetSummary[]
  return <section className="hub-page"><header className="page-heading"><div><p className="eyebrow">REVIEW</p><h1>图片对比</h1><p>选择 2–6 张图并排评审；评分与最佳版本在详情中保存。</p></div><strong>{selected.length}/6</strong></header>{shown.length ? <div className={`hub-compare-grid compare-${Math.min(shown.length, 6)}`}>{shown.map((asset) => <AssetCard asset={asset} key={asset.id} />)}</div> : <div className="empty-state"><p>先从下方资产中选择 2–6 张图片。</p></div>}<h2 className="hub-subhead">选择资产</h2><div className="hub-picker-grid">{assets.map((asset) => <AssetCard asset={asset} key={asset.id} selectable selected={selected.includes(asset.id)} onSelect={() => setSelected((current) => current.includes(asset.id) ? current.filter((id) => id !== asset.id) : current.length < 6 ? [...current, asset.id] : current)} />)}</div></section>
}

export function HubCharacters(): React.JSX.Element {
  const [characters, setCharacters] = useState<HubCharacterSummary[]>([]); const { openCharacter, setPage } = useAppStore(); const notice = useNotice()
  const load = () => window.yuguangli.hub.characters.list().then(setCharacters).catch((error) => notice(readableError(error), 'error'))
  useEffect(() => { void load() }, [])
  return <section className="hub-page"><header className="page-heading"><div><p className="eyebrow">CHARACTER LIBRARY</p><h1>角色库</h1><p>UUID 继续兼容；内容中枢使用 CHR 编号与内容哈希版本。</p></div><button className="primary" onClick={() => setPage('create')}>＋ 创建角色</button></header>{characters.length ? <div className="character-grid">{characters.map((character) => <article className="character-card" key={character.id}><div className="character-card-top"><span className="maturity">{character.publicId}</span><span>{character.completion === 'complete' ? '已完整' : '待补全'}</span></div><h2>{character.name}</h2><p className="character-summary">{character.summary}</p><div className="character-meta"><span>阶段 {character.completedCount}/8</span><span>中枢版本 {character.hubVersionCount}</span></div><p className="character-time">上次入库 {stamp(character.lastHubSavedAt)}</p><div className="card-actions"><button className="primary" onClick={() => openCharacter(character.id)}>编辑</button><button onClick={async () => { const result = await window.yuguangli.hub.characters.save(character.id); notice(result.status === 'duplicate' ? '内容未变化，未创建重复版本。' : `已保存 ${result.publicId} 新版本。`); void load() }}>保存到中枢</button><button onClick={() => window.yuguangli.hub.characters.exportJson(character.id)}>导出 JSON</button></div></article>)}</div> : <div className="empty-state"><h2>还没有角色</h2><button className="primary" onClick={() => setPage('create')}>创建第一个角色</button></div>}</section>
}

export function HubSearch(): React.JSX.Element {
  const [query, setQuery] = useState(''); const [sku, setSku] = useState(''); const [character, setCharacter] = useState(''); const [results, setResults] = useState<HubAssetSummary[]>([]); const [ran, setRan] = useState(false); const notice = useNotice()
  const run = async () => { try { setResults(await window.yuguangli.hub.search.query({ query, sku, characterName: character, limit: 500 })); setRan(true) } catch (error) { notice(readableError(error), 'error') } }
  return <section className="hub-page"><header className="page-heading"><div><p className="eyebrow">SEARCH</p><h1>统一搜索</h1><p>覆盖资产 ID、文件名、角色名、SKU、标签、来源、prompt 与备注。</p></div></header><section className="panel hub-search-form"><label><span>关键词</span><input value={query} onChange={(event) => setQuery(event.target.value)} /></label><label><span>角色名</span><input value={character} onChange={(event) => setCharacter(event.target.value)} /></label><label><span>SKU 编号</span><input value={sku} onChange={(event) => setSku(event.target.value)} /></label><button className="primary" onClick={run}>搜索</button></section>{ran && (results.length ? <div className="hub-asset-grid">{results.map((asset) => <AssetCard key={asset.id} asset={asset} />)}</div> : <div className="empty-state"><p>没有符合条件的资产。</p></div>)}</section>
}

export function HubMigrations(): React.JSX.Element {
  const [preview, setPreview] = useState<HubMigrationPreview | null>(null); const [result, setResult] = useState<HubMigrationResult | null>(null); const notice = useNotice()
  const load = () => window.yuguangli.hub.migrations.preview().then(setPreview).catch((error) => notice(readableError(error), 'error'))
  useEffect(() => { void load() }, [])
  const show = (value: HubMigrationResult) => { setResult(value); notice(`处理完成：成功 ${value.success}、重复 ${value.duplicate}、失败 ${value.failed}`); void load() }
  return <section className="hub-page"><header className="page-heading"><div><p className="eyebrow">IMPORT & MIGRATION</p><h1>导入与迁移</h1><p>旧角色先预览再备份；单条失败不会回滚其他角色。</p></div></header>{preview && <div className="hub-metrics"><article><span>现有角色</span><strong>{preview.characters}</strong></article><article><span>已入中枢</span><strong>{preview.alreadyImported}</strong></article><article><span>待迁移</span><strong>{preview.pending}</strong></article><article><span>待补全</span><strong>{preview.incomplete}</strong></article></div>}<div className="hub-two-columns"><section className="panel hub-section"><h2>数据库角色迁移</h2><p>按内容哈希幂等保存；角色 UUID 不变，补充分配 CHR 编号。</p><button className="primary" onClick={async () => { await window.yuguangli.hub.backups.create(); show(await window.yuguangli.hub.migrations.run()) }}>备份并迁移</button></section><section className="panel hub-section"><h2>角色 JSON</h2><p>同时接受带版本信封的新 JSON 与现有旧角色 JSON。</p><button onClick={async () => show(await window.yuguangli.hub.characters.importJson())}>选择 JSON 导入</button></section></div>{result && <section className="panel hub-section"><h2>处理明细</h2>{result.items.map((item, index) => <p className="hub-result" key={`${item.characterId}-${index}`}><strong>{item.status}</strong><span>{item.name}</span><small>{item.message}</small></p>)}</section>}</section>
}

export function HubSettings(): React.JSX.Element {
  const [settings, setSettings] = useState<HubSettingsState | null>(null); const [backups, setBackups] = useState<HubBackupRecord[]>([]); const [knowledge, setKnowledge] = useState<Awaited<ReturnType<typeof window.yuguangli.brandOs.knowledge.status>> | null>(null); const { setPage } = useAppStore(); const notice = useNotice()
  const load = () => Promise.all([window.yuguangli.hub.settings.get(), window.yuguangli.hub.backups.list(), window.yuguangli.brandOs.knowledge.status()]).then(([next, records, status]) => { setSettings(next); setBackups(records); setKnowledge(status) }).catch((error) => notice(readableError(error), 'error'))
  useEffect(() => { void load() }, [])
  if (!settings) return <div className="empty-state"><p>正在读取设置…</p></div>
  return <section className="hub-page"><header className="page-heading"><div><p className="eyebrow">SYSTEM</p><h1>系统设置</h1><p>内容存储、Brand OS 知识目录、联合备份与模型配置。</p></div><button onClick={() => setPage('settings')}>打开模型设置</button></header><div className="hub-two-columns"><section className="panel hub-section"><h2>内容中枢</h2><label><span>视觉资产存储目录</span><input readOnly value={settings.storageRoot} /></label><label><span>Brand OS 知识目录</span><input readOnly value={knowledge?.root ?? ''} /></label><p className="muted">{knowledge ? `${knowledge.totalFiles} 个 Markdown/JSON 文件 · 缺失 ${knowledge.missingFiles.length} · 无效 ${knowledge.invalidFiles.length}` : '正在读取知识目录…'}</p><label><span>默认导入模式</span><select value={settings.defaultImportMode} onChange={(event) => setSettings({ ...settings, defaultImportMode: event.target.value as HubImportMode })}><option value="copy">复制</option><option value="move">移动</option><option value="index">仅索引</option></select></label><label><span>视觉相似阈值</span><input type="number" min="0.5" max="1" step="0.01" value={settings.similarityThreshold} onChange={(event) => setSettings({ ...settings, similarityThreshold: Number(event.target.value) })} /></label><div className="hub-actions"><button onClick={() => window.yuguangli.hub.settings.revealStorage()}>打开资产目录</button><button onClick={() => window.yuguangli.brandOs.knowledge.openRoot()}>打开知识目录</button><button className="primary" onClick={async () => { setSettings(await window.yuguangli.hub.settings.update({ defaultImportMode: settings.defaultImportMode, similarityThreshold: settings.similarityThreshold })); notice('系统设置已保存。') }}>保存设置</button></div></section><section className="panel hub-section"><header className="hub-section-head"><div><h2>SQLite＋Brand OS 联合备份</h2><p className="muted">恢复前会自动创建同范围安全快照。</p></div><button className="primary" onClick={async () => { const record = await window.yuguangli.hub.backups.create(); notice(`已创建联合备份 ${record.id}`); void load() }}>立即备份</button></header>{backups.length ? backups.map((backup) => <div className="hub-backup" key={backup.id}><div><strong>{backup.id}</strong><small>{stamp(backup.createdAt)} · DB {Math.ceil(backup.byteSize / 1024)} KB · 知识文件 {backup.knowledgeFiles ?? '旧备份无快照'} · {backup.integrity}</small></div><button className="danger-text" onClick={async () => { if (!window.confirm('恢复会先创建安全备份，然后联合替换 SQLite 与 Brand OS 知识目录。继续吗？')) return; const result = await window.yuguangli.hub.backups.restore(backup.id); notice(`恢复完成；安全备份 ${result.safetyBackupId}`); void load() }}>恢复</button></div>) : <p className="muted">还没有联合备份。</p>}</section></div><p className="hub-boundary">SQLite 与知识文件只由 Main 进程通过受控 IPC 访问；Renderer 不直接读取磁盘，API Key 仍由 safeStorage 加密。</p></section>
}
