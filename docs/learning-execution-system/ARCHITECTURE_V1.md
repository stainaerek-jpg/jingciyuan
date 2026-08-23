# 通用型个人学习执行与能力成长软件：V1 架构评审稿

> 状态：待确认（确认前不进入业务编码）  
> 文档版本：0.1.0  
> 日期：2026-08-01  
> 适用范围：Windows 本地桌面 MVP

## 0. 先校正三个容易造成错误实现的前提

### 0.1 任意 GPT Markdown 不能保证被确定性解析

**已确定的工程事实**：不使用内置大模型时，程序无法可靠理解任意自然语言中的阶段、周次、任务、日期、完成标准和复习规则。

**V1 决策**：

- JSON 是无歧义的标准交换格式。
- Markdown 使用本文定义的受约束语法。
- 粘贴文本复用 JSON/受约束 Markdown 解析器。
- 非规范 Markdown 只生成“候选映射”，所有推断字段标记为待确认；用户确认前不写正式表。
- 缺失关键字段时不伪造内容，不自动补课程逻辑。

### 0.2 复习日期不应全部在导入时固化

复习间隔的正确起点通常是任务的**实际完成时间**，不是计划导入时间或建议日期。

**V1 决策**：导入时保存复习规则并生成负担预测；任务完成后才创建正式复习实例。若计划显式提供固定日期的复习任务，则按普通任务导入。

### 0.3 当前代码库不是空项目

当前仓库根目录已有“镜次元角色创建器/品牌叙事仪表台”，`jingku-workbench/` 还有独立经营工作台，且工作树存在未提交改动。

**编码前建议**：在当前仓库中创建完全独立的 `learning-executor/` 子项目；更稳妥的长期方案是新仓库。不得把学习系统直接塞入现有根应用的路由、数据库或业务实体。

---

## 1. 产品架构说明

### 1.1 产品边界

软件是“外部计划的执行器”，不是“课程生成器”。其权威边界如下：

| 软件可以做 | 软件不能做 |
|---|---|
| 校验、导入和快照外部计划 | 自行决定用户学什么 |
| 调整任务日期和当日展示顺序 | 改写学习目标、材料、完成标准 |
| 记录计时、证据、笔记和复习 | 用黑箱分数宣称能力等级 |
| 显示冲突、偏差和事实提示 | 静默同步、静默覆盖、自动删除 |
| 根据明确规则产生复习实例 | 自动评价复杂作品质量 |

### 1.2 技术形态

V1 推荐：Electron + React + TypeScript + SQLite 的 Windows 本地应用。

- Renderer：界面和临时交互状态，不直接访问文件系统或数据库。
- Preload：只暴露类型化、最小化 IPC API。
- Main：导入、文件授权、哈希、SQLite、备份、提醒、计时恢复。
- SQLite：唯一正式业务数据源；JSON 字段承载扩展字段，不替代核心关系字段。
- App-managed storage：来源快照、附件副本、导出和备份存储在用户可配置目录。

```mermaid
flowchart LR
  U["用户"] --> R["Renderer / React"]
  R --> P["Preload / typed IPC"]
  P --> M["Electron Main"]
  M --> D["SQLite"]
  M --> S["应用托管文件区"]
  M --> F["用户授权的文件或文件夹"]
  M --> N["Windows 本地通知"]
  F --> I["导入暂存与校验"]
  I --> M
```

### 1.3 模块边界

1. `domain`：实体、状态转换、不变量；不依赖 Electron。
2. `application`：导入、任务执行、暂停顺延、复习、版本更新用例。
3. `infrastructure`：SQLite、文件哈希、快照、备份、通知、系统时间。
4. `ipc`：命令/查询 DTO、权限校验、错误脱敏。
5. `renderer`：八个页面、专注模式、无障碍与主题。
6. `shared-schema`：Zod 运行时校验和 JSON Schema 同源定义。

### 1.4 关键不变量

- 所有实体使用稳定 UUID；路径、名称、排序号都不是身份。
- 原始导入内容先进入暂存区，确认后才用单个数据库事务写入正式表。
- 导入快照不可因原文件移动、修改或删除而失效。
- 已完成任务的课程字段、任何专注记录、笔记和证据不得被计划更新覆盖。
- 计时以墙上时间戳校准，不依赖持续运行的 `setInterval`。
- 倒计时归零只结束本次专注，不自动完成任务。
- 当日拖动顺序只写 `daily_task_order`，不改源计划顺序。
- 能力只展示可解释维度；V1 不计算伪精确综合分。
- 所有时间点保存 UTC ISO 时间；计划日期保存本地 `YYYY-MM-DD`；设置中保存 IANA 时区。
- 所有自动迁移、合并、恢复操作均有审计记录。

### 1.5 本地数据目录建议

```text
LearningExecutorData/
  app.sqlite
  snapshots/<source-id>/<import-id>/
  attachments/<sha256>/<original-name>
  exports/
  backups/
  logs/
```

附件以内容哈希去重；数据库保存附件 ID、相对托管路径、原始名称和 MIME，不用绝对路径当唯一标识。

### 1.6 安全与可靠性

- `contextIsolation: true`、`nodeIntegration: false`、启用 sandbox 和 CSP。
- 只读取用户通过文件选择器授权的文件/目录。
- 导入包拒绝 `../` 路径穿越、符号链接逃逸和超限文件。
- Markdown 默认不执行 HTML/脚本，不加载远程资源。
- 导入、更新、恢复前做事务和备份点；失败完整回滚。
- 每次启动执行轻量完整性检查；备份恢复在临时数据库中验证后再切换。

---

## 2. 数据库实体关系设计

### 2.1 核心关系图

```mermaid
erDiagram
  LEARNING_PLAN ||--o{ PLAN_VERSION : has
  LEARNING_PLAN ||--o{ STAGE : contains
  LEARNING_PLAN ||--o{ PLAN_WEEK : contains
  LEARNING_PLAN ||--o{ TASK : schedules
  LEARNING_PLAN ||--o{ REVIEW_RULE : defines
  LEARNING_PLAN ||--o{ PLAN_PAUSE : records
  LEARNING_PLAN }o--o{ CAPABILITY : targets
  STAGE ||--o{ TASK : groups
  PLAN_WEEK ||--o{ TASK : groups
  TASK ||--o{ FOCUS_SESSION : receives
  TASK ||--o{ REVIEW_ITEM : produces
  TASK ||--o{ NOTE : has
  EVIDENCE }o--o{ TASK : supports
  EVIDENCE }o--o{ STAGE : supports
  EVIDENCE }o--o{ LEARNING_PLAN : supports
  EVIDENCE }o--o{ CAPABILITY : supports
  CAPABILITY ||--o{ CAPABILITY : parent_of
  SOURCE ||--o{ SOURCE_REVISION : detects
  SOURCE_REVISION ||--o{ IMPORT_RUN : imports
  IMPORT_RUN ||--o{ PLAN_VERSION : creates
  UPDATE_PROPOSAL ||--o{ UPDATE_CHANGE : contains
  LEARNING_PLAN ||--o{ UPDATE_PROPOSAL : receives
  TIMELINE_EVENT }o--o{ CAPABILITY : relates
  TIMELINE_EVENT }o--o{ LEARNING_PLAN : relates
```

### 2.2 实体清单

所有业务表默认含 `id TEXT PRIMARY KEY`、`created_at`、`updated_at`、`extensions_json`；可恢复删除使用 `archived_at`，不直接物理删除有历史引用的数据。

| 实体 | 关键字段 | 说明 |
|---|---|---|
| `capability` | name, description, category, parent_id, status_definition_id, level_definition_id, purpose | 名称、分类和等级均来自数据 |
| `capability_status_definition` | key, label, sort_order, is_system_default | 默认值可编辑，不硬编码领域 |
| `capability_level_definition` | plan_id?, key, label, description, sort_order | 可为全局或计划自定义 |
| `learning_plan` | stable_external_id, active_version_id, name, purpose, start_date, expected_end_date, weekly_days, daily_minutes, priority, status, color | 当前可执行投影 |
| `plan_version` | plan_id, version, source_revision_id, normalized_json, imported_at | 不可变版本快照 |
| `stage` | plan_id, stable_external_id, name, purpose, start_week, end_week, expected_minutes, outcomes_json, completion_criteria_json, source_version_id | 课程结构；更新需审查 |
| `plan_week` | plan_id, stage_id?, stable_external_id, week_index, title, objectives_json | 周视图，可选 |
| `task` | plan_id, stage_id?, week_id?, stable_external_id, name, purpose, type, estimated_minutes, suggested_date, current_date, due_date, priority, status, requirements_json, completion_criteria_json, outcome_requirements_json, completed_at, source_version_id | 核心执行单位 |
| `task_resource` | task_id, kind, title, uri_or_attachment_id, sort_order | 学习材料，不假设网络可达 |
| `daily_task_order` | local_date, task_id, position | 只影响当天显示顺序 |
| `focus_session` | task_id, mode, planned_seconds, started_at, paused_total_seconds, pause_count, ended_at, actual_seconds, state, normal_end, end_reason, recovery_marker | 可恢复、可分次 |
| `focus_pause` | focus_session_id, started_at, ended_at | 精确记录暂停区间 |
| `review_rule` | plan_id?, task_id?, offsets_days_json, forms_json, source | 任务规则覆盖计划规则，计划规则覆盖系统默认 |
| `review_item` | task_id, rule_id, sequence, due_date, status, completed_at, feedback, next_due_date | 任务完成后物化 |
| `evidence` | kind, title, text_content, uri, attachment_id, self_rating, current_problem, improvement_direction | 独立资产 |
| `evidence_link` | evidence_id, entity_type, entity_id | 多态关联任务/阶段/计划/能力 |
| `note` | entity_type, entity_id, kind, content, occurred_at | 学习记录、困惑、总结 |
| `timeline_event` | event_type, title, description, occurred_at, significance, source_kind, source_entity_id | 只存阶段性事件 |
| `plan_pause` | plan_id, paused_at, planned_resume_date, resumed_at, shift_days, pause_reviews | 保留暂停审计 |
| `source` | kind, display_name, locator_json, authorized_root?, last_checked_at | 路径只是 locator 的一部分 |
| `source_revision` | source_id, sha256, modified_at, size_bytes, snapshot_relative_path, detected_at | 来源文件每次变化的快照 |
| `import_run` | source_revision_id, mode, parser_version, status, warnings_json, errors_json, preview_json, confirmed_at | 导入审计 |
| `update_proposal` | plan_id, from_version_id, to_import_run_id, status, summary_json | 用户确认前不生效 |
| `update_change` | proposal_id, entity_type, entity_external_id, change_type, before_json, after_json, default_action, user_action, reason | 字段级差异与决定 |
| `app_setting` | key, value_json | 主题、时区、安静时间、默认专注模式等 |
| `audit_event` | action, entity_type, entity_id, payload_json, occurred_at | 更新、恢复、顺延等关键动作 |

### 2.3 派生值，不重复作为权威字段

- 任务实际专注时长：汇总 `focus_session.actual_seconds`，不由 UI 自行累加后覆盖。
- 今日预计总时长：今日未完成任务的剩余预计时长之和。
- 任务剩余预计时间：`max(estimated_seconds - 有效实际专注秒数, 0)`。
- 计划连续性、阶段完成度、复习到期数：查询派生或缓存；缓存可重建。
- 能力维度：学习任务完成度、实践任务完成度、证据数量、自评和阶段条件分别展示。

### 2.4 状态约束

- 计划：`waiting | active | paused | completed | archived`。
- 任务：`not_started | in_progress | completed | deferred | skipped`。
- 复习：`pending | completed | deferred | cancelled`。
- 专注：`idle` 不入库；入库后为 `running | paused | ended | abandoned | recovered`。
- 展示标签可本地化；数据库保存稳定 key。

---

## 3. 学习计划导入规范

### 3.1 输入形式

1. 单个 `.json`。
2. 单个 `.md` / `.markdown`。
3. 粘贴 JSON 或受约束 Markdown。
4. 用户指定的多个文件。
5. 用户指定的专用文件夹（只列出支持格式，不递归越界）。
6. 计划包目录或 `.zip`：`manifest.json`、可选 `plan.md`、`resources/`、`attachments/`。

### 3.2 规范化流水线

```mermaid
flowchart LR
  A["选择或粘贴"] --> B["读取并建立来源修订"]
  B --> C["格式识别"]
  C --> D["语法解析"]
  D --> E["Schema 校验"]
  E --> F["语义校验"]
  F --> G["规范化与未知字段保留"]
  G --> H["冲突和负担计算"]
  H --> I["导入预览"]
  I -->|用户确认| J["单事务正式写入"]
  I -->|取消| K["保留或清理暂存"]
```

### 3.3 错误、警告和推断

**阻止导入的错误**：

- 缺计划 ID、名称、目的、开始日期、阶段、任务或最终成果。
- 任务缺 ID、预计时长或完成标准。
- 重复 ID、悬空引用、非法日期、结束早于开始、周范围非法。
- 包内路径穿越、文件损坏、Schema 主版本不支持。

**允许确认后导入的警告**：

- 未知字段。
- 没有显式周计划。
- 任务没有建议日期。
- 没有自定义复习规则，将继承默认规则。
- 与已有计划有时间负担冲突。
- Markdown 中存在无法映射的段落。

**推断字段**必须带 `inference` 记录，包含目标字段、推断值、依据、置信等级和用户确认结果。不得把推断伪装成来源事实。

### 3.4 未知字段保留

解析器把未知字段按原 JSON Pointer 保存到 `extensions_json.importedUnknown`，例如：

```json
{
  "importedUnknown": {
    "/tasks/0/energyLevel": "high"
  }
}
```

重新导出时必须保留这些值。若未来版本认识该字段，迁移程序可将其提升为正式字段。

### 3.5 导入预览

必须显示：

- 名称、版本、起止日期、总周期。
- 阶段数、周数、任务数、显式/继承复习规则。
- 每周学习天数、平均每日建议时长、最终成果。
- 关联能力；新建能力与复用能力分别标识。
- 缺失项、错误、警告、未知字段和所有推断。
- 按日期汇总的预计总负担，以及与已有活动计划的重叠。
- 将写入、更新、忽略的实体数量。

用户确认的是这份规范化快照，而不是原始文件的模糊文本。

### 3.6 冲突定义

V1 不声称知道用户的真实可用时间。所谓“时间冲突”仅指：

- 同一天所有活动计划的建议分钟数之和超过设置的每日学习预算；或
- 同一稳定任务 ID 在同计划版本中出现不同定义；或
- 两个活动版本争夺同一 `(plan_id, version)`。

这属于事实性排程提示，不自动更改课程。

---

## 4. JSON Schema

机器可读文件见 [learning-plan.schema.json](./learning-plan.schema.json)。核心约定：

- Draft：JSON Schema 2020-12。
- `schemaVersion` 使用语义化版本；V1 接受同主版本的兼容升级。
- ID 是稳定字符串，推荐 UUID；导入器不根据标题重新生成已有 ID。
- 日期为 `YYYY-MM-DD`；时间点为 RFC 3339。
- 时长统一为整数分钟；运行时专注记录使用整数秒。
- 核心必填字段严格校验；未知字段允许进入但产生警告并保留。
- `extensions` 只允许 JSON 值，不承载核心必填字段。
- 引用完整性、日期顺序、ID 全局唯一等跨对象规则由语义校验器完成。

最小合法 JSON 示例：

```json
{
  "$schema": "https://example.local/schemas/learning-plan.schema.json",
  "schemaVersion": "1.0.0",
  "packageId": "pkg-01J00000000000000000000000",
  "plan": {
    "id": "plan-01J0000000000000000000000",
    "version": "1.0.0",
    "name": "示例学习计划",
    "description": "用于验证通用导入，不代表任何固定领域。",
    "purpose": "完成一项可验证的学习目标。",
    "startDate": "2026-08-03",
    "expectedEndDate": "2026-08-09",
    "weeklyStudyDays": 5,
    "suggestedDailyMinutes": 60,
    "priority": "medium",
    "finalOutcomes": ["提交一份可检查的最终成果"],
    "capabilityIds": ["cap-01J00000000000000000000000"]
  },
  "capabilities": [
    {
      "id": "cap-01J00000000000000000000000",
      "name": "示例能力",
      "purpose": "支持示例学习目标"
    }
  ],
  "stages": [
    {
      "id": "stage-01J000000000000000000000",
      "planId": "plan-01J0000000000000000000000",
      "name": "第一阶段",
      "purpose": "建立基础",
      "startWeek": 1,
      "endWeek": 1,
      "outcomes": ["产生阶段成果"],
      "completionCriteria": ["完成阶段任务并提交成果"]
    }
  ],
  "weeks": [
    {
      "id": "week-01J0000000000000000000000",
      "planId": "plan-01J0000000000000000000000",
      "stageId": "stage-01J000000000000000000000",
      "weekIndex": 1,
      "name": "第 1 周",
      "objectives": ["完成基础任务"]
    }
  ],
  "tasks": [
    {
      "id": "task-01J0000000000000000000000",
      "planId": "plan-01J0000000000000000000000",
      "stageId": "stage-01J000000000000000000000",
      "weekId": "week-01J0000000000000000000000",
      "name": "示例任务",
      "purpose": "完成一次可记录的学习活动",
      "type": "practice",
      "estimatedMinutes": 60,
      "suggestedDate": "2026-08-03",
      "operationRequirements": ["执行并记录过程"],
      "completionCriteria": ["保存一条学习记录"],
      "outcomeRequirements": ["一份实践结果"]
    }
  ],
  "reviewRules": [
    {
      "id": "review-rule-default",
      "planId": "plan-01J0000000000000000000000",
      "offsetDays": [1, 3, 7, 14, 30],
      "forms": ["recall", "repractice"]
    }
  ]
}
```

---

## 5. Markdown 导入规范

### 5.1 设计目标

Markdown 面向人阅读，但稳定 ID 和字段名必须机器可识别。内容值可以使用任意语言；结构关键字使用固定英文，避免解析器随界面语言变化。

### 5.2 规范格式

```markdown
---
schemaVersion: 1.0.0
packageId: pkg-01J00000000000000000000000
planId: plan-01J0000000000000000000000
version: 1.0.0
name: 示例学习计划
purpose: 完成一项可验证的学习目标
startDate: 2026-08-03
expectedEndDate: 2026-08-09
weeklyStudyDays: 5
suggestedDailyMinutes: 60
priority: medium
capabilityIds:
  - cap-01J00000000000000000000000
reviewOffsetsDays: [1, 3, 7, 14, 30]
---

# 示例学习计划

## Description

用于人类阅读的计划说明。

## Final Outcomes

- 提交一份可检查的最终成果

## Capability [cap-01J00000000000000000000000]: 示例能力

- purpose: 支持示例学习目标
- status: not_started
- level: beginner

## Stage [stage-01J000000000000000000000]: 第一阶段

- purpose: 建立基础
- startWeek: 1
- endWeek: 1
- outcomes: 产生阶段成果
- completionCriteria: 完成阶段任务并提交成果

### Week [week-01J0000000000000000000000]: 第 1 周

- weekIndex: 1
- objectives: 完成基础任务

#### Task [task-01J0000000000000000000000]: 示例任务

- purpose: 完成一次可记录的学习活动
- type: practice
- estimatedMinutes: 60
- suggestedDate: 2026-08-03
- priority: medium
- operationRequirements: 执行并记录过程
- completionCriteria: 保存一条学习记录
- outcomeRequirements: 一份实践结果

##### Materials

- [本地说明](./resources/readme.md)

##### Notes

这里可以写任意补充说明。
```

### 5.3 解析规则

- YAML frontmatter 承载计划级机器字段。
- 标题必须匹配 `Capability [id]: name`、`Stage [id]: name`、`Week [id]: name`、`Task [id]: name`。
- 字段列表用固定 key；同名可重复字段合并为数组。
- `Materials` 下链接解析为资源；相对路径只可指向授权根目录内。
- 不认识的标题、字段和段落原样保存在对应实体 `extensions.markdown`，并在预览中报警。
- 同一个 ID 重复出现是错误，不以“最后一个覆盖前一个”。
- 没有 ID 的任务可生成临时候选 ID，但必须在预览中明确显示并经用户确认；更新匹配可靠性会降低。
- 粘贴文本按相同语法处理；不承诺解析任意 GPT 排版。

### 5.4 给外部大模型的输出约束

V1 应提供“生成计划提示词模板”，要求模型优先输出符合 Schema 的 JSON，并可附带人读 Markdown。该模板只是导入辅助，不调用模型，也不成为课程内容。

---

## 6. 页面信息架构

### 6.1 全局导航

| 页面 | 首要问题 | 核心内容 |
|---|---|---|
| 今日 | 我现在做什么？ | 今日概览、可拖动任务池、到期复习、已完成区域 |
| 学习计划 | 计划当前在哪里？ | 计划列表、阶段、周、任务、暂停/恢复/顺延 |
| 能力地图 | 有哪些成长证据？ | 层级、状态、等级定义、五个可解释维度 |
| 时间轴 | 哪些节点真正重要？ | 阶段完成、成果、状态变化、版本、暂停恢复 |
| 复习 | 今天要巩固什么？ | 到期、逾期、反馈、下一次日期 |
| 导入中心 | 外部计划是否可安全进入？ | 来源、校验、预览、差异、更新决定 |
| 学习记录 | 实际发生了什么？ | 日/周/阶段记录、时间偏差、笔记、证据 |
| 设置 | 本地数据如何受控？ | 数据目录、主题、时区、通知、安静时间、备份恢复、Obsidian 授权 |

### 6.2 今日页层级

1. 日期、当前阶段、任务/复习数、预计/已完成/实际分钟、完成进度。
2. 今日任务池：卡片是视觉主体；默认不标序号，不暗示强制顺序。
3. 到期复习：与普通任务视觉上可区分，但不制造焦虑。
4. 已完成区域：实际用时、完成时刻、短记录、成果、额外复习。

任务卡显示名称、计划色、阶段、今日目的、类型、预计/实际、状态、优先级和“开始专注”。拖动只保存当天顺序。

### 6.3 专注页

专注页是临时沉浸布局，不是导航中的第九页。进入后只显示当前任务、目的、执行步骤、倒计时、已专注、剩余预计时间和必要控制；关闭窗口、切页、休眠不应丢失会话。

### 6.4 空状态

- 无数据：提供导入 JSON、导入 Markdown、粘贴、查看示例格式；不强塞初始能力包。
- 今日无任务：显示可选的无日期任务和到期复习，不制造“失败”表达。
- 无 Obsidian：所有核心页面和功能可用。

### 6.5 视觉规则

- 浅色/深色遵循系统并可覆盖。
- 计划颜色只做身份识别，不映射价值、等级或风险。
- 统计先给数字和解释，不用装饰性图表。
- 状态不用红色惩罚；警告强调可处理事实。

---

## 7. 番茄钟状态机

### 7.1 状态图

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Running: start(task, mode, duration)
  Running --> Paused: pause
  Paused --> Running: resume
  Running --> SessionReview: countdownReachedZero
  Running --> SessionReview: endEarly(reason)
  Paused --> SessionReview: endEarly(reason)
  Running --> Running: extend(duration)
  SessionReview --> Running: continue(duration)
  SessionReview --> Ended: finishSession
  SessionReview --> Ended: stopForToday
  SessionReview --> TaskCompletion: completeTask
  TaskCompletion --> Ended: saveFeedback
  Running --> Recovering: appRestartOrCrash
  Paused --> Recovering: appRestartOrCrash
  Recovering --> Running: userContinues
  Recovering --> Paused: restorePaused
  Recovering --> SessionReview: userClosesRecoveredSession
  Ended --> [*]
```

### 7.2 模式

| 模式 | 专注 | 休息 | 说明 |
|---|---:|---:|---|
| standard | 25 分钟 | 5 分钟 | 按剩余预计时间建议周期 |
| deep | 50 分钟 | 10 分钟 | 适合长段任务 |
| continuous | 剩余预计时长 | 无自动休息 | 可自定义 |

休息是会话提示，不计入任务实际专注时间。记住上次模式只改变默认选择，不自动启动。

### 7.3 可靠计时算法

- 启动时立即持久化 `started_at`、计划秒数和状态。
- UI 每秒用 `now - started_at - completed_pause_intervals - active_pause_interval` 重算，不以 tick 次数作为时间。
- 每个暂停/恢复/延长动作立即事务落库。
- 休眠唤醒后按时间戳校准；若跨度异常，提示用户确认这段时间是否算专注。
- 崩溃恢复时进入 `Recovering`，不擅自判定正常结束或任务完成。
- `actual_seconds` 在结束时根据区间计算并固化；保留原始区间用于审计重算。
- 同一时间只允许一个 `running/paused` 专注会话。

### 7.4 结束语义

倒计时结束只进入 `SessionReview`。用户必须选择：任务完成、继续、今天先到这里、比预计容易、比预计困难。完成任务至少填写一条短学习记录；其他证据可选。完成后才物化复习实例。

---

## 8. 计划版本更新机制

### 8.1 检测

1. 对用户已授权来源进行手动检测或低频提示检测。
2. 比较 SHA-256；修改时间只用于快速筛选，不能作为最终依据。
3. 哈希变化后建立新 `source_revision` 和不可变快照。
4. 解析到暂存区，不改当前计划。

### 8.2 匹配优先级

1. `plan.id + entity.id + plan.version`。
2. 同计划稳定 entity ID 的跨版本匹配。
3. 没有稳定 ID 时只给“可能匹配”建议，禁止自动合并。
4. 名称、顺序和日期不能单独作为身份。

### 8.3 差异类型

- 新增实体。
- 删除实体。
- 内容字段修改。
- 日期/顺序调整。
- 引用变化（阶段、周、能力）。
- 未知扩展字段变化。

差异页逐项展示 before/after、影响范围、默认动作和不可覆盖原因。

### 8.4 默认合并策略

| 对象状态 | 新增 | 修改 | 删除 |
|---|---|---|---|
| 未开始任务 | 默认添加 | 默认采用，但需总确认 | 默认保留，逐项确认删除 |
| 进行中任务 | 默认添加 | 默认保留当前；可选仅更新未执行字段 | 不删除 |
| 已完成任务 | 可添加未来新任务 | 不覆盖 | 不删除 |
| 专注/笔记/证据/复习记录 | 不适用 | 永不覆盖 | 永不删除 |
| 阶段/计划结构 | 默认提议 | 必须显示影响 | 必须确认 |

课程内容修改只能来自导入的新版本并由用户确认；软件自身的排期器只能改 `current_date` 和 `daily_task_order`。

### 8.5 原子应用和回滚

- 用户确认后创建新的 `plan_version`。
- 在单个事务中应用所选 `update_change`。
- 写审计事件并保留旧版本投影所需的不可变 JSON。
- 任一步失败则完整回滚；当前活动版本指针不变。

### 8.6 暂停与顺延

- 暂停立即停止为该计划安排新的今日任务；现有历史不变。
- 恢复时计算实际暂停的日历天数，预览所有未来、未完成任务的新日期。
- V1 默认按日历天整体平移；若选择“只落在学习日”，则依据计划学习日配置重新落位，两种策略必须让用户选择并预览。
- 复习是否暂停由用户在暂停操作时决定；已到期复习不静默消失。

---

## 9. Obsidian 接入边界

### 9.1 允许

- 用户主动选择单文件、多文件或一个专用文件夹。
- 读取 `.md`、`.json` 和计划包；建立独立本地快照。
- 保存授权 locator、哈希、导入时间和最近检测时间。
- 用户指定导出目录后写每日/周/阶段日志和成长记录 Markdown。
- 同名导出文件存在时默认创建新版本或要求确认，不静默覆盖。

### 9.2 禁止

- 默认扫描整个 Vault。
- 假设 Obsidian 已安装或 Vault 路径固定。
- 监听并静默同步所有文件。
- 把 Obsidian 路径当业务实体 ID。
- 自动修改用户原学习计划文件。
- 读取未授权的链接目标、插件数据、`.obsidian` 配置或其他笔记。
- 执行 Dataview、Templater、脚本或嵌入 HTML。

### 9.3 更新检测权限

来源检测只对仍在授权范围内的路径进行。路径失效时标记 `unavailable`，本地快照和已导入数据继续可用。重新定位文件后以哈希和稳定计划 ID 判断是否为同一来源，而不是仅凭文件名。

### 9.4 导出边界

导出是单向、用户触发的物化结果，不构成双向同步。文件 frontmatter 至少包含 app entity ID、exportedAt、source plan/version，便于追溯；软件数据库仍是执行记录的权威源。

---

## 10. 第一版开发任务拆分

### 10.1 P0：独立项目与基础设施

- 确认新子项目/新仓库位置和产品名称。
- Electron 安全骨架、React、TypeScript、测试、构建、安装/便携包。
- SQLite 迁移、事务、Repository、审计、应用数据目录。
- 主题、时区、统一错误模型和 IPC 类型。

**退出条件**：空数据库可启动；迁移可重复；Windows 安装版和便携版能启动；不含任何领域数据。

### 10.2 P1：数据模型与导入

- 实现 Schema、Zod 同源校验和语义校验器。
- JSON、受约束 Markdown、粘贴和计划包解析。
- 暂存、未知字段、快照、哈希、预览、冲突/负担计算。
- 用户确认后的原子导入。
- 初始能力系统只制作成可删除的外部数据包，不进入种子代码。

**退出条件**：合法/非法/未知字段/重复 ID/非法日期/路径穿越用例通过；空状态仍可用。

### 10.3 P2：今日任务与专注

- 今日概览、任务卡、拖动顺序、已完成区域。
- 三种专注模式、自定义时间、暂停/继续/延长/提前结束。
- 页面切换、应用重启、崩溃和休眠恢复。
- 分次完成、结束反馈、短学习记录。

**退出条件**：三个任务可任意顺序执行；60 分钟任务完成 25 分钟后准确显示 25/60 和进行中。

### 10.4 P3：计划、复习与排期

- 计划/阶段/周/任务视图。
- 复习物化、到期列表、反馈和透明调度规则。
- 单任务延后、无日期、跳过。
- 计划暂停、恢复、预览顺延；复习暂停选项。
- 本地温和提醒与安静时间。

**退出条件**：暂停七天只移动未来任务；历史和复习策略符合用户选择。

### 10.5 P4：能力、证据与时间轴

- 能力层级、自定义状态/等级、关联计划。
- 证据附件、链接、文字、自评、问题和改进方向。
- 五维数据展示，不做综合分。
- 自动和手动阶段性时间轴节点。

**退出条件**：完全不同领域的数据无需改代码即可展示；普通任务完成不污染主时间轴。

### 10.6 P5：版本、Obsidian、导出与恢复

- 授权文件/文件夹、来源重新定位、更新检测。
- 新旧版本差异、逐项决定、原子合并和回滚。
- Markdown 学习记录导出。
- 完整备份、校验、恢复和恢复前安全点。
- Windows 发布构建、安装/便携版启动冒烟。

**退出条件**：已完成内容和历史记录在更新/恢复中零覆盖；来源删除后本地计划可用。

### 10.7 不进入 V1 的待办

内置大模型、自动课程生成、联网搜索、云同步、多用户、社区、排行/积分、作品自动评价、复杂推荐、实时双向 Obsidian 同步。

---

## 11. 可验证的验收测试清单

### 11.1 导入和通用性

- [ ] `IMP-001` 导入三个月、多个阶段/周/任务的规范 JSON，数量、日期、成果和规则与源文件一致。
- [ ] `IMP-002` 导入等价 Markdown，规范化结果与 JSON 语义一致。
- [ ] `IMP-003` 粘贴规范 JSON/Markdown 可预览；确认前正式表数量不变。
- [ ] `IMP-004` 缺计划名、目的、开始日期、阶段、任务、预计时长、完成标准或最终成果时阻止导入并定位字段。
- [ ] `IMP-005` 重复 ID、悬空 stage/week/capability 引用和非法日期被阻止。
- [ ] `IMP-006` 未知字段产生警告、按 JSON Pointer 保存，导出后仍存在。
- [ ] `IMP-007` 任意非规范文本不会被静默猜测入库；所有候选映射需确认。
- [ ] `IMP-008` 法律、语言、健身理论、编程、绘画等不同数据使用同一程序和表结构导入。
- [ ] `IMP-009` 空数据库启动正常，不自动出现镜次元或任何固定能力。
- [ ] `IMP-010` 计划包拒绝 `../` 路径穿越和越权符号链接。
- [ ] `IMP-011` 导入中途注入失败，正式数据零部分写入。

### 11.2 今日任务与顺序

- [ ] `TOD-001` A=60、B=45、C=30 同日出现，用户按 C→B→A 执行，记录顺序和各自时长正确。
- [ ] `TOD-002` 拖动排序只改变当日位置，不改变计划任务源顺序和其他日期。
- [ ] `TOD-003` 完成任务移动到下方，显示实际用时、完成时间、短记录、证据和额外复习标记。
- [ ] `TOD-004` 今日概览的预计/实际/完成值能从底层记录重算一致。

### 11.3 专注可靠性

- [ ] `FOC-001` 标准、深度、连续和自定义模式的计划时长正确。
- [ ] `FOC-002` 60 分钟任务专注 25 分钟后“今天先到这里”，状态为进行中，实际 25 分钟，剩余预计 35 分钟。
- [ ] `FOC-003` 暂停时间不计入实际专注时间；暂停次数和区间正确。
- [ ] `FOC-004` 切换页面后倒计时继续且只有一个权威会话。
- [ ] `FOC-005` 应用关闭/崩溃重启后进入恢复流程，不丢记录、不自动完成。
- [ ] `FOC-006` 系统休眠再唤醒按墙上时间校准，并允许确认异常跨度。
- [ ] `FOC-007` 倒计时归零不自动完成整个任务。
- [ ] `FOC-008` 同时启动第二个任务时被阻止或要求先结束当前会话。

### 11.4 复习和排期

- [ ] `REV-001` 任务完成后按 1/3/7/14/30 日创建复习实例；导入日不提前创建错误实例。
- [ ] `REV-002` 计划规则覆盖系统默认，任务规则覆盖计划规则。
- [ ] `REV-003` 五种复习反馈产生可解释的下一日期调整，并记录原反馈。
- [ ] `SCH-001` 单任务可移动到下个学习日、指定日、本周重分配、跳过或去日期。
- [ ] `SCH-002` 计划暂停七天，历史零变化，未来未完成任务按预览顺延七天。
- [ ] `SCH-003` 暂停时选择“不暂停复习”，复习仍到期；选择暂停时按确认策略处理。
- [ ] `SCH-004` 排期操作不修改目标、材料、阶段、完成标准和最终成果。

### 11.5 版本更新

- [ ] `UPD-001` 仅修改时间未改内容时，SHA-256 相同，不误报新版本。
- [ ] `UPD-002` 哈希变化时生成新来源修订和差异预览，确认前活动版本不变。
- [ ] `UPD-003` 未开始任务可按选择更新；进行中任务默认保留当前内容。
- [ ] `UPD-004` 已完成任务、专注、笔记、证据和复习记录永不被覆盖。
- [ ] `UPD-005` 新版删除未来任务时逐项确认；拒绝后任务保留。
- [ ] `UPD-006` 无稳定 ID 的相似任务只提示可能匹配，不自动合并。
- [ ] `UPD-007` 合并中途失败完整回滚，旧活动版本仍可执行。

### 11.6 能力、证据和时间轴

- [ ] `CAP-001` 能力状态、等级名称和分类可由导入数据定义和修改。
- [ ] `CAP-002` 分别展示学习完成度、实践完成度、证据数、自评、阶段条件，不出现综合分。
- [ ] `EVI-001` 同一证据可关联任务、阶段、计划和多个能力。
- [ ] `TIM-001` 阶段完成、重要成果、状态变化、暂停恢复和版本更新进入主时间轴。
- [ ] `TIM-002` 普通任务勾选只留在每日记录，不自动进入主时间轴。

### 11.7 Obsidian、备份和无依赖运行

- [ ] `OBS-001` 未安装 Obsidian 时，JSON、Markdown、粘贴、执行、复习、备份全部可用。
- [ ] `OBS-002` 只读取选择的文件/文件夹，不扫描 Vault 其他目录或 `.obsidian`。
- [ ] `OBS-003` 来源移动/删除后，已导入计划、附件快照和执行记录仍可用。
- [ ] `OBS-004` 导出 Markdown 含追溯 ID、计划版本和导出时间；不静默覆盖同名文件。
- [ ] `BAK-001` 完整备份包含数据库、快照和托管附件及校验清单。
- [ ] `BAK-002` 损坏备份被拒绝；有效备份先在临时位置验证，再恢复。
- [ ] `BAK-003` 恢复失败后原数据不受影响。

### 11.8 Windows 发布和安全

- [ ] `WIN-001` 开发版、安装版和便携版均通过启动、导入、计时恢复和导出冒烟测试。
- [ ] `SEC-001` Renderer 无 Node/数据库/任意文件访问能力，只能调用白名单 IPC。
- [ ] `SEC-002` Markdown 中脚本、远程 HTML 和危险 URI 不执行。
- [ ] `SEC-003` 数据库迁移失败可回滚，并给出可恢复提示。

---

## 12. 编码前需要确认的决策

1. 项目位置：推荐当前仓库下独立 `learning-executor/`，还是新建独立仓库？
2. V1 的暂停顺延默认：按日历日整体平移，还是默认重排到计划学习日？本文建议前者并提供预览。
3. 非规范 Markdown：是否接受“只做候选映射并要求确认”的边界？这是无内置大模型条件下的可靠做法。
4. 初始个人能力系统数据包：架构确认后，应从用户指定 Obsidian 文件整理生成，还是先让应用以完全空白状态交付？

其余要求已能在本架构下实现，不需要把任何具体领域写进程序。
