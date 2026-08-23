import { useEffect, useState } from 'react'
import type { LearningRecordItem } from '../../../shared/types'

const formatDuration = (seconds?: number) => {
  if (seconds == null) return ''
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return minutes ? `${minutes}分${rest ? `${rest}秒` : ''}` : `${rest}秒`
}

export function RecordsPage({ refreshSignal }: { refreshSignal: number }) {
  const [records, setRecords] = useState<LearningRecordItem[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    window.learningExecutor.getLearningRecords(200)
      .then((value) => { setRecords(value); setError('') })
      .catch((caught) => setError(caught instanceof Error ? caught.message : String(caught)))
  }, [refreshSignal])
  return (
    <section className="page records-page">
      <header className="page-header"><div><p className="eyebrow">执行证据</p><h1>学习记录</h1><p>专注时长、学习总结、困惑和成果按时间保存。</p></div></header>
      {error && <p className="inline-error">{error}</p>}
      {records.length === 0 ? <div className="empty-state compact-empty"><div className="empty-symbol">·</div><h2>还没有执行记录</h2><p>完成第一次专注或任务后，这里会出现真实记录。</p></div> : (
        <div className="record-list">{records.map((record) => (
          <article key={`${record.kind}-${record.id}`}>
            <div className={`record-icon ${record.kind}`}>{record.kind === 'focus' ? '◷' : record.kind === 'evidence' ? '◇' : '≡'}</div>
            <div><p className="eyebrow">{record.planName} · {new Date(record.occurredAt).toLocaleString()}</p><h3>{record.title}｜{record.taskName}</h3>{record.content && <p>{record.content}</p>}</div>
            {record.durationSeconds != null && <strong>{formatDuration(record.durationSeconds)}</strong>}
          </article>
        ))}</div>
      )}
    </section>
  )
}
