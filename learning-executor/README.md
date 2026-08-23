# 学习执行器

通用型、本地优先的个人学习执行系统与能力成长仪表盘。0.4.1 在保留 V1 任务执行闭环和 V2 能力导向执行的基础上，新增主页面“学习帮助”工作流说明。

## 当前可用能力

### V2 能力导向执行

- 导入 `schema_version: "2.0"`、`execution_mode: capability_guided` 的 JSON 或受约束 Markdown 课程。
- 课程结构：学习领域 → 能力组 → 原子能力 → 课程单元 → 学习周期 → 反馈定义。
- 校验重复 ID、非法日期、配额矛盾、悬空 next/remediation 引用、先修/单元/周期循环和缺失反馈。
- 默认首页为学习驾驶舱：今日周期、专注时间、到期复习、连续天数、多课程能力/执行/阶段/周进度。
- 学习驾驶舱提供“学习帮助”，说明本地执行器负责提示与接收结果、GPT 负责主要教学互动的正确使用流程。
- 自动队列优先处理到期复习、能力验证、连续单元和周配额，并以确定性加权公平顺序轮换课程。
- 首页只突出一个“下一学习周期”；支持临时更换本轮，不修改原课程顺序。
- 一键创建队列 claim 与专注记录；默认按课程周期时长计时。
- 页面切换、应用关闭和重启后使用真实时间戳恢复；完成令牌防止重复存档。
- 普通周期无需学习日志即可自动归档；验证/成果周期进入反馈与成果门禁。
- 支持 `objective`、`checklist`、`model_answer`、`self_assessment`、`external_ai` 反馈定义；没有 AI API 也可完成课程。
- 反馈结果：`mastered`、`passed_with_hint`、`needs_reinforcement`、`failed`、`skipped`。
- 未通过或需要提示时进入课程定义的补充路径；专注记录和证据永久保留。
- 能力首次通过后按课程间隔生成复习，复习重新进入自动队列。
- 能力进度按 mastered 原子能力权重计算；执行进度与能力进度分开显示，时间不换算成掌握度。

### V1 兼容执行

- 当前 `schemaVersion: 1.0.0` camelCase 格式继续支持。
- 同时接受 `schema_version: "1.0"` 别名，并规范化为 `legacy_task`。
- JSON、Markdown、本地多文件和粘贴导入；预览、语义校验、未知字段、来源 SHA-256 与独立快照仍保留。
- 今日任务池、任务自主排序、未来任务加入今日、延后和跳过。
- 25/5、50/10、连续和自定义专注；分次完成与真实实际时间。
- 学习总结、困惑、成果证据、任务复习、五档复习反馈。
- 计划暂停、可选暂停复习、恢复前预览和未来排期整体顺延。
- 旧任务不会被软件自动推断成原子能力；V1 和 V2 计划可同时保存在同一数据库。

## 数据与安全边界

- Electron 主进程独占 SQLite；渲染层通过受控 IPC 访问。
- `contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`。
- 数据默认位于 Electron 用户数据目录的 `learning-executor-data/app.sqlite`。
- 来源文件导入后保存独立快照；移动或删除原文件不影响已导入课程。
- 数据库 V3 迁移保留 V1 计划、任务、专注、暂停、复习、笔记、证据和审计事件。
- 软件没有任何领域种子；示例课程只是可删除的外部导入文件。

## V2 文件与规范

- 完整开发前审计、ER、兼容方案、调度规则和状态机：[docs/V2_ARCHITECTURE_BASELINE.md](docs/V2_ARCHITECTURE_BASELINE.md)
- V2 Markdown 示例：[examples/example-guided-course-v2.md](examples/example-guided-course-v2.md)
- V2 JSON Schema：[schemas/course-v2.schema.json](schemas/course-v2.schema.json)
- V1 示例仍位于 `examples/example-learning-plan.*`。

V2 Markdown 的核心入口：

```yaml
schema_version: "2.0"
execution_mode: capability_guided
course_id: stable-course-id
version: 2.0.0
weekly_cycles: 7
rotation_weight: 1
preferred_days: [monday, tuesday, thursday, friday]
daily_cycle_limit: 2
minimum_cycles_per_week: 5
maximum_cycles_per_week: 10
review_intervals: [1, 3, 7, 14, 30]
```

标题层级固定为：

````text
# Course
## Capability Group [id]
### Atomic Capability [id]
#### Learning Unit [id]
##### Learning Session [id]
```feedback
````

## 本地运行

需要 Node.js 22 或更高版本。

```powershell
npm.cmd install
npm.cmd run dev
```

质量验证：

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

Windows 安装包和便携版：

```powershell
npm.cmd run pack:win
```

输出位于 `release/`。

## 当前自动化覆盖

- V1 JSON/Markdown/能力系统解析与 12 周真实外部样本回归。
- V1 导入、任务、专注恢复、复习反馈、逾期重排和计划暂停/恢复。
- V1 数据库快照从迁移版本 1 升级到版本 3，行数与外键完整性保持。
- V2 Markdown/snake_case 解析、循环与悬空引用拒绝。
- 双课程队列幂等与公平轮换。
- 一键开始、重启恢复、普通周期自动归档和完成幂等。
- 提示后强化路径、mastered 权重进度和能力复习生成。

## 尚未完成的边界

- 客观题当前使用透明的规范化精确匹配；多选乱序、配对、关键词权重等更丰富评分器仍需后续扩展。
- 短复习已进入同一自动队列，但多个复习合并为一个 25 分钟计时包尚未完成。
- 能力地图详情、主时间轴页面、来源文件差异更新、完整备份恢复和 Obsidian 文件夹更新检测仍是后续阶段。
- `external_ai` 目前是无 API 依赖的结构预留和人工回填路径，不内置大模型。
- V1 学习计划转 V2 只提供外部重构路径；软件不会自动伪造原子能力。
