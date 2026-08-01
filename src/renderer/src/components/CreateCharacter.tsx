import { useState } from 'react'
import type { CreateCharacterInput, EntryType } from '../../../shared/types'
import { readableError, useAppStore } from '../store'

const entries: Array<{ id: EntryType; title: string; description: string; symbol: string }> = [
  { id: 'blank', title: '从零开始', description: '没有明确想法也没关系，从固定引导逐步探索。', symbol: '○' },
  { id: 'sentence', title: '从一句话开始', description: '用一句已有描述作为角色种子。', symbol: '“' },
  { id: 'spirit', title: '从精神主题开始', description: '先确定她守护、反抗或追问的主题。', symbol: '◇' },
  { id: 'visual', title: '从视觉灵感开始', description: '记录视觉关键词与本地参考图片路径。', symbol: '▱' },
  { id: 'copy', title: '从已有角色复制', description: '复制完整数据结构，再安全地修改。', symbol: '⧉' }
]

export function CreateCharacter(): React.JSX.Element {
  const { characters, setPage, setActiveCharacter, setNotice, refreshCharacters } = useAppStore()
  const [entryType, setEntryType] = useState<EntryType>('blank')
  const [name, setName] = useState('未命名角色')
  const [seedText, setSeedText] = useState('')
  const [spiritTheme, setSpiritTheme] = useState('')
  const [visualKeywords, setVisualKeywords] = useState('')
  const [imagePath, setImagePath] = useState('')
  const [sourceCharacterId, setSourceCharacterId] = useState(characters[0]?.id ?? '')
  const [saving, setSaving] = useState(false)

  const create = async (): Promise<void> => {
    const input: CreateCharacterInput = { name, entryType, seedText, spiritTheme, visualKeywords, imagePath, sourceCharacterId }
    setSaving(true)
    try {
      const character = await window.jingciyuan.characters.create(input)
      setActiveCharacter(character)
      await refreshCharacters()
      setPage('workspace')
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="create-page">
      <button className="back-link" onClick={() => setPage('home')}>← 返回角色首页</button>
      <div className="narrow-heading">
        <p className="eyebrow">NEW CHARACTER</p>
        <h1>你想从哪里开始？</h1>
        <p>入口只决定初始信息放在哪里，不会改变后面的八阶段结构。</p>
      </div>
      <div className="entry-grid">
        {entries.map((entry) => (
          <button key={entry.id} className={`entry-card ${entryType === entry.id ? 'selected' : ''}`} onClick={() => setEntryType(entry.id)}>
            <span>{entry.symbol}</span>
            <strong>{entry.title}</strong>
            <small>{entry.description}</small>
          </button>
        ))}
      </div>
      <div className="create-form panel">
        <label>
          <span>暂定名称</span>
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} />
        </label>
        {entryType === 'sentence' && <label><span>一句角色描述</span><textarea value={seedText} onChange={(event) => setSeedText(event.target.value)} placeholder="例如：她总能看见别人忽略的细节，却不敢直视自己的需要。" /></label>}
        {entryType === 'spirit' && <label><span>精神主题</span><textarea value={spiritTheme} onChange={(event) => setSpiritTheme(event.target.value)} placeholder="例如：不被理解时仍然保留表达欲。" /></label>}
        {entryType === 'visual' && <>
          <label><span>视觉关键词</span><textarea value={visualKeywords} onChange={(event) => setVisualKeywords(event.target.value)} placeholder="雾蓝、透明材质、微微低头、锐利的窄框……" /></label>
          <label><span>本地参考图片路径（可选）</span><input value={imagePath} onChange={(event) => setImagePath(event.target.value)} placeholder="C:\\参考图\\角色灵感.png" /></label>
          <p className="field-note">MVP 仅记录路径，不上传或分析图片。</p>
        </>}
        {entryType === 'copy' && <label><span>选择已有角色</span><select value={sourceCharacterId} onChange={(event) => setSourceCharacterId(event.target.value)}><option value="">请选择</option>{characters.map((character) => <option key={character.id} value={character.id}>{character.name}</option>)}</select></label>}
        <div className="form-actions">
          <button onClick={() => setPage('home')}>取消</button>
          <button className="primary" disabled={saving || !name.trim() || (entryType === 'copy' && !sourceCharacterId)} onClick={() => void create()}>{saving ? '正在创建…' : '进入角色工作台 →'}</button>
        </div>
      </div>
    </section>
  )
}
