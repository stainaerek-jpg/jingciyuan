import { describe, expect, it } from 'vitest'
import { aiStructuredResultSchema } from './schemas'
import { buildBasicSummary, STAGES, stageIndex } from './stages'

describe('stage definitions', () => {
  it('keeps the fixed eight-stage order', () => {
    expect(STAGES).toHaveLength(8)
    expect(STAGES.map((stage) => stage.id)).toEqual([
      'seed', 'positioning', 'spirit', 'contradiction', 'appearance', 'glasses', 'expression', 'generation'
    ])
    expect(stageIndex('glasses')).toBe(5)
  })

  it('builds a deterministic basic-mode summary', () => {
    const summary = buildBasicSummary('seed', { origin: '想表达长期佩镜者的日常感受', firstFeeling: ['克制', '敏锐'] })
    expect(summary).toContain('想表达长期佩镜者的日常感受')
    expect(summary).toContain('克制、敏锐')
  })
})

describe('AI boundary validation', () => {
  it('rejects unstructured model output', () => {
    expect(aiStructuredResultSchema.safeParse({ answer: '直接覆盖用户设定' }).success).toBe(false)
  })
})
