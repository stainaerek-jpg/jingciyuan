---
schema_version: "2.0"
execution_mode: capability_guided
package_id: package-english-speaking-activation-v2
course_id: course-english-speaking-activation-v2
version: 2.0.0
name: 英语口语与场景词汇激活课程
description: 面向已有 CET-4 左右阅读基础、听说薄弱且不以考试为目标的学习者，把被动词汇转化为真实场景中的听懂、提取、表达与互动能力。
purpose: 通过 GPT 主学习环境与本地学习执行器的人工半自动闭环，建立功能性日常和工作英语口语基础。
start_date: 2026-08-03
expected_end_date: 2026-12-20
priority: high
color: "#3E6F88"
domain:
  id: domain-english-speaking
  name: 英语口语与场景词汇
  description: 非应试的口语、听力、场景句块激活和真实互动训练。
weekly_cycles: 12
rotation_weight: 2
preferred_days: [monday, tuesday, wednesday, thursday, friday, saturday]
daily_cycle_limit: 2
minimum_cycles_per_week: 10
maximum_cycles_per_week: 12
review_intervals: [1, 3, 7, 14, 30]
tags: [英语学习, 口语, 听力, 场景词汇, GPT协作, V2能力课程]
course_extensions:
  source_document: 英语口语与场景词汇激活课程-v1.0.md
  learner_profile:
    known: [自述具有CET-4左右阅读基础, 当前口语和听力薄弱, 不以考试为目标, 每天约可投入一小时]
    unverified: [实际词汇量, 发音可懂度, 自然语速听辨率, 连续表达时长, 口语焦虑程度]
  workflow:
    learning_executor: [显示今日周期, 提供课程上下文, 计时, 接收GPT总结, 保存证据, 调度复习]
    gpt: [生成动态词汇池, 提供听辨和口语互动, 调节难度, 聚焦纠错, 输出结构化总结]
    api_required: false
  daily_structure:
    cycle_a: 25分钟输入听辨与表达激活
    cycle_b: 25分钟口语互动纠错与迁移
    sync: 约10分钟启动切换和结果回传
  dynamic_vocabulary_pool:
    new_scene_chunks: 6至8条
    due_reviews: 4至6条
    repair_items: 2至4条
    spontaneous_gaps: 0至2条
    total: 12至18条
  estimated_learning_days: 120
  estimated_calendar_days: 140
  estimated_weeks: 20
  scheduler_mapping:
    initial_validation_cycles: 40
    generated_review_cycles: 200
    review_duration_minutes: 10
    total_queue_cycles: 240
    note: 每项原子能力首次通过后生成五个复习周期；未通过时使用现有强化路径，不虚报掌握。
  completion_boundary: 功能性交流课程结业不等于CET雅思或CEFR官方等级认证
---

# Course: 英语口语与场景词汇激活课程

本课程由学习执行器发起和记录，由 GPT 完成主要教学互动。执行器不需要 API，也不自动替学习者作出最终商业或能力判断。

## Capability Group [eng-g1-phonology]: 语音感知与可懂表达

- description: 建立重音、意群、关键音、弱读连读、语调和可懂度自我修复能力。

### Atomic Capability [eng-cap-p01]: 识别并模仿目标表达的重音

- description: 在跟读后保留目标短语和句子的主要重音位置。
- use_context: GPT 语音或音频短句的听辨与跟读。
- pass_criteria: ["能指出目标表达的主要重音","跟读后主要重音位置基本稳定","重音问题不持续妨碍理解"]
- weight: 1
- prerequisites: []

#### Learning Unit [eng-unit-p01]: 识别并模仿目标表达的重音训练与验证

- objective: 在跟读后保留目标短语和句子的主要重音位置。
- context: GPT 语音或音频短句的听辨与跟读。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能指出目标表达的主要重音","跟读后主要重音位置基本稳定","重音问题不持续妨碍理解"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-p01-validate]: 识别并模仿目标表达的重音｜25分钟实践验证

- objective: 在跟读后保留目标短语和句子的主要重音位置。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“GPT 语音或音频短句的听辨与跟读。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-p01
mode: external_ai
criteria: ["能指出目标表达的主要重音","跟读后主要重音位置基本稳定","重音问题不持续妨碍理解","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-p02]: 使用意群而非逐词朗读

- description: 按照意义分块说出短句，减少逐词停顿。
- use_context: 个人介绍、当日状态和工作动作的短句表达。
- pass_criteria: ["能把句子划分为合理意群","朗读或复述时不逐词停顿","能在新句中复用同一分块方法"]
- weight: 1
- prerequisites: ["eng-cap-p01"]

#### Learning Unit [eng-unit-p02]: 使用意群而非逐词朗读训练与验证

- objective: 按照意义分块说出短句，减少逐词停顿。
- context: 个人介绍、当日状态和工作动作的短句表达。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能把句子划分为合理意群","朗读或复述时不逐词停顿","能在新句中复用同一分块方法"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-p02-validate]: 使用意群而非逐词朗读｜25分钟实践验证

- objective: 按照意义分块说出短句，减少逐词停顿。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“个人介绍、当日状态和工作动作的短句表达。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-p02
mode: external_ai
criteria: ["能把句子划分为合理意群","朗读或复述时不逐词停顿","能在新句中复用同一分块方法","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-p03]: 纠正影响理解的关键音

- description: 识别本人高频混淆音，并完成最小必要纠正。
- use_context: 从真实录音中选择一个影响理解的音进行对比练习。
- pass_criteria: ["能识别一个本人高频混淆音","能在目标词中做出可辨别对比","能在个人化句子中保持基本可懂"]
- weight: 1
- prerequisites: ["eng-cap-p02"]

#### Learning Unit [eng-unit-p03]: 纠正影响理解的关键音训练与验证

- objective: 识别本人高频混淆音，并完成最小必要纠正。
- context: 从真实录音中选择一个影响理解的音进行对比练习。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能识别一个本人高频混淆音","能在目标词中做出可辨别对比","能在个人化句子中保持基本可懂"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-p03-validate]: 纠正影响理解的关键音｜25分钟实践验证

- objective: 识别本人高频混淆音，并完成最小必要纠正。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“从真实录音中选择一个影响理解的音进行对比练习。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-p03
mode: external_ai
criteria: ["能识别一个本人高频混淆音","能在目标词中做出可辨别对比","能在个人化句子中保持基本可懂","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-p04]: 感知常见弱读与连读

- description: 在自然短句中识别核心词，并模仿常见弱读或连读。
- use_context: GPT 语音短句、日常问答和工作场景对话。
- pass_criteria: ["能从包含弱读连读的短句中抓住核心词","能跟读一个常见弱读或连读片段","听不清局部时仍能判断句子大意"]
- weight: 1
- prerequisites: ["eng-cap-p03"]

#### Learning Unit [eng-unit-p04]: 感知常见弱读与连读训练与验证

- objective: 在自然短句中识别核心词，并模仿常见弱读或连读。
- context: GPT 语音短句、日常问答和工作场景对话。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能从包含弱读连读的短句中抓住核心词","能跟读一个常见弱读或连读片段","听不清局部时仍能判断句子大意"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-p04-validate]: 感知常见弱读与连读｜25分钟实践验证

- objective: 在自然短句中识别核心词，并模仿常见弱读或连读。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“GPT 语音短句、日常问答和工作场景对话。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-p04
mode: external_ai
criteria: ["能从包含弱读连读的短句中抓住核心词","能跟读一个常见弱读或连读片段","听不清局部时仍能判断句子大意","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-p05]: 控制基础语调

- description: 用不同语调区分陈述、提问和确认。
- use_context: 陈述当天事实、提出问题和确认重要信息。
- pass_criteria: ["陈述与一般疑问的语调可区分","确认语气能被对方识别","在短对话中至少正确使用两种语调"]
- weight: 1
- prerequisites: ["eng-cap-p04"]

#### Learning Unit [eng-unit-p05]: 控制基础语调训练与验证

- objective: 用不同语调区分陈述、提问和确认。
- context: 陈述当天事实、提出问题和确认重要信息。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["陈述与一般疑问的语调可区分","确认语气能被对方识别","在短对话中至少正确使用两种语调"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-p05-validate]: 控制基础语调｜25分钟实践验证

- objective: 用不同语调区分陈述、提问和确认。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“陈述当天事实、提出问题和确认重要信息。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-p05
mode: external_ai
criteria: ["陈述与一般疑问的语调可区分","确认语气能被对方识别","在短对话中至少正确使用两种语调","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-p06]: 自我监控可懂度

- description: 发现对方误解后，通过放慢、分块或重说恢复理解。
- use_context: 包含一次人为误解的综合语音角色扮演。
- pass_criteria: ["能识别对方没有理解","能使用放慢分块或重说中的至少一种策略","修复后对方能够确认核心意思"]
- weight: 1
- prerequisites: ["eng-cap-p05"]

#### Learning Unit [eng-unit-p06]: 自我监控可懂度训练与验证

- objective: 发现对方误解后，通过放慢、分块或重说恢复理解。
- context: 包含一次人为误解的综合语音角色扮演。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能识别对方没有理解","能使用放慢分块或重说中的至少一种策略","修复后对方能够确认核心意思"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-p06-validate]: 自我监控可懂度｜25分钟实践验证

- objective: 发现对方误解后，通过放慢、分块或重说恢复理解。
- session_type: stage_validation
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“包含一次人为误解的综合语音角色扮演。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果","本周期同时作为“语音感知与可懂表达”阶段综合验证，需覆盖本组已学习能力而非只完成单一示例"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-p06
mode: external_ai
criteria: ["能识别对方没有理解","能使用放慢分块或重说中的至少一种策略","修复后对方能够确认核心意思","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

## Capability Group [eng-g2-vocabulary]: 场景词汇与句块激活

- description: 把阅读中认识的词汇转化为在真实生活与工作场景中能够主动提取的表达。

### Atomic Capability [eng-cap-v01]: 根据当天经历提取词汇需求

- description: 从当天真实生活或工作中指出想说但不会说的内容。
- use_context: 把当天事实交给 GPT，建立动态场景词汇池。
- pass_criteria: ["能提供一个真实且具体的当天场景","能指出至少三个表达缺口","不为补足场景而编造经历"]
- weight: 1
- prerequisites: ["eng-cap-p06"]

#### Learning Unit [eng-unit-v01]: 根据当天经历提取词汇需求训练与验证

- objective: 从当天真实生活或工作中指出想说但不会说的内容。
- context: 把当天事实交给 GPT，建立动态场景词汇池。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能提供一个真实且具体的当天场景","能指出至少三个表达缺口","不为补足场景而编造经历"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-v01-validate]: 根据当天经历提取词汇需求｜25分钟实践验证

- objective: 从当天真实生活或工作中指出想说但不会说的内容。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“把当天事实交给 GPT，建立动态场景词汇池。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-v01
mode: external_ai
criteria: ["能提供一个真实且具体的当天场景","能指出至少三个表达缺口","不为补足场景而编造经历","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-v02]: 理解目标句块的意义与条件

- description: 区分相近表达的意义、搭配和适用场景。
- use_context: 当天动态词汇池中的高频短语、搭配和句型。
- pass_criteria: ["能用自己的话说明目标句块含义","能判断至少一个适用和一个不适用场景","能识别关键搭配限制"]
- weight: 1
- prerequisites: ["eng-cap-v01"]

#### Learning Unit [eng-unit-v02]: 理解目标句块的意义与条件训练与验证

- objective: 区分相近表达的意义、搭配和适用场景。
- context: 当天动态词汇池中的高频短语、搭配和句型。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能用自己的话说明目标句块含义","能判断至少一个适用和一个不适用场景","能识别关键搭配限制"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-v02-validate]: 理解目标句块的意义与条件｜25分钟实践验证

- objective: 区分相近表达的意义、搭配和适用场景。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“当天动态词汇池中的高频短语、搭配和句型。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-v02
mode: external_ai
criteria: ["能用自己的话说明目标句块含义","能判断至少一个适用和一个不适用场景","能识别关键搭配限制","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-v03]: 由情境提示主动提取表达

- description: 不看完整答案，根据中文或情境提示说出目标表达。
- use_context: 当天新表达与第 1、3、7、14、30 天到期表达。
- pass_criteria: ["至少尝试六条目标表达","至少四条能在无完整答案时提取","失败项被真实记录而非看答案后判定通过"]
- weight: 1
- prerequisites: ["eng-cap-v02"]

#### Learning Unit [eng-unit-v03]: 由情境提示主动提取表达训练与验证

- objective: 不看完整答案，根据中文或情境提示说出目标表达。
- context: 当天新表达与第 1、3、7、14、30 天到期表达。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["至少尝试六条目标表达","至少四条能在无完整答案时提取","失败项被真实记录而非看答案后判定通过"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-v03-validate]: 由情境提示主动提取表达｜25分钟实践验证

- objective: 不看完整答案，根据中文或情境提示说出目标表达。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“当天新表达与第 1、3、7、14、30 天到期表达。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-v03
mode: external_ai
criteria: ["至少尝试六条目标表达","至少四条能在无完整答案时提取","失败项被真实记录而非看答案后判定通过","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-v04]: 将表达放入个人真实句子

- description: 使用目标表达生成与本人真实生活或工作相关的句子。
- use_context: 眼镜、学习、项目、设计、状态与计划等个人场景。
- pass_criteria: ["至少四条表达进入个人化句子","句子内容符合学习者实际情况","主要错误不妨碍理解"]
- weight: 1
- prerequisites: ["eng-cap-v03"]

#### Learning Unit [eng-unit-v04]: 将表达放入个人真实句子训练与验证

- objective: 使用目标表达生成与本人真实生活或工作相关的句子。
- context: 眼镜、学习、项目、设计、状态与计划等个人场景。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["至少四条表达进入个人化句子","句子内容符合学习者实际情况","主要错误不妨碍理解"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-v04-validate]: 将表达放入个人真实句子｜25分钟实践验证

- objective: 使用目标表达生成与本人真实生活或工作相关的句子。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“眼镜、学习、项目、设计、状态与计划等个人场景。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-v04
mode: external_ai
criteria: ["至少四条表达进入个人化句子","句子内容符合学习者实际情况","主要错误不妨碍理解","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-v05]: 在问答中调用目标表达

- description: 回答 GPT 追问时调用目标表达并补充相关信息。
- use_context: 围绕当天场景进行控制式问答。
- pass_criteria: ["在至少四个回答中调用目标表达","至少两个回答包含额外相关信息","不依赖固定顺序背诵词表"]
- weight: 1
- prerequisites: ["eng-cap-v04"]

#### Learning Unit [eng-unit-v05]: 在问答中调用目标表达训练与验证

- objective: 回答 GPT 追问时调用目标表达并补充相关信息。
- context: 围绕当天场景进行控制式问答。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["在至少四个回答中调用目标表达","至少两个回答包含额外相关信息","不依赖固定顺序背诵词表"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-v05-validate]: 在问答中调用目标表达｜25分钟实践验证

- objective: 回答 GPT 追问时调用目标表达并补充相关信息。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“围绕当天场景进行控制式问答。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-v05
mode: external_ai
criteria: ["在至少四个回答中调用目标表达","至少两个回答包含额外相关信息","不依赖固定顺序背诵词表","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-v06]: 在角色扮演中调用目标表达

- description: 在角色和问题发生变化时仍能使用目标表达。
- use_context: 顾客、同事、朋友或陌生人的场景角色扮演。
- pass_criteria: ["完成一段不少于两分钟的角色扮演","至少使用四条目标表达","面对一个变化信息仍能继续互动"]
- weight: 1
- prerequisites: ["eng-cap-v05"]

#### Learning Unit [eng-unit-v06]: 在角色扮演中调用目标表达训练与验证

- objective: 在角色和问题发生变化时仍能使用目标表达。
- context: 顾客、同事、朋友或陌生人的场景角色扮演。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["完成一段不少于两分钟的角色扮演","至少使用四条目标表达","面对一个变化信息仍能继续互动"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-v06-validate]: 在角色扮演中调用目标表达｜25分钟实践验证

- objective: 在角色和问题发生变化时仍能使用目标表达。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“顾客、同事、朋友或陌生人的场景角色扮演。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-v06
mode: external_ai
criteria: ["完成一段不少于两分钟的角色扮演","至少使用四条目标表达","面对一个变化信息仍能继续互动","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-v07]: 将旧表达迁移到新场景

- description: 把已经学过的表达用于不同于原例句的新场景。
- use_context: 混合旧表达的未预演问题与新场景。
- pass_criteria: ["至少三条旧表达成功迁移","新句不是原例句的简单复读","能解释表达为什么适用于新场景"]
- weight: 1
- prerequisites: ["eng-cap-v06"]

#### Learning Unit [eng-unit-v07]: 将旧表达迁移到新场景训练与验证

- objective: 把已经学过的表达用于不同于原例句的新场景。
- context: 混合旧表达的未预演问题与新场景。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["至少三条旧表达成功迁移","新句不是原例句的简单复读","能解释表达为什么适用于新场景"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-v07-validate]: 将旧表达迁移到新场景｜25分钟实践验证

- objective: 把已经学过的表达用于不同于原例句的新场景。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“混合旧表达的未预演问题与新场景。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-v07
mode: external_ai
criteria: ["至少三条旧表达成功迁移","新句不是原例句的简单复读","能解释表达为什么适用于新场景","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-v08]: 管理不会表达的缺口

- description: 在忘词或缺少表达时使用改述、举例或请求帮助。
- use_context: 设置至少两个未知词缺口的综合词汇任务。
- pass_criteria: ["至少使用两种缺口处理策略","获得帮助后用英语重新说出完整意思","没有因单个未知词直接退出对话"]
- weight: 1
- prerequisites: ["eng-cap-v07"]

#### Learning Unit [eng-unit-v08]: 管理不会表达的缺口训练与验证

- objective: 在忘词或缺少表达时使用改述、举例或请求帮助。
- context: 设置至少两个未知词缺口的综合词汇任务。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["至少使用两种缺口处理策略","获得帮助后用英语重新说出完整意思","没有因单个未知词直接退出对话"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-v08-validate]: 管理不会表达的缺口｜25分钟实践验证

- objective: 在忘词或缺少表达时使用改述、举例或请求帮助。
- session_type: stage_validation
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“设置至少两个未知词缺口的综合词汇任务。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果","本周期同时作为“场景词汇与句块激活”阶段综合验证，需覆盖本组已学习能力而非只完成单一示例"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-v08
mode: external_ai
criteria: ["至少使用两种缺口处理策略","获得帮助后用英语重新说出完整意思","没有因单个未知词直接退出对话","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

## Capability Group [eng-g3-sentences]: 句子生成与时间关系

- description: 用基础句型表达状态、动作、经历、计划、原因、比较与不确定。

### Atomic Capability [eng-cap-s01]: 生成基本主谓宾句

- description: 用完整基础句表达谁做什么以及对象是什么。
- use_context: 日常动作、学习活动和工作任务。
- pass_criteria: ["能独立生成至少五个完整基础句","动作与对象关系清楚","主要语序问题不妨碍理解"]
- weight: 1
- prerequisites: ["eng-cap-v08"]

#### Learning Unit [eng-unit-s01]: 生成基本主谓宾句训练与验证

- objective: 用完整基础句表达谁做什么以及对象是什么。
- context: 日常动作、学习活动和工作任务。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能独立生成至少五个完整基础句","动作与对象关系清楚","主要语序问题不妨碍理解"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-s01-validate]: 生成基本主谓宾句｜25分钟实践验证

- objective: 用完整基础句表达谁做什么以及对象是什么。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“日常动作、学习活动和工作任务。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-s01
mode: external_ai
criteria: ["能独立生成至少五个完整基础句","动作与对象关系清楚","主要语序问题不妨碍理解","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-s02]: 表达状态与进行中动作

- description: 区分日常状态、常态动作和正在进行的事件。
- use_context: 描述此刻状态、平时习惯与当前工作。
- pass_criteria: ["能分别表达当前状态和正在进行的动作","能回答一个常态动作追问","三类表达的主要时间意义清楚"]
- weight: 1
- prerequisites: ["eng-cap-s01"]

#### Learning Unit [eng-unit-s02]: 表达状态与进行中动作训练与验证

- objective: 区分日常状态、常态动作和正在进行的事件。
- context: 描述此刻状态、平时习惯与当前工作。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能分别表达当前状态和正在进行的动作","能回答一个常态动作追问","三类表达的主要时间意义清楚"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-s02-validate]: 表达状态与进行中动作｜25分钟实践验证

- objective: 区分日常状态、常态动作和正在进行的事件。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“描述此刻状态、平时习惯与当前工作。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-s02
mode: external_ai
criteria: ["能分别表达当前状态和正在进行的动作","能回答一个常态动作追问","三类表达的主要时间意义清楚","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-s03]: 叙述已完成的过去事件

- description: 使用常见过去时表达已经发生的动作与结果。
- use_context: 描述昨天或最近一次真实工作经历。
- pass_criteria: ["能按顺序说出至少三个过去动作","高频动词过去式不持续妨碍理解","能回答发生时间或结果的追问"]
- weight: 1
- prerequisites: ["eng-cap-s02"]

#### Learning Unit [eng-unit-s03]: 叙述已完成的过去事件训练与验证

- objective: 使用常见过去时表达已经发生的动作与结果。
- context: 描述昨天或最近一次真实工作经历。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能按顺序说出至少三个过去动作","高频动词过去式不持续妨碍理解","能回答发生时间或结果的追问"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-s03-validate]: 叙述已完成的过去事件｜25分钟实践验证

- objective: 使用常见过去时表达已经发生的动作与结果。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“描述昨天或最近一次真实工作经历。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-s03
mode: external_ai
criteria: ["能按顺序说出至少三个过去动作","高频动词过去式不持续妨碍理解","能回答发生时间或结果的追问","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-s04]: 表达计划意图与下一步

- description: 说明准备做什么、为什么以及下一步是什么。
- use_context: 学习计划、工作安排和个人行动。
- pass_criteria: ["能表达至少两个未来计划","能说明一个计划理由","能回答何时或如何开始的追问"]
- weight: 1
- prerequisites: ["eng-cap-s03"]

#### Learning Unit [eng-unit-s04]: 表达计划意图与下一步训练与验证

- objective: 说明准备做什么、为什么以及下一步是什么。
- context: 学习计划、工作安排和个人行动。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能表达至少两个未来计划","能说明一个计划理由","能回答何时或如何开始的追问"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-s04-validate]: 表达计划意图与下一步｜25分钟实践验证

- objective: 说明准备做什么、为什么以及下一步是什么。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“学习计划、工作安排和个人行动。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-s04
mode: external_ai
criteria: ["能表达至少两个未来计划","能说明一个计划理由","能回答何时或如何开始的追问","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-s05]: 表达原因结果与转折

- description: 使用基础连接方式组织原因、结果和转折。
- use_context: 说明工作选择、学习困难与实际结果。
- pass_criteria: ["正确使用 because、so、but 或等价表达","至少连接三条相关信息","原因与结果关系基本合理"]
- weight: 1
- prerequisites: ["eng-cap-s04"]

#### Learning Unit [eng-unit-s05]: 表达原因结果与转折训练与验证

- objective: 使用基础连接方式组织原因、结果和转折。
- context: 说明工作选择、学习困难与实际结果。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["正确使用 because、so、but 或等价表达","至少连接三条相关信息","原因与结果关系基本合理"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-s05-validate]: 表达原因结果与转折｜25分钟实践验证

- objective: 使用基础连接方式组织原因、结果和转折。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“说明工作选择、学习困难与实际结果。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-s05
mode: external_ai
criteria: ["正确使用 because、so、but 或等价表达","至少连接三条相关信息","原因与结果关系基本合理","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-s06]: 比较选项并说明偏好

- description: 按相同标准比较两个选项，并给出个人偏好与理由。
- use_context: 比较两副眼镜、两个设计方向或两种学习方案。
- pass_criteria: ["两个选项按至少两个相同标准比较","明确表达偏好","给出至少一个与比较一致的理由"]
- weight: 1
- prerequisites: ["eng-cap-s05"]

#### Learning Unit [eng-unit-s06]: 比较选项并说明偏好训练与验证

- objective: 按相同标准比较两个选项，并给出个人偏好与理由。
- context: 比较两副眼镜、两个设计方向或两种学习方案。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["两个选项按至少两个相同标准比较","明确表达偏好","给出至少一个与比较一致的理由"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-s06-validate]: 比较选项并说明偏好｜25分钟实践验证

- objective: 按相同标准比较两个选项，并给出个人偏好与理由。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“比较两副眼镜、两个设计方向或两种学习方案。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-s06
mode: external_ai
criteria: ["两个选项按至少两个相同标准比较","明确表达偏好","给出至少一个与比较一致的理由","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-s07]: 表达不确定与条件

- description: 在信息不足时表达尚未决定、可能性或条件。
- use_context: 真实工作中尚未确认的方案、时间与选择。
- pass_criteria: ["至少使用两种不确定表达","能说明需要什么条件或信息","不把未知信息说成已确定事实"]
- weight: 1
- prerequisites: ["eng-cap-s06"]

#### Learning Unit [eng-unit-s07]: 表达不确定与条件训练与验证

- objective: 在信息不足时表达尚未决定、可能性或条件。
- context: 真实工作中尚未确认的方案、时间与选择。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["至少使用两种不确定表达","能说明需要什么条件或信息","不把未知信息说成已确定事实"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-s07-validate]: 表达不确定与条件｜25分钟实践验证

- objective: 在信息不足时表达尚未决定、可能性或条件。
- session_type: stage_validation
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“真实工作中尚未确认的方案、时间与选择。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果","本周期同时作为“句子生成与时间关系”阶段综合验证，需覆盖本组已学习能力而非只完成单一示例"]
- output_requirement: {"type":"long_response","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-s07
mode: external_ai
criteria: ["至少使用两种不确定表达","能说明需要什么条件或信息","不把未知信息说成已确定事实","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

## Capability Group [eng-g4-listening]: 听力理解与信息处理

- description: 在短句与短对话中抓住主旨和关键事实，并通过澄清策略维持理解。

### Atomic Capability [eng-cap-l01]: 预测场景中的可能信息

- description: 听前根据人物、地点和目的预测可能出现的信息。
- use_context: 熟悉的生活或工作短对话。
- pass_criteria: ["能在听前说出场景目的","能预测至少三个可能关键词","听后能修正与实际不符的预测"]
- weight: 1
- prerequisites: ["eng-cap-s07"]

#### Learning Unit [eng-unit-l01]: 预测场景中的可能信息训练与验证

- objective: 听前根据人物、地点和目的预测可能出现的信息。
- context: 熟悉的生活或工作短对话。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能在听前说出场景目的","能预测至少三个可能关键词","听后能修正与实际不符的预测"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-l01-validate]: 预测场景中的可能信息｜25分钟实践验证

- objective: 听前根据人物、地点和目的预测可能出现的信息。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“熟悉的生活或工作短对话。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-l01
mode: external_ai
criteria: ["能在听前说出场景目的","能预测至少三个可能关键词","听后能修正与实际不符的预测","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-l02]: 抓取短句中的核心词

- description: 不要求逐词听写，抓住决定句子意义的核心词。
- use_context: GPT 语音提供的五至八个自然短句。
- pass_criteria: ["多数短句能记录核心词","能依据核心词说明大意","局部未听清时不伪造内容"]
- weight: 1
- prerequisites: ["eng-cap-l01"]

#### Learning Unit [eng-unit-l02]: 抓取短句中的核心词训练与验证

- objective: 不要求逐词听写，抓住决定句子意义的核心词。
- context: GPT 语音提供的五至八个自然短句。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["多数短句能记录核心词","能依据核心词说明大意","局部未听清时不伪造内容"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-l02-validate]: 抓取短句中的核心词｜25分钟实践验证

- objective: 不要求逐词听写，抓住决定句子意义的核心词。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“GPT 语音提供的五至八个自然短句。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-l02
mode: external_ai
criteria: ["多数短句能记录核心词","能依据核心词说明大意","局部未听清时不伪造内容","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-l03]: 理解短对话主旨

- description: 在最多听两遍后复述短对话的主要意思。
- use_context: 主题熟悉、长度受控的英语短对话。
- pass_criteria: ["能指出人物与主要目的","能复述主要结果或问题","不把单个熟悉词误当作整体主旨"]
- weight: 1
- prerequisites: ["eng-cap-l02"]

#### Learning Unit [eng-unit-l03]: 理解短对话主旨训练与验证

- objective: 在最多听两遍后复述短对话的主要意思。
- context: 主题熟悉、长度受控的英语短对话。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能指出人物与主要目的","能复述主要结果或问题","不把单个熟悉词误当作整体主旨"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-l03-validate]: 理解短对话主旨｜25分钟实践验证

- objective: 在最多听两遍后复述短对话的主要意思。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“主题熟悉、长度受控的英语短对话。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-l03
mode: external_ai
criteria: ["能指出人物与主要目的","能复述主要结果或问题","不把单个熟悉词误当作整体主旨","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-l04]: 捕捉关键事实

- description: 从听力中捕捉时间、数量、对象、动作和选择。
- use_context: 包含至少三类关键事实的短音频。
- pass_criteria: ["关键事实问题正确率达到百分之七十","能区分听到的事实与个人推测","最多听两遍后提交结果"]
- weight: 1
- prerequisites: ["eng-cap-l03"]

#### Learning Unit [eng-unit-l04]: 捕捉关键事实训练与验证

- objective: 从听力中捕捉时间、数量、对象、动作和选择。
- context: 包含至少三类关键事实的短音频。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["关键事实问题正确率达到百分之七十","能区分听到的事实与个人推测","最多听两遍后提交结果"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-l04-validate]: 捕捉关键事实｜25分钟实践验证

- objective: 从听力中捕捉时间、数量、对象、动作和选择。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“包含至少三类关键事实的短音频。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-l04
mode: external_ai
criteria: ["关键事实问题正确率达到百分之七十","能区分听到的事实与个人推测","最多听两遍后提交结果","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-l05]: 承受局部未听懂

- description: 在局部信息缺失时继续跟随对话并保留已确定内容。
- use_context: 带有一至两个陌生词的短对话。
- pass_criteria: ["能指出已听懂和未听懂的部分","能继续回答主旨问题","不会因单个陌生词停止整个任务"]
- weight: 1
- prerequisites: ["eng-cap-l04"]

#### Learning Unit [eng-unit-l05]: 承受局部未听懂训练与验证

- objective: 在局部信息缺失时继续跟随对话并保留已确定内容。
- context: 带有一至两个陌生词的短对话。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能指出已听懂和未听懂的部分","能继续回答主旨问题","不会因单个陌生词停止整个任务"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-l05-validate]: 承受局部未听懂｜25分钟实践验证

- objective: 在局部信息缺失时继续跟随对话并保留已确定内容。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“带有一至两个陌生词的短对话。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-l05
mode: external_ai
criteria: ["能指出已听懂和未听懂的部分","能继续回答主旨问题","不会因单个陌生词停止整个任务","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-l06]: 请求重复放慢或改述

- description: 主动使用英语请求重复、降低语速或换一种说法。
- use_context: GPT 故意提供一次过快或信息密集的语音输入。
- pass_criteria: ["至少正确使用两种澄清请求","澄清后能复述关键信息","请求方式适合当时的问题"]
- weight: 1
- prerequisites: ["eng-cap-l05"]

#### Learning Unit [eng-unit-l06]: 请求重复放慢或改述训练与验证

- objective: 主动使用英语请求重复、降低语速或换一种说法。
- context: GPT 故意提供一次过快或信息密集的语音输入。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["至少正确使用两种澄清请求","澄清后能复述关键信息","请求方式适合当时的问题"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-l06-validate]: 请求重复放慢或改述｜25分钟实践验证

- objective: 主动使用英语请求重复、降低语速或换一种说法。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“GPT 故意提供一次过快或信息密集的语音输入。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-l06
mode: external_ai
criteria: ["至少正确使用两种澄清请求","澄清后能复述关键信息","请求方式适合当时的问题","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-l07]: 听后复述并回应

- description: 在理解输入后复述核心意思并给出相关回应或下一问。
- use_context: 六十至九十秒的阶段综合听说任务。
- pass_criteria: ["最多听两遍后复述主旨","关键事实问题正确率达到百分之七十","能给出相关回应或提出下一问"]
- weight: 1
- prerequisites: ["eng-cap-l06"]

#### Learning Unit [eng-unit-l07]: 听后复述并回应训练与验证

- objective: 在理解输入后复述核心意思并给出相关回应或下一问。
- context: 六十至九十秒的阶段综合听说任务。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["最多听两遍后复述主旨","关键事实问题正确率达到百分之七十","能给出相关回应或提出下一问"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-l07-validate]: 听后复述并回应｜25分钟实践验证

- objective: 在理解输入后复述核心意思并给出相关回应或下一问。
- session_type: stage_validation
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“六十至九十秒的阶段综合听说任务。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果","本周期同时作为“听力理解与信息处理”阶段综合验证，需覆盖本组已学习能力而非只完成单一示例"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-l07
mode: external_ai
criteria: ["最多听两遍后复述主旨","关键事实问题正确率达到百分之七十","能给出相关回应或提出下一问","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

## Capability Group [eng-g5-interaction]: 互动与会话管理

- description: 发起、维持、修复和结束真实对话，在卡顿时继续使用英语。

### Atomic Capability [eng-cap-i01]: 发起与结束对话

- description: 自然问候、进入主题、总结并结束一段对话。
- use_context: 朋友、同事和服务场景中的简短会话。
- pass_criteria: ["能使用自然开场进入主题","能维持至少三个来回","能用总结或告别语结束"]
- weight: 1
- prerequisites: ["eng-cap-l07"]

#### Learning Unit [eng-unit-i01]: 发起与结束对话训练与验证

- objective: 自然问候、进入主题、总结并结束一段对话。
- context: 朋友、同事和服务场景中的简短会话。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能使用自然开场进入主题","能维持至少三个来回","能用总结或告别语结束"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-i01-validate]: 发起与结束对话｜25分钟实践验证

- objective: 自然问候、进入主题、总结并结束一段对话。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“朋友、同事和服务场景中的简短会话。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-i01
mode: external_ai
criteria: ["能使用自然开场进入主题","能维持至少三个来回","能用总结或告别语结束","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-i02]: 回答并补充信息

- description: 避免只回答 yes 或 no，主动追加一条相关信息。
- use_context: GPT 连续提出五个熟悉主题问题。
- pass_criteria: ["多数回答不止一个词","至少四次追加相关信息","补充内容与问题一致"]
- weight: 1
- prerequisites: ["eng-cap-i01"]

#### Learning Unit [eng-unit-i02]: 回答并补充信息训练与验证

- objective: 避免只回答 yes 或 no，主动追加一条相关信息。
- context: GPT 连续提出五个熟悉主题问题。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["多数回答不止一个词","至少四次追加相关信息","补充内容与问题一致"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-i02-validate]: 回答并补充信息｜25分钟实践验证

- objective: 避免只回答 yes 或 no，主动追加一条相关信息。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“GPT 连续提出五个熟悉主题问题。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-i02
mode: external_ai
criteria: ["多数回答不止一个词","至少四次追加相关信息","补充内容与问题一致","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-i03]: 提出相关追问

- description: 根据对方刚才的回答提出自然且相关的下一问。
- use_context: 信息逐步展开的双向对话。
- pass_criteria: ["至少提出三个相关追问","追问依据对方实际回答","没有只执行预写问题清单"]
- weight: 1
- prerequisites: ["eng-cap-i02"]

#### Learning Unit [eng-unit-i03]: 提出相关追问训练与验证

- objective: 根据对方刚才的回答提出自然且相关的下一问。
- context: 信息逐步展开的双向对话。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["至少提出三个相关追问","追问依据对方实际回答","没有只执行预写问题清单"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-i03-validate]: 提出相关追问｜25分钟实践验证

- objective: 根据对方刚才的回答提出自然且相关的下一问。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“信息逐步展开的双向对话。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-i03
mode: external_ai
criteria: ["至少提出三个相关追问","追问依据对方实际回答","没有只执行预写问题清单","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-i04]: 表示理解兴趣与回应

- description: 使用简短反馈信号维持会话轮次。
- use_context: 围绕近期经历的轻量交流。
- pass_criteria: ["至少使用三种自然反馈表达","反馈与对方内容相符","反馈后能继续回答或追问"]
- weight: 1
- prerequisites: ["eng-cap-i03"]

#### Learning Unit [eng-unit-i04]: 表示理解兴趣与回应训练与验证

- objective: 使用简短反馈信号维持会话轮次。
- context: 围绕近期经历的轻量交流。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["至少使用三种自然反馈表达","反馈与对方内容相符","反馈后能继续回答或追问"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-i04-validate]: 表示理解兴趣与回应｜25分钟实践验证

- objective: 使用简短反馈信号维持会话轮次。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“围绕近期经历的轻量交流。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-i04
mode: external_ai
criteria: ["至少使用三种自然反馈表达","反馈与对方内容相符","反馈后能继续回答或追问","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-i05]: 确认理解

- description: 用确认问句或改述核对重要信息。
- use_context: 包含时间、对象或下一步安排的工作对话。
- pass_criteria: ["至少主动确认两项重要信息","确认内容与原信息一致","确认后能说明下一步"]
- weight: 1
- prerequisites: ["eng-cap-i04"]

#### Learning Unit [eng-unit-i05]: 确认理解训练与验证

- objective: 用确认问句或改述核对重要信息。
- context: 包含时间、对象或下一步安排的工作对话。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["至少主动确认两项重要信息","确认内容与原信息一致","确认后能说明下一步"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-i05-validate]: 确认理解｜25分钟实践验证

- objective: 用确认问句或改述核对重要信息。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“包含时间、对象或下一步安排的工作对话。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-i05
mode: external_ai
criteria: ["至少主动确认两项重要信息","确认内容与原信息一致","确认后能说明下一步","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-i06]: 处理误解并纠正自己

- description: 使用改述和自我修正表达恢复共同理解。
- use_context: GPT 设置一次误解并要求学习者纠正。
- pass_criteria: ["能使用 I mean 或等价修正表达","能把原意换一种说法","修复后双方对核心意思达成一致"]
- weight: 1
- prerequisites: ["eng-cap-i05"]

#### Learning Unit [eng-unit-i06]: 处理误解并纠正自己训练与验证

- objective: 使用改述和自我修正表达恢复共同理解。
- context: GPT 设置一次误解并要求学习者纠正。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["能使用 I mean 或等价修正表达","能把原意换一种说法","修复后双方对核心意思达成一致"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-i06-validate]: 处理误解并纠正自己｜25分钟实践验证

- objective: 使用改述和自我修正表达恢复共同理解。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“GPT 设置一次误解并要求学习者纠正。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-i06
mode: external_ai
criteria: ["能使用 I mean 或等价修正表达","能把原意换一种说法","修复后双方对核心意思达成一致","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-i07]: 在压力下维持英语

- description: 卡顿后使用填充、改述或请求帮助继续完成对话。
- use_context: 六至八分钟含信息缺口的阶段综合对话。
- pass_criteria: ["卡顿时至少使用两种维持策略","对话没有因一次忘词退出","能完成原定交流任务"]
- weight: 1
- prerequisites: ["eng-cap-i06"]

#### Learning Unit [eng-unit-i07]: 在压力下维持英语训练与验证

- objective: 卡顿后使用填充、改述或请求帮助继续完成对话。
- context: 六至八分钟含信息缺口的阶段综合对话。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["卡顿时至少使用两种维持策略","对话没有因一次忘词退出","能完成原定交流任务"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-i07-validate]: 在压力下维持英语｜25分钟实践验证

- objective: 卡顿后使用填充、改述或请求帮助继续完成对话。
- session_type: stage_validation
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“六至八分钟含信息缺口的阶段综合对话。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果","本周期同时作为“互动与会话管理”阶段综合验证，需覆盖本组已学习能力而非只完成单一示例"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-i07
mode: external_ai
criteria: ["卡顿时至少使用两种维持策略","对话没有因一次忘词退出","能完成原定交流任务","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

## Capability Group [eng-g6-transfer]: 叙述、迁移与自主调节

- description: 完成连续叙述、流程解释、跨场景迁移和基于证据的学习复盘。

### Atomic Capability [eng-cap-t01]: 连续描述熟悉主题

- description: 围绕熟悉主题连续表达两至三分钟并保持基本结构。
- use_context: 个人近况、正在做的项目或一个兴趣。
- pass_criteria: ["连续表达达到两分钟","内容包含开头主体和简单结尾","能回答至少两个相关追问"]
- weight: 1
- prerequisites: ["eng-cap-i07"]

#### Learning Unit [eng-unit-t01]: 连续描述熟悉主题训练与验证

- objective: 围绕熟悉主题连续表达两至三分钟并保持基本结构。
- context: 个人近况、正在做的项目或一个兴趣。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["连续表达达到两分钟","内容包含开头主体和简单结尾","能回答至少两个相关追问"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-t01-validate]: 连续描述熟悉主题｜25分钟实践验证

- objective: 围绕熟悉主题连续表达两至三分钟并保持基本结构。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“个人近况、正在做的项目或一个兴趣。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-t01
mode: external_ai
criteria: ["连续表达达到两分钟","内容包含开头主体和简单结尾","能回答至少两个相关追问","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-t02]: 按时间顺序叙述经历

- description: 使用时间标记和顺序词讲述一天或一次真实经历。
- use_context: 工作日、学习日或最近完成的一项任务。
- pass_criteria: ["至少包含三个按顺序发生的动作","能使用时间或顺序标记","能说明结果或当前状态"]
- weight: 1
- prerequisites: ["eng-cap-t01"]

#### Learning Unit [eng-unit-t02]: 按时间顺序叙述经历训练与验证

- objective: 使用时间标记和顺序词讲述一天或一次真实经历。
- context: 工作日、学习日或最近完成的一项任务。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["至少包含三个按顺序发生的动作","能使用时间或顺序标记","能说明结果或当前状态"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-t02-validate]: 按时间顺序叙述经历｜25分钟实践验证

- objective: 使用时间标记和顺序词讲述一天或一次真实经历。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“工作日、学习日或最近完成的一项任务。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-t02
mode: external_ai
criteria: ["至少包含三个按顺序发生的动作","能使用时间或顺序标记","能说明结果或当前状态","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-t03]: 解释工作过程或简单概念

- description: 面向不了解背景的人分步骤解释一个熟悉流程。
- use_context: 眼镜拍摄、SKU 整理、设计分析或学习流程。
- pass_criteria: ["流程至少包含三个清楚步骤","能解释一个步骤的原因","能回答一个澄清问题"]
- weight: 1
- prerequisites: ["eng-cap-t02"]

#### Learning Unit [eng-unit-t03]: 解释工作过程或简单概念训练与验证

- objective: 面向不了解背景的人分步骤解释一个熟悉流程。
- context: 眼镜拍摄、SKU 整理、设计分析或学习流程。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["流程至少包含三个清楚步骤","能解释一个步骤的原因","能回答一个澄清问题"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-t03-validate]: 解释工作过程或简单概念｜25分钟实践验证

- objective: 面向不了解背景的人分步骤解释一个熟悉流程。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“眼镜拍摄、SKU 整理、设计分析或学习流程。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-t03
mode: external_ai
criteria: ["流程至少包含三个清楚步骤","能解释一个步骤的原因","能回答一个澄清问题","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-t04]: 依据反馈重说并迁移

- description: 纠错后不看答案重说原意，并在新情境中再次使用。
- use_context: 从本课程历史记录中选择一个高频错误。
- pass_criteria: ["保存原句与修正句","不看答案完成重说","在新句或新场景中正确迁移"]
- weight: 1
- prerequisites: ["eng-cap-t03"]

#### Learning Unit [eng-unit-t04]: 依据反馈重说并迁移训练与验证

- objective: 纠错后不看答案重说原意，并在新情境中再次使用。
- context: 从本课程历史记录中选择一个高频错误。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["保存原句与修正句","不看答案完成重说","在新句或新场景中正确迁移"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-t04-validate]: 依据反馈重说并迁移｜25分钟实践验证

- objective: 纠错后不看答案重说原意，并在新情境中再次使用。
- session_type: external_ai_practice
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“从本课程历史记录中选择一个高频错误。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-t04
mode: external_ai
criteria: ["保存原句与修正句","不看答案完成重说","在新句或新场景中正确迁移","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

### Atomic Capability [eng-cap-t05]: 复盘并选择下一步重点

- description: 根据学习证据识别强项、薄弱项和下一周期重点。
- use_context: 八至十分钟综合对话与课程证据包复盘。
- pass_criteria: ["40项能力中至少32项有独立通过证据","生活对话工作说明和问题处理三类任务均有证据","形成一至三项下一阶段重点且区分事实判断和未知"]
- weight: 1
- prerequisites: ["eng-cap-t04"]

#### Learning Unit [eng-unit-t05]: 复盘并选择下一步重点训练与验证

- objective: 根据学习证据识别强项、薄弱项和下一周期重点。
- context: 八至十分钟综合对话与课程证据包复盘。
- required_knowledge: ["当前课程阶段","当天真实场景","到期复习表达","上次待修复项"]
- pass_criteria: ["40项能力中至少32项有独立通过证据","生活对话工作说明和问题处理三类任务均有证据","形成一至三项下一阶段重点且区分事实判断和未知"]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    workflow: GPT主学习环境_学习执行器负责发起与回传
    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录

##### Learning Session [eng-session-t05-validate]: 复盘并选择下一步重点｜25分钟实践验证

- objective: 根据学习证据识别强项、薄弱项和下一周期重点。
- session_type: stage_validation
- duration_minutes: 25
- material: {"type":"gpt_learning_brief","main_environment":"GPT voice or chat","real_context_required":true,"dynamic_pool":{"new":"6-8","due":"4-6","repair":"2-4","gap":"0-2","total":"12-18"},"correction_limit":"1-3","review_intervals_days":[1,3,7,14,30]}
- instructions: ["把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景","让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池","先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察","围绕“八至十分钟综合对话与课程证据包复盘。”完成追问或角色扮演，并至少出现一次澄清、重说或迁移","GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移","结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果","本周期同时作为“叙述、迁移与自主调节”阶段综合验证，需覆盖本组已学习能力而非只完成单一示例"]
- output_requirement: {"type":"project_evidence","required":true,"prompt":"粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。"}
- sequence: 1
- next_session_id: null
- is_required: true
- is_validation: true
- is_extension: false

```feedback
id: eng-feedback-t05
mode: external_ai
criteria: ["40项能力中至少32项有独立通过证据","生活对话工作说明和问题处理三类任务均有证据","形成一至三项下一阶段重点且区分事实判断和未知","证据区分独立使用与看答案模仿","GPT总结已由学习者核对且没有编造时长或表现"]
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
  unable: failed
```

---

课程结业边界：40 项原子能力中至少 32 项具有独立通过证据；生活对话、工作说明、问题处理三类综合任务均有证据；第 7 天和第 30 天保留率分别达到课程标准。没有音频或语音会话时，听力与发音能力保持“未观察”。
