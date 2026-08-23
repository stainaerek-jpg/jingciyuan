---
schema_version: "2.0"
execution_mode: capability_guided
package_id: package-structured-expression-v2
course_id: course-structured-expression-v2
version: 2.0.0
name: 结构化表达示例课程
description: 用于演示 V2 能力课程结构、自动队列和反馈路径的外部数据包。
purpose: 练习可观察、可验证的结构化表达行为。
start_date: 2026-08-03
expected_end_date: 2026-09-13
priority: normal
color: "#486A5A"
domain:
  id: domain-communication-example
  name: 表达训练
  description: 仅为示例课程的数据分类，不是软件内置领域。
weekly_cycles: 7
rotation_weight: 1
preferred_days: [monday, tuesday, wednesday, thursday, friday, saturday, sunday]
daily_cycle_limit: 2
minimum_cycles_per_week: 5
maximum_cycles_per_week: 10
review_intervals: [1, 3, 7, 14, 30]
tags: [v2-example]
---

# Course: 结构化表达示例课程

## Capability Group [group-clear-expression]: 清晰表达

### Atomic Capability [cap-state-one-point]: 用一句话说明一个明确观点

- description: 在一句话中给出观点和一个具体依据。
- use_context: 对一个给定案例做简短说明。
- pass_criteria: [包含明确观点, 包含一个可核对依据]
- weight: 1
- prerequisites: []

#### Learning Unit [unit-one-point]: 建立观点与依据结构

- objective: 使用“观点 + 依据”完成一句话表达。
- context: 给定一个日常案例。
- required_knowledge: [观点与描述的区别, 依据的可核对性]
- pass_criteria: [独立写出包含观点与依据的一句话]
- remediation_unit_id: unit-one-point-remediation
- next_unit_id: null
- review_intervals: [1, 3, 7]

##### Learning Session [session-one-point-understand]: 理解观点与依据

- objective: 能区分观点和依据。
- session_type: understanding
- duration_minutes: 25
- material: { type: text, content: 课程作者提供的观点与依据示例 }
- instructions: [阅读三个示例, 标记每个示例的观点, 标记对应依据]
- output_requirement: { type: none, required: false }
- sequence: 1
- next_session_id: session-one-point-validate
- is_required: true
- is_validation: false

##### Learning Session [session-one-point-validate]: 独立完成一句话表达

- objective: 独立写出包含观点与依据的一句话。
- session_type: validation
- duration_minutes: 25
- material: { type: prompt, content: 从课程给定案例中选择一个 }
- instructions: [先写观点, 再添加一个可核对依据, 删除无关形容词]
- output_requirement: { type: short_response, required: true, prompt: 写下一句话结果 }
- sequence: 2
- next_session_id: null
- is_required: true
- is_validation: true

```feedback
id: feedback-one-point-validate
mode: checklist
criteria: [是否包含明确观点, 是否包含一个可核对依据, 是否保持为一句话]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

#### Learning Unit [unit-one-point-remediation]: 补充区分练习

- objective: 通过更简单的例子重新区分观点和依据。
- context: 两项对照案例。
- required_knowledge: []
- pass_criteria: [正确完成两项区分]
- next_unit_id: null

##### Learning Session [session-one-point-remediation]: 两项对照练习

- objective: 正确区分两个例子中的观点和依据。
- session_type: remediation
- duration_minutes: 15
- material: { type: text, content: 课程作者提供的两项对照例 }
- instructions: [逐项阅读, 分别标记观点, 分别标记依据]
- output_requirement: { type: checklist, required: true }
- sequence: 1
- next_session_id: null
- is_required: false
- is_validation: false

```feedback
id: feedback-one-point-remediation
mode: checklist
criteria: [第一项区分正确, 第二项区分正确]
result_mapping:
  all_checked: mastered
  incomplete: needs_reinforcement
```

### Atomic Capability [cap-compare-two-options]: 按两个标准比较两个选项

- description: 明确列出两个标准，并据此比较两个选项。
- use_context: 在需要说明选择理由的情境中使用。
- pass_criteria: [列出两个标准, 两个选项都按相同标准比较]
- weight: 2
- prerequisites: [cap-state-one-point]

#### Learning Unit [unit-compare-two]: 完成双标准比较

- objective: 用相同的两个标准比较两个选项。
- context: 给定两个可比较对象。
- required_knowledge: [比较标准, 同标准比较]
- pass_criteria: [独立完成双标准比较]
- next_unit_id: null

##### Learning Session [session-compare-two-validate]: 双标准比较验证

- objective: 独立完成一次双标准比较。
- session_type: validation
- duration_minutes: 25
- material: { type: prompt, content: 课程作者提供的两个选项 }
- instructions: [写出两个标准, 按标准一比较, 按标准二比较, 给出选择]
- output_requirement: { type: long_response, required: true, prompt: 提交比较结果 }
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true

```feedback
id: feedback-compare-two-validate
mode: self_assessment
criteria: [两个标准明确, 两个选项使用相同标准, 选择理由与比较一致]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  unable: needs_reinforcement
```
