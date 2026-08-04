import { useEffect, useState } from 'react'
import type { ApiProfilePublic, AppSnapshot, SaveApiProfileInput } from '../../../shared/types'
import { STORY_AI_TASK_LABELS } from '../../../shared/story-defaults'
import type { PromptTemplateRecord, StoryAiTask, StoryTaskRoute } from '../../../shared/story-types'
import { readableError, useAppStore } from '../store'

const emptyForm: SaveApiProfileInput = {
  providerName: 'OpenAI Compatible',
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: '',
  timeoutMs: 30000,
  maxTokens: 1200,
  temperature: 0.7,
  streamEnabled: false,
  customHeaders: {},
  systemPromptVersion: 'v1',
  enabled: true,
  isDefault: true
}

export function Settings(): React.JSX.Element {
  const { setPage, setNotice } = useAppStore()
  const [profiles, setProfiles] = useState<ApiProfilePublic[]>([])
  const [snapshot, setSnapshot] = useState<AppSnapshot | null>(null)
  const [form, setForm] = useState<SaveApiProfileInput>(emptyForm)
  const [editing, setEditing] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [showKey, setShowKey] = useState(false)
  const [customHeadersText, setCustomHeadersText] = useState('{}')
  const [routes, setRoutes] = useState<StoryTaskRoute[]>([])
  const [prompts, setPrompts] = useState<PromptTemplateRecord[]>([])
  const [selectedPrompt, setSelectedPrompt] = useState<StoryAiTask>('core_extract')
  const [promptText, setPromptText] = useState('')

  const load = async (): Promise<void> => {
    try {
      const [nextProfiles, nextSnapshot, nextRoutes, nextPrompts] = await Promise.all([
        window.jingciyuan.settings.list(),
        window.jingciyuan.app.snapshot(),
        window.jingciyuan.narrative.routes(),
        window.jingciyuan.narrative.prompts()
      ])
      setProfiles(nextProfiles)
      setSnapshot(nextSnapshot)
      setRoutes(nextRoutes)
      setPrompts(nextPrompts)
      setPromptText(nextPrompts.find((prompt) => prompt.taskType === selectedPrompt)?.content ?? '')
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    }
  }

  useEffect(() => { void load() }, [])

  const edit = (profile: ApiProfilePublic): void => {
    setEditing(profile.id)
    setForm({
      id: profile.id,
      providerName: profile.providerName,
      baseUrl: profile.baseUrl,
      apiKey: '',
      model: profile.model,
      timeoutMs: profile.timeoutMs,
      maxTokens: profile.maxTokens,
      temperature: profile.temperature,
      streamEnabled: profile.streamEnabled,
      customHeaders: profile.customHeaders,
      systemPromptVersion: profile.systemPromptVersion,
      enabled: profile.enabled,
      isDefault: profile.isDefault
    })
    setCustomHeadersText(JSON.stringify(profile.customHeaders, null, 2))
    setShowKey(false)
  }

  const reset = (): void => {
    setEditing(null)
    setForm({ ...emptyForm, isDefault: profiles.length === 0 })
    setCustomHeadersText('{}')
    setShowKey(false)
  }

  const save = async (): Promise<void> => {
    setSaving(true)
    try {
      const parsedHeaders = JSON.parse(customHeadersText) as Record<string, unknown>
      if (Array.isArray(parsedHeaders) || parsedHeaders === null || Object.values(parsedHeaders).some((value) => typeof value !== 'string')) {
        throw new Error('自定义请求头必须是值均为字符串的 JSON 对象。')
      }
      const payload = { ...form, customHeaders: parsedHeaders as Record<string, string> }
      if (!payload.apiKey) delete payload.apiKey
      const saved = await window.jingciyuan.settings.save(payload)
      await load()
      edit(saved)
      setNotice({ kind: 'success', text: '模型配置已安全保存。请运行连接测试确认兼容性。' })
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    } finally {
      setSaving(false)
      setForm((current) => ({ ...current, apiKey: '' }))
    }
  }

  const test = async (id: string): Promise<void> => {
    setTestingId(id)
    try {
      const result = await window.jingciyuan.settings.test(id)
      await load()
      setNotice({ kind: result.success ? 'success' : 'error', text: result.message })
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    } finally {
      setTestingId(null)
    }
  }

  const remove = async (profile: ApiProfilePublic): Promise<void> => {
    if (!window.confirm(`删除模型配置“${profile.providerName} / ${profile.model}”？`)) return
    try {
      await window.jingciyuan.settings.delete(profile.id)
      await load()
      if (editing === profile.id) reset()
      setNotice({ kind: 'success', text: '模型配置已删除。应用仍可使用基础引导模式。' })
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    }
  }

  return (
    <section className="settings-page">
      <button className="back-link" onClick={() => setPage('home')}>← 返回角色首页</button>
      <div className="page-heading settings-heading">
        <div><p className="eyebrow">MODEL SETTINGS</p><h1>模型设置</h1><p>AI 是可选协作者。关闭或连接失败时，应用会自动使用基础引导。</p></div>
        <button onClick={reset}>＋ 新增配置</button>
      </div>

      <div className={`security-callout ${snapshot?.encryptionAvailable ? 'secure' : 'warning'}`}>
        <strong>{snapshot?.encryptionAvailable ? '本机安全存储可用' : '本机安全存储不可用'}</strong>
        <span>{snapshot?.encryptionAvailable ? 'API Key 由 Electron safeStorage 加密后写入 SQLite；Renderer 只会看到隐藏形式。' : '应用将拒绝保存新的 API Key，避免明文落盘。'}</span>
      </div>

      <div className="settings-layout">
        <aside className="profile-list panel">
          <h2>已配置模型</h2>
          {profiles.length === 0 && <div className="profile-empty">尚未配置。基础模式已可使用。</div>}
          {profiles.map((profile) => (
            <button key={profile.id} className={`profile-item ${editing === profile.id ? 'selected' : ''}`} onClick={() => edit(profile)}>
              <div><strong>{profile.providerName}</strong>{profile.isDefault && <span>默认</span>}</div>
              <small>{profile.model}</small>
              <footer><i className={`status-dot status-${profile.lastTestStatus}`} />{profile.enabled ? 'AI 已启用' : 'AI 已停用'} · {profile.lastTestStatus === 'success' ? '连接正常' : profile.lastTestStatus === 'failed' ? '测试失败' : '未测试'}</footer>
            </button>
          ))}
        </aside>

        <div className="profile-form panel">
          <div className="form-section-title"><div><h2>{editing ? '编辑模型配置' : '新增模型配置'}</h2><p>兼容 OpenAI Chat Completions 接口，不写死服务商或模型名称。</p></div>{editing && <button className="danger-text" onClick={() => { const profile = profiles.find((item) => item.id === editing); if (profile) void remove(profile) }}>删除配置</button>}</div>
          <div className="form-grid">
            <label><span>服务商名称</span><input value={form.providerName} onChange={(event) => setForm({ ...form, providerName: event.target.value })} /></label>
            <label><span>模型名称</span><input value={form.model} onChange={(event) => setForm({ ...form, model: event.target.value })} placeholder="例如：gpt-4.1-mini" /></label>
            <label className="span-2"><span>API Base URL</span><input value={form.baseUrl} onChange={(event) => setForm({ ...form, baseUrl: event.target.value })} placeholder="https://api.example.com/v1" /></label>
            <label className="span-2"><span>API Key {editing && <small>（留空则保留现有 Key：{profiles.find((item) => item.id === editing)?.keyMask}）</small>}</span><div className="password-field"><input type={showKey ? 'text' : 'password'} value={form.apiKey ?? ''} autoComplete="new-password" onChange={(event) => setForm({ ...form, apiKey: event.target.value })} placeholder={editing ? '已配置；如需更换再输入' : '输入后仅发送到 Main Process 加密'} /><button onClick={() => setShowKey((value) => !value)}>{showKey ? '隐藏' : '显示'}</button></div></label>
            <label><span>请求超时（毫秒）</span><input type="number" min="1000" max="300000" value={form.timeoutMs} onChange={(event) => setForm({ ...form, timeoutMs: Number(event.target.value) })} /></label>
            <label><span>最大输出长度</span><input type="number" min="64" max="32768" value={form.maxTokens} onChange={(event) => setForm({ ...form, maxTokens: Number(event.target.value) })} /></label>
            <label><span>Temperature：{form.temperature}</span><input type="range" min="0" max="2" step="0.1" value={form.temperature} onChange={(event) => setForm({ ...form, temperature: Number(event.target.value) })} /></label>
            <label><span>系统提示词版本</span><input value={form.systemPromptVersion} onChange={(event) => setForm({ ...form, systemPromptVersion: event.target.value })} placeholder="v1" /></label>
            <label className="span-2"><span>自定义请求头 JSON <small>不要在此重复填写 API Key</small></span><textarea value={customHeadersText} onChange={(event) => setCustomHeadersText(event.target.value)} rows={4} /></label>
            <div className="toggle-group">
              <label className="toggle"><input type="checkbox" checked={form.enabled} onChange={(event) => setForm({ ...form, enabled: event.target.checked })} /><span />启用 AI 功能</label>
              <label className="toggle"><input type="checkbox" checked={form.isDefault} onChange={(event) => setForm({ ...form, isDefault: event.target.checked })} /><span />设为默认模型</label>
              <label className="toggle"><input type="checkbox" checked={form.streamEnabled} onChange={(event) => setForm({ ...form, streamEnabled: event.target.checked })} /><span />启用流式输出（当前结构化任务自动使用非流式）</label>
            </div>
          </div>
          {editing && profiles.find((item) => item.id === editing)?.lastTestMessage && <div className={`test-result result-${profiles.find((item) => item.id === editing)?.lastTestStatus}`}><strong>最近测试</strong><span>{profiles.find((item) => item.id === editing)?.lastTestMessage}</span></div>}
          <div className="form-actions">
            {editing && <button disabled={testingId === editing} onClick={() => void test(editing)}>{testingId === editing ? '正在连接…' : '测试 API 连接'}</button>}
            <button onClick={reset}>取消编辑</button>
            <button className="primary" disabled={saving || !form.providerName.trim() || !form.baseUrl.trim() || !form.model.trim() || (!editing && !form.apiKey)} onClick={() => void save()}>{saving ? '正在保存…' : '保存配置'}</button>
          </div>
        </div>
      </div>
      <section className="task-routing panel">
        <div><p className="eyebrow">NARRATIVE AI ROUTING</p><h2>叙事任务模型路由</h2><p>留空时使用默认模型。不同任务拥有独立提示词模板与版本记录。</p></div>
        <div className="route-grid">{Object.entries(STORY_AI_TASK_LABELS).map(([taskType, label]) => <label key={taskType}><span>{label}</span><select value={routes.find((route) => route.taskType === taskType)?.profileId ?? ''} onChange={async (event) => { const route = { taskType: taskType as StoryTaskRoute['taskType'], profileId: event.target.value }; await window.jingciyuan.narrative.saveRoute(route); setRoutes((current) => [...current.filter((item) => item.taskType !== route.taskType), route]); setNotice({ kind: 'success', text: `${label}的模型路由已保存。` }) }}><option value="">使用默认模型</option>{profiles.filter((profile) => profile.enabled).map((profile) => <option key={profile.id} value={profile.id}>{profile.providerName} / {profile.model}</option>)}</select></label>)}</div>
      </section>
      <section className="prompt-settings panel">
        <div><p className="eyebrow">PROMPT VERSIONS</p><h2>叙事提示词模板</h2><p>每次保存都会生成新版本。恢复旧内容也会生成一个新的当前版本，不删除历史。</p></div>
        <div className="prompt-editor-grid"><aside>{Object.entries(STORY_AI_TASK_LABELS).map(([id,label]) => <button key={id} className={selectedPrompt === id ? 'active' : ''} onClick={() => { setSelectedPrompt(id as StoryAiTask); setPromptText(prompts.find((prompt) => prompt.taskType === id)?.content ?? '') }}>{label}<small>v{prompts.find((prompt) => prompt.taskType === id)?.version ?? 1}</small></button>)}</aside><div><textarea value={promptText} onChange={(event) => setPromptText(event.target.value)} /><footer><button className="primary" onClick={async () => { try { const saved = await window.jingciyuan.narrative.savePrompt(selectedPrompt, promptText); setPrompts((current) => [...current.filter((prompt) => prompt.taskType !== selectedPrompt), saved]); setNotice({ kind: 'success', text: `${STORY_AI_TASK_LABELS[selectedPrompt]}提示词已保存为 v${saved.version}。` }) } catch (error) { setNotice({ kind: 'error', text: readableError(error) }) } }}>保存新版本</button></footer><details><summary>查看与恢复历史版本</summary>{prompts.find((prompt) => prompt.taskType === selectedPrompt)?.versions.map((version) => <article key={version.id}><span>v{version.version} · {new Date(version.createdAt).toLocaleString()}</span><button onClick={() => setPromptText(version.content)}>载入到编辑器</button><pre>{version.content}</pre></article>)}</details></div></div>
      </section>
      <p className="database-path">角色数据库：{snapshot?.databasePath ?? '正在读取…'} · 应用版本 {snapshot?.version ?? '—'}</p>
    </section>
  )
}
