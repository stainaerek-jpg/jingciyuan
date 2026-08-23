import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

const groups = [
  {
    id: 'eng-g1-phonology',
    name: '语音感知与可懂表达',
    description: '建立重音、意群、关键音、弱读连读、语调和可懂度自我修复能力。'
  },
  {
    id: 'eng-g2-vocabulary',
    name: '场景词汇与句块激活',
    description: '把阅读中认识的词汇转化为在真实生活与工作场景中能够主动提取的表达。'
  },
  {
    id: 'eng-g3-sentences',
    name: '句子生成与时间关系',
    description: '用基础句型表达状态、动作、经历、计划、原因、比较与不确定。'
  },
  {
    id: 'eng-g4-listening',
    name: '听力理解与信息处理',
    description: '在短句与短对话中抓住主旨和关键事实，并通过澄清策略维持理解。'
  },
  {
    id: 'eng-g5-interaction',
    name: '互动与会话管理',
    description: '发起、维持、修复和结束真实对话，在卡顿时继续使用英语。'
  },
  {
    id: 'eng-g6-transfer',
    name: '叙述、迁移与自主调节',
    description: '完成连续叙述、流程解释、跨场景迁移和基于证据的学习复盘。'
  }
]

const capabilities = [
  ['P01', 0, '识别并模仿目标表达的重音', '在跟读后保留目标短语和句子的主要重音位置。', 'GPT 语音或音频短句的听辨与跟读。', ['能指出目标表达的主要重音', '跟读后主要重音位置基本稳定', '重音问题不持续妨碍理解']],
  ['P02', 0, '使用意群而非逐词朗读', '按照意义分块说出短句，减少逐词停顿。', '个人介绍、当日状态和工作动作的短句表达。', ['能把句子划分为合理意群', '朗读或复述时不逐词停顿', '能在新句中复用同一分块方法']],
  ['P03', 0, '纠正影响理解的关键音', '识别本人高频混淆音，并完成最小必要纠正。', '从真实录音中选择一个影响理解的音进行对比练习。', ['能识别一个本人高频混淆音', '能在目标词中做出可辨别对比', '能在个人化句子中保持基本可懂']],
  ['P04', 0, '感知常见弱读与连读', '在自然短句中识别核心词，并模仿常见弱读或连读。', 'GPT 语音短句、日常问答和工作场景对话。', ['能从包含弱读连读的短句中抓住核心词', '能跟读一个常见弱读或连读片段', '听不清局部时仍能判断句子大意']],
  ['P05', 0, '控制基础语调', '用不同语调区分陈述、提问和确认。', '陈述当天事实、提出问题和确认重要信息。', ['陈述与一般疑问的语调可区分', '确认语气能被对方识别', '在短对话中至少正确使用两种语调']],
  ['P06', 0, '自我监控可懂度', '发现对方误解后，通过放慢、分块或重说恢复理解。', '包含一次人为误解的综合语音角色扮演。', ['能识别对方没有理解', '能使用放慢分块或重说中的至少一种策略', '修复后对方能够确认核心意思']],

  ['V01', 1, '根据当天经历提取词汇需求', '从当天真实生活或工作中指出想说但不会说的内容。', '把当天事实交给 GPT，建立动态场景词汇池。', ['能提供一个真实且具体的当天场景', '能指出至少三个表达缺口', '不为补足场景而编造经历']],
  ['V02', 1, '理解目标句块的意义与条件', '区分相近表达的意义、搭配和适用场景。', '当天动态词汇池中的高频短语、搭配和句型。', ['能用自己的话说明目标句块含义', '能判断至少一个适用和一个不适用场景', '能识别关键搭配限制']],
  ['V03', 1, '由情境提示主动提取表达', '不看完整答案，根据中文或情境提示说出目标表达。', '当天新表达与第 1、3、7、14、30 天到期表达。', ['至少尝试六条目标表达', '至少四条能在无完整答案时提取', '失败项被真实记录而非看答案后判定通过']],
  ['V04', 1, '将表达放入个人真实句子', '使用目标表达生成与本人真实生活或工作相关的句子。', '眼镜、学习、项目、设计、状态与计划等个人场景。', ['至少四条表达进入个人化句子', '句子内容符合学习者实际情况', '主要错误不妨碍理解']],
  ['V05', 1, '在问答中调用目标表达', '回答 GPT 追问时调用目标表达并补充相关信息。', '围绕当天场景进行控制式问答。', ['在至少四个回答中调用目标表达', '至少两个回答包含额外相关信息', '不依赖固定顺序背诵词表']],
  ['V06', 1, '在角色扮演中调用目标表达', '在角色和问题发生变化时仍能使用目标表达。', '顾客、同事、朋友或陌生人的场景角色扮演。', ['完成一段不少于两分钟的角色扮演', '至少使用四条目标表达', '面对一个变化信息仍能继续互动']],
  ['V07', 1, '将旧表达迁移到新场景', '把已经学过的表达用于不同于原例句的新场景。', '混合旧表达的未预演问题与新场景。', ['至少三条旧表达成功迁移', '新句不是原例句的简单复读', '能解释表达为什么适用于新场景']],
  ['V08', 1, '管理不会表达的缺口', '在忘词或缺少表达时使用改述、举例或请求帮助。', '设置至少两个未知词缺口的综合词汇任务。', ['至少使用两种缺口处理策略', '获得帮助后用英语重新说出完整意思', '没有因单个未知词直接退出对话']],

  ['S01', 2, '生成基本主谓宾句', '用完整基础句表达谁做什么以及对象是什么。', '日常动作、学习活动和工作任务。', ['能独立生成至少五个完整基础句', '动作与对象关系清楚', '主要语序问题不妨碍理解']],
  ['S02', 2, '表达状态与进行中动作', '区分日常状态、常态动作和正在进行的事件。', '描述此刻状态、平时习惯与当前工作。', ['能分别表达当前状态和正在进行的动作', '能回答一个常态动作追问', '三类表达的主要时间意义清楚']],
  ['S03', 2, '叙述已完成的过去事件', '使用常见过去时表达已经发生的动作与结果。', '描述昨天或最近一次真实工作经历。', ['能按顺序说出至少三个过去动作', '高频动词过去式不持续妨碍理解', '能回答发生时间或结果的追问']],
  ['S04', 2, '表达计划意图与下一步', '说明准备做什么、为什么以及下一步是什么。', '学习计划、工作安排和个人行动。', ['能表达至少两个未来计划', '能说明一个计划理由', '能回答何时或如何开始的追问']],
  ['S05', 2, '表达原因结果与转折', '使用基础连接方式组织原因、结果和转折。', '说明工作选择、学习困难与实际结果。', ['正确使用 because、so、but 或等价表达', '至少连接三条相关信息', '原因与结果关系基本合理']],
  ['S06', 2, '比较选项并说明偏好', '按相同标准比较两个选项，并给出个人偏好与理由。', '比较两副眼镜、两个设计方向或两种学习方案。', ['两个选项按至少两个相同标准比较', '明确表达偏好', '给出至少一个与比较一致的理由']],
  ['S07', 2, '表达不确定与条件', '在信息不足时表达尚未决定、可能性或条件。', '真实工作中尚未确认的方案、时间与选择。', ['至少使用两种不确定表达', '能说明需要什么条件或信息', '不把未知信息说成已确定事实']],

  ['L01', 3, '预测场景中的可能信息', '听前根据人物、地点和目的预测可能出现的信息。', '熟悉的生活或工作短对话。', ['能在听前说出场景目的', '能预测至少三个可能关键词', '听后能修正与实际不符的预测']],
  ['L02', 3, '抓取短句中的核心词', '不要求逐词听写，抓住决定句子意义的核心词。', 'GPT 语音提供的五至八个自然短句。', ['多数短句能记录核心词', '能依据核心词说明大意', '局部未听清时不伪造内容']],
  ['L03', 3, '理解短对话主旨', '在最多听两遍后复述短对话的主要意思。', '主题熟悉、长度受控的英语短对话。', ['能指出人物与主要目的', '能复述主要结果或问题', '不把单个熟悉词误当作整体主旨']],
  ['L04', 3, '捕捉关键事实', '从听力中捕捉时间、数量、对象、动作和选择。', '包含至少三类关键事实的短音频。', ['关键事实问题正确率达到百分之七十', '能区分听到的事实与个人推测', '最多听两遍后提交结果']],
  ['L05', 3, '承受局部未听懂', '在局部信息缺失时继续跟随对话并保留已确定内容。', '带有一至两个陌生词的短对话。', ['能指出已听懂和未听懂的部分', '能继续回答主旨问题', '不会因单个陌生词停止整个任务']],
  ['L06', 3, '请求重复放慢或改述', '主动使用英语请求重复、降低语速或换一种说法。', 'GPT 故意提供一次过快或信息密集的语音输入。', ['至少正确使用两种澄清请求', '澄清后能复述关键信息', '请求方式适合当时的问题']],
  ['L07', 3, '听后复述并回应', '在理解输入后复述核心意思并给出相关回应或下一问。', '六十至九十秒的阶段综合听说任务。', ['最多听两遍后复述主旨', '关键事实问题正确率达到百分之七十', '能给出相关回应或提出下一问']],

  ['I01', 4, '发起与结束对话', '自然问候、进入主题、总结并结束一段对话。', '朋友、同事和服务场景中的简短会话。', ['能使用自然开场进入主题', '能维持至少三个来回', '能用总结或告别语结束']],
  ['I02', 4, '回答并补充信息', '避免只回答 yes 或 no，主动追加一条相关信息。', 'GPT 连续提出五个熟悉主题问题。', ['多数回答不止一个词', '至少四次追加相关信息', '补充内容与问题一致']],
  ['I03', 4, '提出相关追问', '根据对方刚才的回答提出自然且相关的下一问。', '信息逐步展开的双向对话。', ['至少提出三个相关追问', '追问依据对方实际回答', '没有只执行预写问题清单']],
  ['I04', 4, '表示理解兴趣与回应', '使用简短反馈信号维持会话轮次。', '围绕近期经历的轻量交流。', ['至少使用三种自然反馈表达', '反馈与对方内容相符', '反馈后能继续回答或追问']],
  ['I05', 4, '确认理解', '用确认问句或改述核对重要信息。', '包含时间、对象或下一步安排的工作对话。', ['至少主动确认两项重要信息', '确认内容与原信息一致', '确认后能说明下一步']],
  ['I06', 4, '处理误解并纠正自己', '使用改述和自我修正表达恢复共同理解。', 'GPT 设置一次误解并要求学习者纠正。', ['能使用 I mean 或等价修正表达', '能把原意换一种说法', '修复后双方对核心意思达成一致']],
  ['I07', 4, '在压力下维持英语', '卡顿后使用填充、改述或请求帮助继续完成对话。', '六至八分钟含信息缺口的阶段综合对话。', ['卡顿时至少使用两种维持策略', '对话没有因一次忘词退出', '能完成原定交流任务']],

  ['T01', 5, '连续描述熟悉主题', '围绕熟悉主题连续表达两至三分钟并保持基本结构。', '个人近况、正在做的项目或一个兴趣。', ['连续表达达到两分钟', '内容包含开头主体和简单结尾', '能回答至少两个相关追问']],
  ['T02', 5, '按时间顺序叙述经历', '使用时间标记和顺序词讲述一天或一次真实经历。', '工作日、学习日或最近完成的一项任务。', ['至少包含三个按顺序发生的动作', '能使用时间或顺序标记', '能说明结果或当前状态']],
  ['T03', 5, '解释工作过程或简单概念', '面向不了解背景的人分步骤解释一个熟悉流程。', '眼镜拍摄、SKU 整理、设计分析或学习流程。', ['流程至少包含三个清楚步骤', '能解释一个步骤的原因', '能回答一个澄清问题']],
  ['T04', 5, '依据反馈重说并迁移', '纠错后不看答案重说原意，并在新情境中再次使用。', '从本课程历史记录中选择一个高频错误。', ['保存原句与修正句', '不看答案完成重说', '在新句或新场景中正确迁移']],
  ['T05', 5, '复盘并选择下一步重点', '根据学习证据识别强项、薄弱项和下一周期重点。', '八至十分钟综合对话与课程证据包复盘。', ['40项能力中至少32项有独立通过证据', '生活对话工作说明和问题处理三类任务均有证据', '形成一至三项下一阶段重点且区分事实判断和未知']]
]

const frontmatter = `---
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
---`

const quote = (value) => JSON.stringify(value)
const asInline = (value) => JSON.stringify(value)

const sections = ['# Course: 英语口语与场景词汇激活课程', '', '本课程由学习执行器发起和记录，由 GPT 完成主要教学互动。执行器不需要 API，也不自动替学习者作出最终商业或能力判断。']

let previousCapabilityId
for (const [groupIndex, group] of groups.entries()) {
  sections.push('', `## Capability Group [${group.id}]: ${group.name}`, '', `- description: ${group.description}`)
  const groupCapabilities = capabilities.filter((item) => item[1] === groupIndex)
  for (const [localIndex, capability] of groupCapabilities.entries()) {
    const [shortId, , name, description, context, criteria] = capability
    const capabilityId = `eng-cap-${shortId.toLowerCase()}`
    const unitId = `eng-unit-${shortId.toLowerCase()}`
    const sessionId = `eng-session-${shortId.toLowerCase()}-validate`
    const feedbackId = `eng-feedback-${shortId.toLowerCase()}`
    const prerequisites = previousCapabilityId ? [previousCapabilityId] : []
    const isGroupCapstone = localIndex === groupCapabilities.length - 1
    const evidenceType = groupIndex === 0 || groupIndex === 3 || groupIndex === 4 || groupIndex === 5 ? 'project_evidence' : 'long_response'
    const outputPrompt = groupIndex === 0 || groupIndex === 3 || groupIndex === 4
      ? '粘贴GPT总结并附上音频、语音会话或带时间戳转写的引用；没有音频时不得判定听力或发音通过。'
      : '粘贴GPT结构化总结，包含学习者原句、修正句、迁移句和独立使用证据。'
    const sessionInstructions = [
      '把本周期目标、到期复习项和当天真实经历复制给GPT，不补造场景',
      '让GPT先确认一个具体场景，再从新表达6至8条、到期复习4至6条、待修复2至4条中选择当日动态词汇池',
      '先听辨或模仿，再在不看完整答案时主动提取；文字模式下把听力和发音标记为未观察',
      `围绕“${context}”完成追问或角色扮演，并至少出现一次澄清、重说或迁移`,
      'GPT最多聚焦纠正一至三个最影响理解或最高频的问题；学习者必须不看答案重说并在新句中迁移',
      '结束时把GPT结构化总结、真实用时和证据引用回传学习执行器，再依据证据选择反馈结果'
    ]
    if (isGroupCapstone) sessionInstructions.push(`本周期同时作为“${group.name}”阶段综合验证，需覆盖本组已学习能力而非只完成单一示例`)

    sections.push(
      '',
      `### Atomic Capability [${capabilityId}]: ${name}`,
      '',
      `- description: ${description}`,
      `- use_context: ${context}`,
      `- pass_criteria: ${asInline(criteria)}`,
      '- weight: 1',
      `- prerequisites: ${asInline(prerequisites)}`,
      '',
      `#### Learning Unit [${unitId}]: ${name}训练与验证`,
      '',
      `- objective: ${description}`,
      `- context: ${context}`,
      `- required_knowledge: ${asInline(['当前课程阶段', '当天真实场景', '到期复习表达', '上次待修复项'])}`,
      `- pass_criteria: ${asInline(criteria)}`,
      '- review_intervals: [1, 3, 7, 14, 30]',
      '- extensions:',
      '    workflow: GPT主学习环境_学习执行器负责发起与回传',
      '    remediation: 未通过时降低新表达数量并重做本周期，不删除失败记录',
      '',
      `##### Learning Session [${sessionId}]: ${name}｜25分钟实践验证`,
      '',
      `- objective: ${description}`,
      `- session_type: ${isGroupCapstone ? 'stage_validation' : 'external_ai_practice'}`,
      '- duration_minutes: 25',
      `- material: ${asInline({
        type: 'gpt_learning_brief',
        main_environment: 'GPT voice or chat',
        real_context_required: true,
        dynamic_pool: { new: '6-8', due: '4-6', repair: '2-4', gap: '0-2', total: '12-18' },
        correction_limit: '1-3',
        review_intervals_days: [1, 3, 7, 14, 30]
      })}`,
      `- instructions: ${asInline(sessionInstructions)}`,
      `- output_requirement: ${asInline({ type: evidenceType, required: true, prompt: outputPrompt })}`,
      '- sequence: 1',
      '- next_session_id: null',
      '- is_required: true',
      '- is_validation: true',
      '- is_extension: false',
      '',
      '```feedback',
      `id: ${feedbackId}`,
      'mode: external_ai',
      `criteria: ${asInline([...criteria, '证据区分独立使用与看答案模仿', 'GPT总结已由学习者核对且没有编造时长或表现'])}`,
      'result_mapping:',
      '  independent: mastered',
      '  with_hint: passed_with_hint',
      '  incomplete: needs_reinforcement',
      '  unable: failed',
      '```'
    )
    previousCapabilityId = capabilityId
  }
}

sections.push(
  '',
  '---',
  '',
  '课程结业边界：40 项原子能力中至少 32 项具有独立通过证据；生活对话、工作说明、问题处理三类综合任务均有证据；第 7 天和第 30 天保留率分别达到课程标准。没有音频或语音会话时，听力与发音能力保持“未观察”。'
)

const outputPath = join(import.meta.dirname, '..', 'examples', 'english-speaking-scene-vocabulary-v2.md')
writeFileSync(outputPath, `${frontmatter}\n\n${sections.join('\n')}\n`, 'utf8')
console.log(outputPath)
