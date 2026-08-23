import type { CapabilityGuidedCoursePackage, LearningPlanPackage } from '../shared/types'

export function validPackage(): LearningPlanPackage {
  return {
    schemaVersion: '1.0.0',
    packageId: 'pkg-example-001',
    plan: {
      id: 'plan-example-001', version: '1.0.0', name: '通用示例计划', description: '不包含任何固定领域。',
      purpose: '完成可验证的学习目标。', startDate: '2026-08-03', expectedEndDate: '2026-08-09', totalWeeks: 1,
      weeklyStudyDays: 5, studyWeekdays: [1, 2, 3, 4, 5], suggestedDailyMinutes: 60, priority: 'medium',
      capabilityIds: ['cap-example-001'], finalOutcomes: ['一份可检查的最终成果']
    },
    capabilities: [{ id: 'cap-example-001', name: '示例能力', purpose: '支持计划目标' }],
    stages: [{
      id: 'stage-example-001', planId: 'plan-example-001', name: '第一阶段', purpose: '建立基础',
      startWeek: 1, endWeek: 1, outcomes: ['阶段成果'], completionCriteria: ['完成阶段任务']
    }],
    weeks: [{
      id: 'week-example-001', planId: 'plan-example-001', stageId: 'stage-example-001',
      weekIndex: 1, name: '第 1 周', objectives: ['完成基础任务']
    }],
    tasks: [{
      id: 'task-example-001', planId: 'plan-example-001', stageId: 'stage-example-001', weekId: 'week-example-001',
      capabilityIds: ['cap-example-001'], name: '示例任务', purpose: '完成一次学习活动', type: 'practice',
      estimatedMinutes: 60, suggestedDate: '2026-08-03', operationRequirements: ['执行并记录'],
      completionCriteria: ['保存学习记录'], outcomeRequirements: ['实践结果'], reviewRuleId: 'rule-example-001'
    }],
    reviewRules: [{
      id: 'rule-example-001', planId: 'plan-example-001', offsetDays: [1, 3, 7, 14, 30], forms: ['recall']
    }]
  }
}

export function validGuidedCourse(startDate = '2026-08-03', expectedEndDate = '2026-09-13', suffix = '001'): CapabilityGuidedCoursePackage {
  const courseId = `course-guided-${suffix}`
  const groupId = `group-guided-${suffix}`
  const capabilityId = `cap-guided-${suffix}`
  const unitId = `unit-guided-${suffix}`
  const sessionLearnId = `session-learn-${suffix}`
  const sessionValidateId = `session-validate-${suffix}`
  return {
    schemaVersion: '2.0.0', executionMode: 'capability_guided', packageId: `package-guided-${suffix}`,
    course: {
      id: courseId, version: '2.0.0', name: `能力课程 ${suffix}`, description: '领域中立的 V2 自动推进测试课程。',
      purpose: '验证一个可观察行为。', startDate, expectedEndDate, priority: 'normal',
      domain: { id: `domain-guided-${suffix}`, name: `测试领域 ${suffix}` }, weeklyCycles: 7, rotationWeight: 1,
      preferredDays: [1, 2, 3, 4, 5, 6, 7], dailyCycleLimit: 2, minimumCyclesPerWeek: 2, maximumCyclesPerWeek: 10,
      reviewIntervals: [1, 3, 7]
    },
    capabilityGroups: [{ id: groupId, name: '可观察行为', sequence: 1 }],
    atomicCapabilities: [{
      id: capabilityId, groupId, name: '完成一次可验证行为', description: '按明确标准完成一次操作。',
      useContext: '给定材料中', passCriteria: ['独立完成'], weight: 2, prerequisiteIds: []
    }],
    learningUnits: [{
      id: unitId, capabilityId, title: '建立并验证行为', objective: '独立完成行为', context: '给定材料',
      requiredKnowledge: ['一个明确标准'], sequence: 1, passCriteria: ['验证结果为 mastered'], reviewIntervals: [1, 3, 7]
    }],
    learningSessions: [
      { id: sessionLearnId, unitId, title: '理解标准', objective: '理解本轮标准', sessionType: 'understanding', durationMinutes: 25,
        material: { type: 'text', content: '外部课程材料' }, instructions: ['阅读标准', '完成一次辨认'],
        outputRequirement: { type: 'none', required: false }, sequence: 1, nextSessionId: sessionValidateId, required: true, validation: false },
      { id: sessionValidateId, unitId, title: '独立验证', objective: '独立完成本轮行为', sessionType: 'validation', durationMinutes: 25,
        material: { type: 'prompt', content: '外部验证材料' }, instructions: ['独立完成', '按标准自查'],
        outputRequirement: { type: 'short_response', required: true, prompt: '提交结果' }, sequence: 2, required: true, validation: true }
    ],
    feedbackDefinitions: [{
      id: `feedback-guided-${suffix}`, sessionId: sessionValidateId, mode: 'self_assessment', criteria: ['可以独立完成'],
      resultMapping: { independent: 'mastered', with_hint: 'passed_with_hint', unable: 'needs_reinforcement' }
    }]
  }
}
