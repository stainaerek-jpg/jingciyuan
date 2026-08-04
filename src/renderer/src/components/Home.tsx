import { STAGE_BY_ID } from '../../../shared/stages'
import type { MaturityStatus } from '../../../shared/types'
import { readableError, useAppStore } from '../store'

const maturityLabel: Record<MaturityStatus, string> = {
  seed: '种子',
  forming: '形成中',
  testable: '可测试',
  complete: '基础卡完成'
}

function timeLabel(value: string): string {
  return new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}

export function Home(): React.JSX.Element {
  const { characters, loading, setPage, openCharacter, refreshCharacters, setNotice } = useAppStore()

  const duplicate = async (id: string): Promise<void> => {
    try {
      const copy = await window.yuguangli.characters.duplicate(id)
      await refreshCharacters()
      setNotice({ kind: 'success', text: `已创建“${copy.name}”。` })
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    }
  }

  const remove = async (id: string, name: string): Promise<void> => {
    if (!window.confirm(`确定删除“${name}”吗？该操作无法在应用内撤销。`)) return
    try {
      await window.yuguangli.characters.delete(id)
      await refreshCharacters()
      setNotice({ kind: 'success', text: '角色已删除。' })
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    }
  }

  const exportCharacter = async (id: string): Promise<void> => {
    try {
      const result = await window.yuguangli.characters.export(id, 'markdown')
      if (!result.canceled) setNotice({ kind: 'success', text: `已导出到 ${result.filePath}` })
    } catch (error) {
      setNotice({ kind: 'error', text: readableError(error) })
    }
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">YUGUANGLI · CHARACTER STUDIO</p>
          <h1>让角色一层一层地长出来</h1>
          <p>固定结构守住设定，AI 只在需要时协助。所有正式角色数据保存在本机。</p>
        </div>
        <button className="primary large" onClick={() => setPage('create')}>＋ 创建新角色</button>
      </div>

      {loading && characters.length === 0 ? <div className="empty-state">正在读取本地角色库…</div> : null}
      {!loading && characters.length === 0 ? (
        <div className="empty-state hero-empty">
          <span className="empty-orbit">✦</span>
          <h2>还没有角色</h2>
          <p>从一句模糊的感觉开始也可以。没有 API，八阶段基础流程仍然完整可用。</p>
          <button className="primary" onClick={() => setPage('create')}>创建第一个角色</button>
        </div>
      ) : (
        <div className="character-grid">
          {characters.map((character) => (
            <article className="character-card" key={character.id}>
              <div className="character-card-top">
                <span className={`maturity maturity-${character.maturity}`}>{maturityLabel[character.maturity]}</span>
                <button className="icon-button" title="更多信息" aria-label="更多信息">···</button>
              </div>
              <h2>{character.name}</h2>
              <p className="character-summary">{character.summary}</p>
              <div className="progress-line"><i style={{ width: `${character.completedCount / 8 * 100}%` }} /></div>
              <div className="character-meta">
                <span>阶段 {character.currentStageIndex + 1} · {STAGE_BY_ID[character.currentStage].title}</span>
                <span>{character.conflictCount > 0 ? `${character.conflictCount} 项提示` : '无冲突提示'}</span>
              </div>
              <div className="character-time">最后修改 {timeLabel(character.updatedAt)}</div>
              <div className="card-actions">
                <button className="primary" onClick={() => void openCharacter(character.id)}>继续创建</button>
                <button onClick={() => void duplicate(character.id)}>复制</button>
                <button onClick={() => void exportCharacter(character.id)}>导出</button>
                <button className="danger-text" onClick={() => void remove(character.id, character.name)}>删除</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
