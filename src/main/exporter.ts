import { STAGES } from '../shared/stages'
import type { CharacterRecord } from '../shared/types'
import { STORY_STATUS_LABELS } from '../shared/story-defaults'
import type { StoryRecord } from '../shared/story-types'
import { BRAND } from '../shared/brand'

function renderValue(value: unknown): string {
  if (Array.isArray(value)) return value.join('、')
  if (value === null || value === undefined || value === '') return '未确定'
  return String(value)
}

export function characterToMarkdown(character: CharacterRecord): string {
  const lines = [
    '---',
    `brand: ${BRAND.nameZh}`,
    `brand_id: ${BRAND.slug}`,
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

function tableCell(value: unknown): string {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\n/g, '<br>')
}

export function storyToMarkdown(story: StoryRecord, handoffOnly = false): string {
  if (handoffOnly && story.handoff) return handoffToMarkdown(story)
  const shots = story.storyboard.shots.map((shot) => `| ${shot.shotNumber} | ${shot.startTime.toFixed(1)}s | ${shot.duration.toFixed(1)}s | ${tableCell(shot.visual)} | ${tableCell(shot.dialogue || shot.narration)} |`).join('\n')
  return `# ${BRAND.nameZh}｜${story.title}

> ${story.storyNumber} · ${STORY_STATUS_LABELS[story.status]}

## 故事核心表述

${story.core.statement || '尚未确认'}

## 一句话摘要

${story.summary || '尚未填写'}

## 完整故事

${story.storyText || '尚未填写'}

## 人物与连续性

${story.characters.map((character) => `- ${character.characterName}：${character.assetLevel} / ${character.storyWeight}${character.isObserver ? ' / 观察层' : ''}`).join('\n') || '- 尚未关联角色'}

${story.impacts.map((impact) => `### ${impact.characterName}\n\n- 故事前：${impact.beforeState}\n- 故事后：${impact.afterState}\n- 连续性约束：${impact.continuityConstraints}\n- 已确认写回：${impact.confirmed ? '是' : '否'}`).join('\n\n')}

## 商业与商品关联（独立于故事正文）

- 品牌阶段：${story.coordinates.brandStage || '未设置'}
- 章节：${story.coordinates.chapter || '未设置'}
- 活动：${story.coordinates.campaign || '未设置'}
- 关联商品：${story.productAssociation.product || '无'}
- 删除商品后仍成立：${story.productAssociation.survivesRemoval ? '是' : '否'}

## 分镜

| 镜头 | 开始 | 时长 | 画面 | 台词 / 旁白 |
| --- | ---: | ---: | --- | --- |
${shots || '| — | — | — | 尚未创建分镜 | — |'}
`
}

export function handoffToMarkdown(story: StoryRecord): string {
  const content = story.handoff?.content ?? {}
  return `# ${BRAND.nameZh}｜${story.title} · 制作交接包

> 版本 ${story.handoff?.version ?? 0} · ${story.storyNumber}

${storyToMarkdown({ ...story, handoff: null })}

## 制作参数

- 视频比例：${String(content.videoRatio ?? story.metadata.videoRatio)}
- 目标分辨率：${String(content.targetResolution ?? story.metadata.targetResolution)}
- 总时长：${String(content.totalDuration ?? 0)} 秒
- 制作备注：${String(content.productionNotes ?? '')}
`
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function storyToPrintableHtml(story: StoryRecord): string {
  const markdown = story.handoff ? handoffToMarkdown(story) : storyToMarkdown(story)
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${escapeHtml(`${BRAND.nameZh}｜${story.title}`)}</title><style>
  body{font-family:"Microsoft YaHei",sans-serif;color:#262825;max-width:960px;margin:40px auto;line-height:1.7;padding:0 28px}
  h1{border-bottom:2px solid #246458;padding-bottom:12px}h2{margin-top:30px;color:#246458}pre{white-space:pre-wrap;font:inherit}
  @media print{body{margin:0;max-width:none}h2{break-after:avoid}}
  </style></head><body><pre>${escapeHtml(markdown)}</pre></body></html>`
}
