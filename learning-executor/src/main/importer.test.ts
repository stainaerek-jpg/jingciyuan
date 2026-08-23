import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseMarkdownPlan, validateAndNormalize, validateCapabilitySystem, validateGuidedCourse } from './importer'
import { validGuidedCourse, validPackage } from './test-fixtures'

describe('learning plan validation', () => {
  it('accepts a domain-neutral valid package', () => {
    const result = validateAndNormalize(validPackage())
    expect(result.issues.filter((entry) => entry.severity === 'error')).toEqual([])
    expect(result.plan?.tasks).toHaveLength(1)
  })

  it('preserves unknown fields in extensions and warns', () => {
    const input = validPackage()
    input.tasks[0].energyLevel = 'high'
    const result = validateAndNormalize(input)
    expect(result.issues).toContainEqual(expect.objectContaining({ code: 'unknown_field', path: '/tasks/0/energyLevel' }))
    expect(result.plan?.tasks[0].extensions).toMatchObject({ importedUnknown: { energyLevel: 'high' } })
    expect(result.plan?.tasks[0].energyLevel).toBeUndefined()
  })

  it('rejects duplicate task IDs and impossible dates', () => {
    const input = validPackage()
    input.tasks.push({ ...input.tasks[0] })
    input.plan.startDate = '2026-02-30'
    const result = validateAndNormalize(input)
    expect(result.issues).toContainEqual(expect.objectContaining({ code: 'duplicate_id' }))
    expect(result.issues).toContainEqual(expect.objectContaining({ code: 'invalid_date', path: '/plan/startDate' }))
  })

  it('keeps tasks without dates and reports them as unscheduled', () => {
    const input = validPackage()
    delete input.tasks[0].suggestedDate
    const result = validateAndNormalize(input)
    expect(result.issues).toContainEqual(expect.objectContaining({ code: 'unscheduled_tasks', severity: 'warning' }))
    expect(result.issues.some((entry) => entry.severity === 'error')).toBe(false)
  })

  it('parses constrained Markdown into the same internal shape', () => {
    const markdown = `---
schemaVersion: 1.0.0
packageId: pkg-markdown-001
planId: plan-markdown-001
version: 1.0.0
name: Markdown 示例
purpose: 验证受约束 Markdown
startDate: 2026-08-03
expectedEndDate: 2026-08-09
totalWeeks: 1
weeklyStudyDays: 5
suggestedDailyMinutes: 60
priority: medium
capabilityIds: [cap-markdown-001]
reviewOffsetsDays: [1, 3, 7, 14, 30]
reviewRuleId: rule-markdown-001
---
# Markdown 示例
## Description
一份可读、可解析的计划。
## Final Outcomes
- 一份最终成果
## Capability [cap-markdown-001]: 示例能力
- purpose: 支持计划目标
## Stage [stage-markdown-001]: 第一阶段
- purpose: 建立基础
- startWeek: 1
- endWeek: 1
- outcomes: 阶段成果
- completionCriteria: 完成阶段任务
### Week [week-markdown-001]: 第 1 周
- weekIndex: 1
- objectives: 完成本周目标
#### Task [task-markdown-001]: 示例任务
- purpose: 完成一次学习活动
- type: practice
- estimatedMinutes: 60
- suggestedDate: 2026-08-03
- capabilityIds: cap-markdown-001
- operationRequirements: 执行并记录
- completionCriteria: 保存学习记录
- outcomeRequirements: 实践结果
- reviewRuleId: rule-markdown-001
`
    const result = validateAndNormalize(parseMarkdownPlan(markdown))
    expect(result.issues.filter((entry) => entry.severity === 'error')).toEqual([])
    expect(result.plan?.plan.name).toBe('Markdown 示例')
    expect(result.plan?.tasks[0]).toMatchObject({ estimatedMinutes: 60, stageId: 'stage-markdown-001', weekId: 'week-markdown-001' })
  })

  it('accepts a standalone capability system and rejects parent cycles', () => {
    const standalone = {
      schemaVersion: '1.0.0',
      packageId: 'pkg-capability-001',
      capabilitySystem: { id: 'capsys-example-001', version: '1.0.0', name: '通用能力系统' },
      capabilities: [
        { id: 'cap-parent-001', name: '父能力', purpose: '组织子能力' },
        { id: 'cap-child-001', name: '子能力', purpose: '执行学习目标', parentId: 'cap-parent-001' }
      ]
    }
    expect(validateCapabilitySystem(standalone).issues.filter((entry) => entry.severity === 'error')).toEqual([])
    standalone.capabilities[0].parentId = 'cap-child-001'
    expect(validateCapabilitySystem(standalone).issues).toContainEqual(expect.objectContaining({ code: 'capability_cycle' }))
  })

  it('parses a standalone capability system from constrained Markdown', () => {
    const markdown = `---
contentKind: capability_system
schemaVersion: 1.0.0
packageId: pkg-caps-md-001
capabilitySystemId: capsys-md-001
version: 1.0.0
name: 能力系统
---
# 能力系统
## Capability [cap-md-parent-001]: 父能力
- purpose: 组织能力
## Capability [cap-md-child-001]: 子能力
- purpose: 支持目标
- parentId: cap-md-parent-001
`
    const result = validateCapabilitySystem(parseMarkdownPlan(markdown))
    expect(result.issues.filter((entry) => entry.severity === 'error')).toEqual([])
    expect(result.content?.capabilities[1].parentId).toBe('cap-md-parent-001')
  })

  it('parses the V2 Markdown hierarchy and snake_case envelope', () => {
    const markdown = readFileSync(join(process.cwd(), 'examples', 'example-guided-course-v2.md'), 'utf8')
    const result = validateGuidedCourse(parseMarkdownPlan(markdown))
    expect(result.issues.filter((entry) => entry.severity === 'error')).toEqual([])
    expect(result.content).toMatchObject({ schemaVersion: '2.0.0', executionMode: 'capability_guided' })
    expect(result.content?.capabilityGroups).toHaveLength(1)
    expect(result.content?.atomicCapabilities).toHaveLength(2)
    expect(result.content?.learningUnits).toHaveLength(3)
    expect(result.content?.learningSessions).toHaveLength(4)
    expect(result.content?.feedbackDefinitions).toHaveLength(3)
  })

  it('parses the complete English speaking and scene vocabulary course', () => {
    const markdown = readFileSync(join(process.cwd(), 'examples', 'english-speaking-scene-vocabulary-v2.md'), 'utf8')
    const result = validateGuidedCourse(parseMarkdownPlan(markdown))
    expect(result.issues.filter((entry) => entry.severity === 'error')).toEqual([])
    expect(result.content).toMatchObject({
      schemaVersion: '2.0.0',
      executionMode: 'capability_guided',
      course: {
        id: 'course-english-speaking-activation-v2',
        weeklyCycles: 12,
        dailyCycleLimit: 2,
        reviewIntervals: [1, 3, 7, 14, 30]
      }
    })
    expect(result.content?.capabilityGroups).toHaveLength(6)
    expect(result.content?.atomicCapabilities).toHaveLength(40)
    expect(result.content?.learningUnits).toHaveLength(40)
    expect(result.content?.learningSessions).toHaveLength(40)
    expect(result.content?.feedbackDefinitions).toHaveLength(40)
    expect(result.content?.learningSessions.every((session) => session.durationMinutes === 25)).toBe(true)
  })

  it('rejects V2 prerequisite cycles and dangling next-session references', () => {
    const input = validGuidedCourse()
    input.atomicCapabilities.push({
      id: 'cap-guided-cycle', groupId: input.capabilityGroups[0].id, name: '循环能力', description: '用于循环校验。',
      useContext: '测试', passCriteria: ['可验证'], weight: 1, prerequisiteIds: [input.atomicCapabilities[0].id]
    })
    input.atomicCapabilities[0].prerequisiteIds = ['cap-guided-cycle']
    input.learningSessions[0].nextSessionId = 'missing-session'
    const result = validateGuidedCourse(input)
    expect(result.issues).toContainEqual(expect.objectContaining({ code: 'prerequisite_cycle' }))
    expect(result.issues).toContainEqual(expect.objectContaining({ code: 'dangling_reference', path: expect.stringContaining('nextSessionId') }))
  })

  it('keeps the synthetic 12-week V1 Markdown fixture parseable without inventing atomic capabilities', () => {
    const samplePath = join(process.cwd(), 'fixtures', 'migration-v1', 'source.md')
    const result = validateAndNormalize(parseMarkdownPlan(readFileSync(samplePath, 'utf8')))
    expect(result.issues.filter((entry) => entry.severity === 'error')).toEqual([])
    expect(result.plan).toMatchObject({ schemaVersion: '1.0.0', plan: { totalWeeks: 12 } })
    expect(result.plan?.stages).toHaveLength(7)
    expect(result.plan?.weeks).toHaveLength(12)
    expect(result.plan?.tasks).toHaveLength(60)
  })
})
