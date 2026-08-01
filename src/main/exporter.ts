import { STAGES } from '../shared/stages'
import type { CharacterRecord } from '../shared/types'

function renderValue(value: unknown): string {
  if (Array.isArray(value)) return value.join('、')
  if (value === null || value === undefined || value === '') return '未确定'
  return String(value)
}

export function characterToMarkdown(character: CharacterRecord): string {
  const lines = [
    '---',
    `id: "${character.id}"`,
    `name: "${character.name.replace(/"/g, '\\"')}"`,
    `maturity: ${character.maturity}`,
    `updated: ${character.updatedAt}`,
    '---',
    '',
    `# ${character.name}`,
    '',
    `> ${character.summary}`,
    ''
  ]
  for (const definition of STAGES) {
    const stage = character.stages.find((item) => item.stageId === definition.id)
    if (!stage) continue
    lines.push(`## ${definition.number}. ${definition.title}`, '')
    lines.push(`- 状态：${stage.status}`)
    lines.push(`- 版本：${stage.version}`)
    lines.push(`- 阶段摘要：${stage.summary || '未确定'}`, '')
    for (const question of definition.questions) {
      if (stage.confirmed[question.id] !== undefined) {
        lines.push(`### ${question.prompt}`, '', renderValue(stage.confirmed[question.id]), '')
      }
    }
    if (stage.conflicts.length > 0) {
      lines.push('### 冲突与验证项', '')
      for (const conflict of stage.conflicts) lines.push(`- [${conflict.severity}] ${conflict.title}：${conflict.description}`)
      lines.push('')
    }
  }
  return lines.join('\n')
}
