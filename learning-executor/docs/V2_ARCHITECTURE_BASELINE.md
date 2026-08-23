# Learning Executor V2 架构与验收基线

> 状态：V2 开发前基线  
> 审计对象：当前工作区 `learning-executor` 0.3.0 源码  
> 原则：领域中立、本地优先、V1 数据不丢失、课程内容不由软件臆造

## 0. 结论与事实边界

### 已确定事实

- 当前项目不是静态原型，而是可构建的 Electron + React + TypeScript 本地桌面应用。
- 当前数据库是 SQLite，由 Electron 主进程独占访问；渲染层只通过受控 IPC 调用。
- V1 已形成任务执行闭环：导入、今日任务、番茄钟、学习记录、任务复习、计划暂停与顺延。
- 数据库已经预留通用能力、证据、时间轴、计划版本和来源快照等表，但能力地图、主时间轴、计划版本差异仍没有完整用户界面和闭环。
- 当前规范字段是 `schemaVersion: 1.0.0`（camelCase、三段版本），而 V2 需求示例使用 `schema_version: "2.0"`（snake_case、两段版本）。兼容层必须同时接受，不能直接替换旧字段。
- 当前镜次元 12 周计划是外部 V1 Markdown 数据，可作为回归样本；其内容不得成为代码种子或领域规则。

### 架构决定

- V1 继续按 `legacy_task` 执行，不自动推断或伪造原子能力。
- V2 复用现有学习计划、能力、专注、证据、复习、时间轴和审计设施；只通过迁移增加能力课程实体和通用执行目标。
- `failed` 只是一条能力评估结果，不是任务状态。V1 任务仍没有“失败”状态。
- V2 默认首页改为学习驾驶舱，旧“今日任务池”作为手动入口保留。
- 进度必须拆成执行进度与能力进度。专注时间不换算成能力掌握百分比。

### 暂不声称已完成

- 本文是修改业务代码前的设计和验收基线，不代表 V2 功能已经实现。
- 外部 AI 只定义可导出的结构化请求与回填接口；V2 不依赖模型 API。
- V1 任务到 V2 原子能力的映射只能由用户或外部课程修订明确提供。

## 1. 当前项目实际功能审计

| 子系统 | 当前真实状态 | V2 差距 |
| --- | --- | --- |
| JSON / Markdown / 粘贴导入 | 已实现 V1 学习计划包和独立能力系统包；支持预览、校验、未知字段保留、SHA-256 和来源快照 | 不认识 V2 课程层级与 snake_case 入口字段 |
| 本地数据库 | 已实现迁移、事务、外键、审计事件；当前迁移版本为 2 | 缺少领域、能力组、原子能力、课程单元、学习周期、反馈定义、能力评估、自动队列 |
| 今日任务 | 已实现今日、逾期、未来任务和拖动顺序 | 默认仍要求用户选任务；没有“一键下一周期” |
| 番茄钟 | 已实现标准、深度、连续、自定义；暂停、继续、提前结束；用真实时间戳校准并恢复未结束会话 | 专注目标只能绑定 V1 任务/复习，不能绑定 V2 学习周期；普通周期仍需手动总结才能完成任务 |
| 复习 | 已实现任务完成后按 1/3/7/14/30 等规则生成复习，支持五档反馈调节 | 复习目标是任务，不是原子能力；没有短复习合并和独立结果 |
| 计划排期 | 已实现任务移期、逾期重排预览、计划暂停/恢复及未来任务顺延 | 没有多课程配额、公平轮换和周期队列 |
| 能力 | 通用能力表、父子关系、计划/阶段/任务关联、等级定义和证据关联已存在 | 没有原子能力专用状态、先修图、能力验证和驾驶舱进度 |
| 时间轴 | 表和计划暂停/恢复事件写入已存在 | 主时间轴页面尚未启用 |
| 学习记录 | 已实现专注、笔记、成果的时间流 | V2 学习周期、反馈和能力状态变化尚未进入记录流 |
| 版本更新 | 来源、来源修订、计划版本、更新提案和变更表已存在 | 尚无文件更新检测、差异确认和未开始内容更新流程 |
| 备份恢复 | 数据本地保存，导入源有快照 | 完整备份/恢复尚未实现 |
| UI | 今日、计划、复习、导入、学习记录可用；深浅色主题存在 | 能力地图、主时间轴、设置未启用；首页不是驾驶舱 |
| 自动化验证 | 当前 23 项测试通过，TypeScript 类型检查通过 | 无 V2 解析、迁移、调度、反馈、能力进度及 V2 恢复测试 |

README 0.3.0 对当前执行闭环的描述基本与代码一致；“通用能力、时间轴等实体”指数据库结构，不应误读为完整能力地图和时间轴界面。

## 2. 现有数据模型说明

```mermaid
erDiagram
  SOURCES ||--o{ SOURCE_REVISIONS : snapshots
  SOURCE_REVISIONS ||--o{ IMPORT_RUNS : records
  SOURCES ||--o{ LEARNING_PLANS : imports
  LEARNING_PLANS ||--o{ PLAN_VERSIONS : versions
  LEARNING_PLANS ||--o{ STAGES : contains
  LEARNING_PLANS ||--o{ PLAN_WEEKS : contains
  LEARNING_PLANS ||--o{ TASKS : contains
  STAGES ||--o{ TASKS : groups
  PLAN_WEEKS ||--o{ TASKS : schedules
  LEARNING_PLANS }o--o{ CAPABILITIES : plan_capabilities
  STAGES }o--o{ CAPABILITIES : stage_capabilities
  TASKS }o--o{ CAPABILITIES : task_capabilities
  TASKS ||--o{ FOCUS_SESSIONS : focuses
  FOCUS_SESSIONS ||--o{ FOCUS_PAUSES : pauses
  TASKS ||--o{ REVIEW_ITEMS : reviews
  REVIEW_ITEMS ||--o{ FOCUS_SESSIONS : review_focus
  EVIDENCE ||--o{ EVIDENCE_LINKS : links
  LEARNING_PLANS ||--o{ PLAN_PAUSES : pauses
  LEARNING_PLANS ||--o{ TIMELINE_EVENTS : milestones
```

现有核心表按职责分为：

- 来源与导入：`sources`、`source_revisions`、`import_runs`。
- 计划版本：`learning_plans`、`plan_versions`、`update_proposals`、`update_changes`。
- 课程结构 V1：`stages`、`plan_weeks`、`tasks`、`review_rules`。
- 能力与关联：`capabilities`、状态/等级定义、计划/阶段/任务关联表。
- 执行记录：`focus_sessions`、`focus_pauses`、`daily_task_order`。
- 学习结果：`review_items`、`evidence`、`evidence_links`、`notes`。
- 长期状态：`timeline_events`、`plan_pauses`、`audit_events`、`app_settings`。

需要保留的关键约束：稳定 ID、原始扩展 JSON、来源快照、完成记录不覆盖、显式事务和审计事件。

## 3. V1 到 V2 的兼容方案

### 3.1 导入识别与规范化

导入器先执行只改变字段表示、不改变课程语义的 envelope 规范化：

| 输入 | 规范化结果 |
| --- | --- |
| `schemaVersion: "1.0.0"` | `schemaVersion = "1.0.0"` |
| `schema_version: "1.0"` | `schemaVersion = "1.0.0"` |
| 没有 `execution_mode` 且主版本为 1 | `executionMode = "legacy_task"` |
| `schema_version: "2.0"` | `schemaVersion = "2.0.0"` |
| V2 | `executionMode = "capability_guided"`，否则报错 |

未知字段仍保存在所属实体的 `extensions_json`。原始文本和哈希不因规范化而改变。

### 3.2 双执行模式

- `legacy_task`：继续使用阶段—周—任务、旧番茄钟、旧任务复习和手动任务池。
- `capability_guided`：使用能力组—原子能力—单元—周期、自动队列、能力反馈和一键专注。
- 两种模式可以同时存在。驾驶舱只自动调度 V2 周期；V1 计划以“旧计划任务”卡片进入手动任务池，避免软件虚构周期拆分。

### 3.3 数据迁移原则

1. 在 `learning_plans` 增加 schema/execution/scheduling 字段，旧行回填 `1.0.0` 和 `legacy_task`。
2. 新建 V2 实体表，不重命名或删除 V1 表。
3. 将 `focus_sessions.task_id` 改为可空并增加通用 V2 目标列；迁移时逐行复制旧记录并做行数、ID、实际时长校验。
4. 将 `review_items.task_id` 改为可空，增加原子能力/学习周期目标；旧记录原样复制。
5. 所有 V1 API 和测试保持，新增 V2 API，不让 V2 UI 直接读数据库。
6. 不为 V1 任务生成虚假原子能力。可选转换流程只导出旧结构并接受外部 V2 包及显式映射。

### 3.4 旧镜次元计划回归门

现有 12 周 V1 Markdown 样本必须通过：解析预览、60 个任务计数、导入、今日任务、专注、完成、复习、重启恢复。测试只引用外部样本，不把内容写入产品默认数据。

## 4. V2 新增数据库实体关系

`learning_plans` 继续作为顶层 Course，避免建立一套与计划平行的顶层系统。

```mermaid
erDiagram
  DOMAINS ||--o{ LEARNING_PLANS : classifies
  LEARNING_PLANS ||--o{ CAPABILITY_GROUPS : contains
  CAPABILITY_GROUPS ||--o{ ATOMIC_CAPABILITIES : contains
  ATOMIC_CAPABILITIES }o--o{ ATOMIC_CAPABILITIES : prerequisites
  ATOMIC_CAPABILITIES ||--o{ LEARNING_UNITS : trains
  LEARNING_UNITS ||--o{ LEARNING_SESSIONS : contains
  LEARNING_UNITS }o--o| LEARNING_UNITS : remediation
  LEARNING_UNITS }o--o| LEARNING_UNITS : next
  LEARNING_SESSIONS }o--o| LEARNING_SESSIONS : next
  LEARNING_SESSIONS ||--|| FEEDBACK_DEFINITIONS : evaluates
  ATOMIC_CAPABILITIES ||--o{ CAPABILITY_ASSESSMENTS : attempts
  LEARNING_SESSIONS ||--o{ CAPABILITY_ASSESSMENTS : produces
  LEARNING_PLANS ||--o{ LEARNING_QUEUE_ITEMS : schedules
  LEARNING_SESSIONS ||--o{ LEARNING_QUEUE_ITEMS : targets
  REVIEW_ITEMS ||--o{ LEARNING_QUEUE_ITEMS : inserts
  LEARNING_QUEUE_ITEMS ||--o{ FOCUS_SESSIONS : executes
  LEARNING_SESSIONS ||--o{ FOCUS_SESSIONS : focuses
  CAPABILITY_ASSESSMENTS }o--o| EVIDENCE : supports
```

### 4.1 新表

- `domains(id, name, description, extensions_json, created_at, updated_at)`。
- `capability_groups(id, plan_id, name, description, sequence, extensions_json, ...)`。
- `atomic_capabilities(id, group_id, name, description, use_context, pass_criteria_json, weight, status, mastery_result, mastered_at, extensions_json, ...)`。
- `atomic_capability_prerequisites(capability_id, prerequisite_id)`。
- `learning_units(id, capability_id, title, objective, context, required_knowledge_json, sequence, pass_criteria_json, remediation_unit_id, next_unit_id, review_intervals_json, extensions_json, ...)`。
- `learning_sessions(id, unit_id, title, objective, session_type, duration_minutes, material_json, instructions_json, output_requirement_json, sequence, next_session_id, is_required, is_validation, is_extension, extensions_json, ...)`。
- `feedback_definitions(id, session_id, mode, criteria_json, correct_answer_json, reference_answer, rubric_json, result_mapping_json, extensions_json, ...)`。
- `capability_assessments(id, capability_id, session_id, queue_item_id, result, score, evidence_id, attempted_at, feedback_json, created_at)`。
- `learning_queue_items(id, plan_id, session_id, review_item_id, scheduled_date, priority_bucket, priority, queue_order, status, source_reason, manual_override, started_at, completed_at, extensions_json, ...)`。

### 4.2 扩展表

- `learning_plans`：`schema_version`、`execution_mode`、`domain_id`、`weekly_cycles`、`rotation_weight`、`preferred_days_json`、`daily_cycle_limit`、`minimum_cycles_per_week`、`maximum_cycles_per_week`、`review_intervals_json`。
- `focus_sessions`：V1 `task_id` 可空；新增 `learning_session_id`、`queue_item_id`、`completion_token`。一个会话必须且只能绑定 V1 任务或 V2 周期目标之一。
- `review_items`：V1 `task_id` 可空；新增 `atomic_capability_id`、`learning_session_id`、`duration_minutes`。至少一个目标存在。
- `evidence_links` 和 `notes` 已支持通用 `entity_type + entity_id`，无需领域字段。

### 4.3 状态枚举

- 原子能力：`not_started | learning | practicing | validation_pending | mastered | review_due | reinforcement_needed | paused`。
- 队列项：`queued | claimed | in_progress | awaiting_feedback | completed | deferred | skipped | cancelled`。
- 能力评估：`mastered | passed_with_hint | needs_reinforcement | failed | skipped`。

枚举由代码校验，数据库保留 CHECK 约束；用户可见标签可本地化，但持久化 key 稳定。

## 5. V2 Markdown 解析规范

### 5.1 文件边界

V2 单文件以 YAML Frontmatter 开始；标题正文必须包含一个 Course 标题和至少一个能力组。

```markdown
---
schema_version: "2.0"
execution_mode: capability_guided
package_id: course-package-example-v2
course_id: course-example-v2
version: 2.0.0
name: 通用示例课程
description: 不包含具体领域规则的结构演示
purpose: 验证一个可观察行为
start_date: 2026-08-03
expected_end_date: 2026-09-13
weekly_cycles: 7
priority: high
rotation_weight: 2
preferred_days: [monday, tuesday, thursday, friday]
daily_cycle_limit: 2
minimum_cycles_per_week: 5
maximum_cycles_per_week: 10
review_intervals: [1, 3, 7, 14, 30]
---

# Course: 通用示例课程

## Capability Group [group-observe]: 观察与判断

### Atomic Capability [cap-distinguish]: 区分两个可观察状态

- description: 根据给定标准区分两个状态
- use_context: 在实际材料中进行判断
- pass_criteria: [连续三项判断正确, 能说明使用的标准]
- weight: 1
- prerequisites: []

#### Learning Unit [unit-distinguish]: 建立判断标准

- objective: 建立并应用判断标准
- context: 给定案例
- required_knowledge: [标准一, 标准二]
- pass_criteria: [验证周期达到 mastered]
- remediation_unit_id: unit-remediation
- next_unit_id: null
- review_intervals: [1, 3, 7]

##### Learning Session [session-understand]: 理解标准

- objective: 能复述两个判断标准
- session_type: understanding
- duration_minutes: 25
- material: { type: text, content: 外部课程材料 }
- instructions: [阅读材料, 用自己的话复述, 对照参考结构]
- output_requirement: { type: none, required: false }
- sequence: 1
- next_session_id: session-validate
- is_required: true
- is_validation: false

```feedback
id: feedback-understand
mode: model_answer
criteria: [包含标准一, 包含标准二]
reference_answer: 由课程作者提供的参考结构
result_mapping:
  independent: mastered
  with_hint: passed_with_hint
  unable: needs_reinforcement
```
```

### 5.2 层级与语法

| 层级 | 标题格式 | 所属关系 |
| --- | --- | --- |
| 1 | `# Course: <name>` | 与 Frontmatter 的 `course_id` 对应 |
| 2 | `## Capability Group [id]: <name>` | 属于课程 |
| 3 | `### Atomic Capability [id]: <name>` | 属于最近能力组 |
| 4 | `#### Learning Unit [id]: <title>` | 只属于最近一个原子能力 |
| 5 | `##### Learning Session [id]: <title>` | 属于最近单元 |
| fenced block | ```` ```feedback ```` | 只属于紧邻的学习周期 |

字段名采用 snake_case；解析后映射到内部 camelCase 类型。数组既可用 YAML 行内数组，也可用缩进列表。对象字段可用 YAML 行内对象或缩进对象。正文说明不参与机器字段解析，但原样保存在扩展数据中。

### 5.3 必填规则

- Course：ID、版本、名称、目的、日期、周周期数、执行模式。
- 能力组：ID、名称、顺序；未写顺序时按文档出现顺序确定并保存。
- 原子能力：ID、名称、可观察描述、使用情境、至少一条通过标准、正数权重。
- 单元：ID、目标、情境、至少一条通过标准；只允许一个主要原子能力。
- 周期：ID、目标、1–480 分钟、至少一条操作步骤、结束条件/输出要求、下一路径信息。
- 每个单元至少一个周期，且至少存在一份反馈定义；可为每周期一份或在单元验证周期上集中定义。

### 5.4 校验与严重级别

**阻止导入的错误**：重复 ID、悬空引用、先修循环、`next_session_id` 循环、单元 next/remediation 循环、没有反馈、没有操作步骤、非法时长、非正权重、课程配额矛盾、V2 使用 legacy 模式。

**需要确认的警告**：总周期无法在日期/每周上限内完成、优选日与最低周周期不匹配、所有周期都要求成果、没有验证周期、未设置补充路径、未知字段。

引用解析在整份文档读取后统一进行，允许向后引用。未知字段不丢弃。

## 6. 自动学习队列调度规则

### 6.1 生成方式

- 队列按本地日期物化，使用稳定生成键保证重复刷新不会重复插入。
- 生成发生在打开驾驶舱、跨日、完成/延期/反馈后；所有写入在事务内完成。
- 已暂停计划、已完成/取消周期、未满足先修能力的周期先被硬过滤。
- 手动“更换本轮课程”只对本轮写 `manual_override`，不修改课程结构或永久顺序。

### 6.2 优先桶

从高到低严格按以下桶排序：

1. `mandatory_review`：已到期且不可继续延后的复习。
2. `required_validation`：当天必须完成的能力验证。
3. `unit_continuation`：已开始但未完成的连续单元。
4. `weekly_quota_deficit`：本周配额落后的高优先级课程。
5. `normal_sequence`：先修已满足的下一正常周期。
6. `deferred_session`：延期周期。
7. `extension`：拓展周期。

### 6.3 同桶确定性排序

同桶比较键按顺序为：

1. 到期时间升序；
2. 已开始单元的有限连续性（默认最多连续 2 个周期）；
3. `本周已完成周期 / 本周目标周期` 较低者优先；
4. 计划优先级 `high > normal > low`；
5. `rotation_weight` 加权后的最近服务时间；
6. 课程、能力、单元、周期的 sequence；
7. 稳定 ID 字典序。

这是一套可解释的加权公平轮换，不使用黑箱分数。任何队列项都保存 `source_reason` 和排序快照，界面可解释“为什么是下一项”。

### 6.4 配额与公平性

- 每课程每天不超过 `daily_cycle_limit`，每周不超过 `maximum_cycles_per_week`。
- 先补齐 `minimum_cycles_per_week`，再追踪 `weekly_cycles`，超出目标只允许拓展周期。
- 若所有优选日不足以完成最低配额，使用仍可用的学习日并给出可解释警告。
- 连续性不能让同一课程长期垄断；达到连续上限后，若其他课程有可执行周期，必须轮换。

### 6.5 复习合并

- 10 分钟等短复习可以打包到最多 25 分钟的复习周期。
- 包只决定一次计时，内部每个 `review_item` 仍保留独立结果、能力目标和下次日期。
- 任何一项未反馈都不会被整包自动判为 mastered。

## 7. 番茄钟状态机

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> running: 一键开始/原子事务创建专注
  running --> paused: 暂停
  paused --> running: 继续/按真实时间校准
  running --> finishing: 倒计时结束或提交
  paused --> finishing: 提前结束
  finishing --> awaiting_output: 必填成果未提交
  finishing --> awaiting_feedback: 需要反馈
  finishing --> archived: 普通周期无需成果或反馈
  awaiting_output --> awaiting_feedback: 成果提交
  awaiting_feedback --> archived: 反馈结果已保存
  running --> recovering: 应用关闭或崩溃
  paused --> recovering: 应用关闭或崩溃
  recovering --> running: 恢复运行态
  recovering --> paused: 恢复暂停态
  archived --> [*]
```

关键不变量：

- 全局最多一个 `running/paused` 专注记录。
- 一键开始在同一事务中 claim 队列项并创建专注；失败全部回滚。
- 剩余时间由 `started_at / ended_at / pause intervals` 计算，不依赖渲染页面定时器。
- 完成操作携带唯一 `completion_token`，重试只返回已有结果，不重复专注、评估、复习或进度。
- “计时结束”“周期归档”“能力通过”是三个不同事件。普通周期可自动归档，验证周期必须经过反馈。
- 必填成果缺失时可以结束计时，但队列项保持 `awaiting_feedback/awaiting_output`，不得使能力 mastered。
- 提前结束保留实际投入；是否完成周期由用户选择或课程结束条件决定，不产生“失败任务”。

## 8. 反馈状态机

```mermaid
stateDiagram-v2
  [*] --> feedback_pending: 周期完成
  feedback_pending --> objective_check: objective
  feedback_pending --> checklist_check: checklist
  feedback_pending --> compare_reference: model_answer
  feedback_pending --> self_assess: self_assessment
  feedback_pending --> external_pending: external_ai
  external_pending --> self_assess: 无 AI 时人工回填
  objective_check --> result_saved
  checklist_check --> result_saved
  compare_reference --> result_saved
  self_assess --> result_saved
  external_pending --> result_saved: 导入外部结果
  result_saved --> mastered_path: mastered
  result_saved --> hint_path: passed_with_hint
  result_saved --> reinforcement_path: needs_reinforcement
  result_saved --> remediation_path: failed
  result_saved --> skipped_path: skipped
  mastered_path --> review_queued
  hint_path --> reinforcement_queued
  reinforcement_path --> reinforcement_queued
  remediation_path --> foundational_unit_queued
  skipped_path --> [*]
```

路径规则：

- `mastered`：只在课程定义的验证条件满足时把原子能力置为 mastered，随后生成能力复习。
- `passed_with_hint`：能力置为 reinforcement_needed，插入强化周期；不能计入已通过权重。
- `needs_reinforcement`：进入 `remediation_unit_id`，高依赖能力继续锁定。
- `failed`：进入更基础补充单元，保留专注和证据；这是评估结果，不是任务失败。
- `skipped`：不改变能力掌握状态，按队列策略延期或取消本轮。
- `external_ai`：可导出课程目标、标准、用户成果和请求 ID；没有 API 时允许用户手动回填，不阻断整个应用。

## 9. 进度计算方式

### 9.1 执行进度

```text
已归档必修学习周期数 / 全部必修学习周期数
```

拓展周期单独展示，不进入分母。仅结束计时但仍待成果/反馈的周期不算归档。

### 9.2 能力进度

```text
status = mastered 的原子能力权重之和 / 全部非拓展原子能力权重之和
```

- 权重必须大于 0，默认 1。
- `passed_with_hint` 不做 0.5 等隐藏折算；界面单独显示“基本掌握/待强化”。
- 没有可靠能力定义的 V1 计划不显示伪造能力百分比，只显示任务执行进度。

### 9.3 当前阶段/能力组进度

```text
当前能力组 mastered 权重 / 当前能力组总权重
```

当前能力组是包含第一个未 mastered 且先修可达能力的组；全部通过时取最后一组并标记完成。

### 9.4 本周与时间

- 本周周期：本地周一至周日内已归档 V2 周期 / `weekly_cycles`。
- 累计专注：已结束专注记录 `actual_seconds` 总和。
- 今日剩余：今日已物化、状态仍为 queued/deferred 的周期数。
- 连续学习天数：至少存在一条有效已结束专注记录的连续本地日期；不以打开应用计算。

## 10. 分阶段开发清单

### 阶段 1：兼容层与迁移

- [ ] 规范化 `schemaVersion/schema_version` 和执行模式。
- [ ] V1 解析、导入和 23 项现有测试零回归。
- [ ] 数据库 V3 迁移设计、备份前检查、迁移后完整性检查。
- [ ] README 明确“已有实体”和“已有页面”的差别。

### 阶段 2：V2 课程结构与解析

- [ ] 新增共享类型和 Schema。
- [ ] 实现 V2 Markdown/JSON 解析与语义图校验。
- [ ] 导入预览显示能力组、原子能力、单元、周期、反馈和配额。
- [ ] 事务导入所有 V2 实体并保留扩展字段。
- [ ] 提供领域中立的 V2 示例课程。

### 阶段 3：自动队列

- [ ] 物化今日队列，保证幂等。
- [ ] 实现七个优先桶和确定性公平轮换。
- [ ] 复习插入和短复习打包。
- [ ] 更换本轮课程、延期、跨日恢复。

### 阶段 4：学习驾驶舱

- [ ] 今日概览、多课程卡、能力/执行/阶段/周进度。
- [ ] 下一学习周期作为视觉中心。
- [ ] 今日路线预览和可解释调度原因。
- [ ] 旧任务池保留为独立手动页。

### 阶段 5：一键专注闭环

- [ ] 队列 claim 与专注创建原子化。
- [ ] V2 专注页展示课程、能力、目标、材料和步骤。
- [ ] 普通周期自动存档，不要求日志。
- [ ] 必填成果、完成 token、下一周期指针和恢复。

### 阶段 6：反馈、能力与复习

- [ ] 五种反馈模式和五种结果。
- [ ] mastered/强化/补充/失败/跳过路径。
- [ ] 能力状态、证据、复习生成和进度变化记录。
- [ ] 驾驶舱即时刷新并显示前后进度。

### 阶段 7：发布质量

- [ ] 旧数据真实样本回归。
- [ ] V2 双课程验收样本。
- [ ] 类型、测试、生产构建、Windows 打包。
- [ ] 安装版启动、数据库迁移与未结束专注恢复验证。

## 11. 自动化测试与验收清单

### 11.1 导入与迁移

- [ ] `V1-CURRENT-CAMELCASE`：现有 `schemaVersion: 1.0.0` 正常导入。
- [ ] `V1-SNAKE-ALIAS`：`schema_version: 1.0` 规范化为 V1 legacy。
- [ ] `V1-REAL-12-WEEK`：真实 12 周样本仍解析为 7 阶段、12 周、60 任务。
- [ ] `V2-MARKDOWN-HAPPY`：完整 V2 层级导入计数正确。
- [ ] `V2-UNKNOWN-FIELDS`：未知字段在导入导出后不丢失。
- [ ] `V2-DUP-ID`、`V2-DANGLING-REF`、`V2-CYCLE`：阻止导入并定位路径。
- [ ] `MIGRATION-V2-V3`：旧表行数、ID、专注实际秒数、复习状态、证据和审计记录完全保留。
- [ ] `MIGRATION-ROLLBACK`：故意失败时数据库仍停留在可打开的旧版本。

### 11.2 调度

- [ ] `QUEUE-IDEMPOTENT`：同日重复生成无重复项。
- [ ] `QUEUE-PRIORITY-BUCKETS`：七类原因严格排序。
- [ ] `QUEUE-TWO-COURSES`：10/7 周周期双课程自动轮换并追踪配额。
- [ ] `QUEUE-DAILY-MAX`：不超过每日上限。
- [ ] `QUEUE-CONTINUITY-LIMIT`：连续单元优先但不垄断。
- [ ] `QUEUE-PREREQUISITE`：未通过先修时不排高依赖周期。
- [ ] `QUEUE-MANUAL-OVERRIDE`：只改变本轮，不修改课程顺序。
- [ ] `QUEUE-REVIEW-BUNDLE`：短复习总时长不超过 25 分钟且结果独立。

### 11.3 专注与恢复

- [ ] `FOCUS-ONE-CLICK`：开始按钮原子创建一个队列 claim 和一个专注记录。
- [ ] `FOCUS-WALL-CLOCK`：页面切换和系统休眠后按真实时间校准。
- [ ] `FOCUS-PAUSE`：暂停时间不计入实际专注。
- [ ] `FOCUS-RESTART`：关闭重启恢复同一记录和队列位置。
- [ ] `FOCUS-IDEMPOTENT-COMPLETE`：重复完成请求不重复记录或进度。
- [ ] `FOCUS-AUTO-ARCHIVE`：普通周期无需学习日志直接归档。
- [ ] `FOCUS-OUTPUT-GATE`：必填成果缺失时不能使能力通过。

### 11.4 反馈与进度

- [ ] `FEEDBACK-OBJECTIVE`：明确答案自动映射结果。
- [ ] `FEEDBACK-CHECKLIST`、`MODEL-ANSWER`、`SELF-ASSESSMENT`：均可无 AI 完成。
- [ ] `FEEDBACK-EXTERNAL-FALLBACK`：导出请求、手动回填可用。
- [ ] `PATH-MASTERED`：通过后能力 mastered 并生成复习。
- [ ] `PATH-HINT`：不 mastered，插入强化周期。
- [ ] `PATH-REINFORCEMENT`：进入指定补充单元并锁定依赖能力。
- [ ] `PATH-FAILED`：保留专注时间和记录，不产生失败任务状态。
- [ ] `PROGRESS-WEIGHTED`：能力权重计算准确，V1 不显示伪精度。
- [ ] `PROGRESS-NO-TIME-INFERENCE`：增加专注时间不能单独提高能力进度。

### 11.5 端到端与发布

- [ ] 双 V2 课程导入后首页显示各自能力、阶段、周周期和累计时间。
- [ ] 用户不选课程，一键开始正确的下一周期。
- [ ] 完成普通周期后自动存档、更新执行进度并显示继续下一轮。
- [ ] “需要提示”路径插入强化且不直接 mastered。
- [ ] V1 与 V2 同时存在并可分别执行。
- [ ] 空白数据库可以启动；不依赖 Obsidian 或任何领域初始数据。
- [ ] `npm.cmd run typecheck`、`npm.cmd test`、`npm.cmd run build` 全部通过。
- [ ] Windows 安装包/便携包可启动；安装后数据库迁移、导入和恢复均通过。

## 12. 开发红线

- 不把示例领域、镜次元或个人能力数据写入数据库种子、字段名、状态机和调度器。
- 不静默修改 V1 计划内容，不用时间或任务数伪造能力掌握。
- 不因缺少外部 AI 阻断课程执行。
- 不删除或覆盖旧专注、复习、笔记、证据和完成记录。
- 不把当前内存排期预览当成持久队列；V2 队列必须写入数据库并可恢复。
