import type { TaskExecutionItem } from '../../../shared/types'

const statusLabel: Record<TaskExecutionItem['status'], string> = {
  not_started: '未开始',
  in_progress: '进行中',
  completed: '已完成',
  deferred: '已延后',
  skipped: '已跳过'
}

const formatFocused = (seconds: number) => seconds < 60 ? `${seconds} 秒` : `${Math.floor(seconds / 60)} 分钟`

interface TaskCardProps {
  task: TaskExecutionItem
  context: 'today' | 'upcoming' | 'plan'
  onOpen: (task: TaskExecutionItem) => void
  onStart?: (task: TaskExecutionItem) => void
  onMoveToday?: (task: TaskExecutionItem) => void
  onDefer?: (task: TaskExecutionItem) => void
  onSkip?: (task: TaskExecutionItem) => void
}

export function TaskCard({ task, context, onOpen, onStart, onMoveToday, onDefer, onSkip }: TaskCardProps) {
  const isDone = task.status === 'completed' || task.status === 'skipped'
  const progress = task.estimatedMinutes > 0
    ? Math.min(100, Math.round((task.actualFocusSeconds / 60 / task.estimatedMinutes) * 100))
    : 0
  return (
    <article className={`task-card status-${task.status}`} style={{ '--plan-color': task.planColor ?? '#345c49' } as React.CSSProperties}>
      <div className="task-card-accent" />
      <div className="task-card-topline">
        <div className="task-tags">
          <span>{task.type}</span>
          {task.priority && <span>{task.priority}</span>}
          <span className={`task-status ${task.status}`}>{statusLabel[task.status]}</span>
        </div>
        <span className="task-time">{task.estimatedMinutes} 分钟</span>
      </div>
      <p className="task-plan">{task.planName}{task.stageName ? ` · ${task.stageName}` : ''}</p>
      <h3>{task.name}</h3>
      <p className="task-purpose">{task.purpose}</p>
      <div className="task-progress" aria-label={`已专注 ${formatFocused(task.actualFocusSeconds)}`}>
        <div style={{ width: `${progress}%` }} />
      </div>
      <div className="task-progress-copy">
        <span>已专注 {formatFocused(task.actualFocusSeconds)}</span>
        <span>{isDone
          ? (task.status === 'completed' ? '任务已完成' : '任务已跳过')
          : (task.remainingEstimatedMinutes > 0 ? `预计剩余 ${task.remainingEstimatedMinutes} 分钟` : '已达到预计时长')}
        </span>
      </div>
      <div className="task-actions">
        {!isDone && context === 'today' && onStart && <button className="primary" onClick={() => onStart(task)}>开始专注</button>}
        {!isDone && context !== 'today' && onMoveToday && <button className="primary" onClick={() => onMoveToday(task)}>加入今日</button>}
        <button className="ghost" onClick={() => onOpen(task)}>查看任务</button>
        {!isDone && context === 'today' && onDefer && <button className="ghost" onClick={() => onDefer(task)}>移到明天</button>}
        {!isDone && context === 'today' && onSkip && <button className="ghost danger-text" onClick={() => onSkip(task)}>跳过</button>}
      </div>
    </article>
  )
}
