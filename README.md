# 余光里品牌内容中枢

Windows 本地 Electron 43 + React + TypeScript MVP。总览、收件箱、视觉资产库、图片对比、角色库、故事工坊、搜索、迁移和系统设置在同一应用内运行；不依赖 Python 或独立 Web 服务。

品牌正式配置统一位于 `config/brand.json`。已发布版本的 npm 包名、App ID、userData 目录和 `jingciyuan.sqlite` 文件名仅为无损升级而保留。

## 仓库结构

本仓库包含两个相互独立的 Windows Electron 应用：

- 根目录：余光里品牌内容中枢。角色生成器和故事工坊是内置模块；Main 进程独占 SQLite、文件、哈希、缩略图和备份。
- `jingku-workbench/`：余光里·经营工作台，用于商品、SKU 方案与利润测算。

两个应用分别维护依赖、测试和构建配置；修改任一应用后，都应运行对应目录中的验证命令。

## 直接运行

开发环境需要 Node.js 22 或更高版本。

1. 双击根目录 `run.bat`。
2. 首次运行会安装依赖，之后自动打开桌面应用。
3. 不配置 API 也能完成全部八阶段基础流程。

也可以在 PowerShell 中运行：

```powershell
npm.cmd install
npm.cmd run dev
```

## Windows 打包

双击 `scripts\\build-windows.bat`，或运行：

```powershell
npm.cmd run pack:win
```

产物写入 `release`：

- NSIS 安装程序
- x64 便携版可执行文件

当前 MVP 没有代码签名证书，因此 Windows SmartScreen 可能提示“未知发布者”。正式分发前应配置 Windows 代码签名。

## 内容中枢已实现

- 复用兼容 `jingciyuan.sqlite`，增量加入 15 张中枢表；原 UUID 和旧 userData 目录不变
- `AST000001` 资产编号与 `CHR000001` 角色公共编号
- 多目录递归扫描，支持中文/空格路径，跳过符号链接与中枢自身存储
- PNG、JPG、JPEG、WebP、GIF；GIF 第一阶段只保存和识别
- SHA-256 完全去重、64 位差异哈希视觉相似候选（默认阈值 90%）
- 复制、移动（复制—校验—删除源）与仅索引三种导入方式
- 原图、缩略图和预览分离；缩略图失败不会丢失原图
- 软删除、状态/分类/标签/评分/备注、SKU 外部编号和角色关联
- 独立版本、父版本、最佳版本、2–6 图并排评审
- 搜索资产 ID、文件名、角色名、SKU、标签、类型、状态、来源、时间、prompt 和备注
- 旧/新角色 JSON、现有角色预览迁移、内容哈希幂等版本
- SQLite 在线备份、恢复前安全备份、设置清单与操作日志
- `window.yuguangli.hub.*` 受控 API；Renderer 不直接读取数据库或磁盘

详细说明见 `docs/content-hub/`。

## 角色生成器已实现

- 五种创建入口与固定八阶段状态机
- 角色 CRUD、复制、自动保存、退出续作
- SQLite 文件数据库（Electron 内置 Node `node:sqlite`）
- 前置修改影响标记；后续内容不被自动删除
- 逐题交互、单选、多选、标签、滑块、排序、情境测试
- 仅用已确认内容生成实时摘要
- OpenAI Compatible Chat Completions 适配器
- safeStorage 加密 API Key；Renderer 永不读取完整 Key
- AI 返回 Zod 校验、请求超时、错误脱敏、自动降级基础模式
- AI 候选接受、修改、重生、忽略和灵感碎片
- Markdown / JSON 导出
- CSP、沙箱、上下文隔离、受控 IPC 与权限拒绝

## 余光里·故事工坊

### 产品边界

叙事模块把模糊的品牌任务、故事灵感或角色未解决问题整理成 30 秒内的短片故事，并在分镜确认后生成制作交接包。平台在“已进入制作”结束，不包含图片/视频生成、绘制、配音、剪辑、渲染队列、素材生产、制作进度或发布排期。

商品关联与故事正文分区保存。删除商品后故事仍应成立；商品不能直接解决人物的家庭、人际、自我认同、长期自卑或精神困境。

### 已实现功能

- 三种入口：我有一个任务、我有一个故事、我想继续一个角色
- 11 段项目状态，从“灵感”到“已进入制作”
- 八问核心表述引导、锁定/解锁、版本留存
- 完全手写、AI 协作、AI 初稿后手动重写
- 故事正文、元数据、商业坐标与商品关联分区保存
- 13 项本地独立性检查；明确区分规则提示与 AI 判断
- 角色资产等级与本次故事权重分开记录
- 看板娘观察层边界；观察层不能写入主线成长档案
- 用户确认后才写入角色影响记录和连续性约束
- 叙事地图、角色轨迹、角色交集、公开/未公开状态
- 故事档案筛选：阶段、章节、活动、角色、资产等级、状态、分镜、交接、商品、创建/发布日期
- 分镜增删、拖动排序、自动重算开始时间和 30 秒警告
- 总时长、剩余时长、镜头数、台词估算、无对白与结尾停留
- Markdown、JSON、可打印 HTML 制作交接包
- 核心、正文、角色影响、分镜与提示词模板版本
- 版本查看、双栏对比、恢复、复制为新项目
- 13 类独立 AI 提示词、任务模型路由、调用/采纳/写入记录
- AI 原始输出保留、Zod 校验、一次自动修复、失败不覆盖
- 发送外部模型前显示上下文清单，可关闭世界观、私密角色、未公开正文、历史版本和商品资料
- API 不可用或关闭时，手写、存档、成长写回、分镜和导出继续可用

### 关键目录

```text
src/shared/story-types.ts       叙事实体与 IPC 类型
src/shared/story-schemas.ts     Renderer/Main 边界与 AI 输出校验
src/shared/story-rules.ts       无 AI 独立性检查规则
src/main/story-database.ts      SQLite 表、版本、成长、分镜、交接和 AI 记录
src/main/story-ai.ts            分任务提示词与一次 JSON 修复
src/renderer/src/components/
  NarrativeHome.tsx             总览、叙事地图、档案库、成长档案
  CreateStory.tsx               三入口阶段式向导
  StoryWorkspace.tsx            核心、正文、检查、成长、商品、分镜、交接
```

### 数据结构

叙事数据与人物角色器共用兼容数据库文件 `jingciyuan.sqlite`，但使用独立表。该旧技术文件名仅为保证已安装版本继续读取原数据，不作为品牌展示：

- `story_projects`：项目状态、商业坐标、核心、正文与商品外部关联
- `story_character_refs`：角色引用、资产等级、本次权重和观察层标记
- `character_impacts`：经确认的成长影响和连续性约束
- `story_versions`：核心、正文、影响和分镜历史
- `storyboards` / `storyboard_shots`：分镜版本与镜头时间线
- `production_handoffs`：不可变的制作交接包版本
- `ai_generation_records`：任务、模型、提示词版本、成功/采纳/写入与原始输出
- `prompt_templates` / `prompt_template_versions`：13 类任务提示词及历史
- `story_ai_task_routes`：任务到模型配置的路由
- `world_stages` / `narrative_chapters` / `campaigns`：叙事地图基础实体

人物基础阶段表不会被故事模块覆盖。已进入制作的项目在本模块变为只读；需要调整时从历史版本复制为新项目。

### API 配置

在“模型设置”中配置 OpenAI Compatible 服务：服务商、Base URL、API Key、模型、超时、Max Tokens、Temperature、流式开关、自定义请求头和系统提示词版本。API Key 使用 `safeStorage` 加密，Renderer 只看到掩码。

DeepSeek 示例：

```text
Base URL: https://api.deepseek.com
Model: deepseek-v4-flash
```

结构化叙事任务固定使用非流式 JSON Output，避免流中断造成半个 JSON；流式开关为未来普通文本流预留。任务模型路由和 13 类提示词版本均在“模型设置”页管理。

### 无 AI 验收路径

1. 品牌叙事 → 新建故事 → 选择任一入口。
2. 补充任务/灵感坐标，完成八问并锁定核心表述。
3. 手写正文，运行独立性检查，确认故事并存档。
4. 为参与角色填写影响记录，用户确认后写入成长档案。
5. 添加分镜；超过 30 秒时保留镜头并显示警告。
6. 确认分镜，生成制作交接包，项目进入只读“已进入制作”。

### 当前未实现

- PDF 交接导出（已有可打印 HTML，可由系统打印为 PDF）
- 图片、视频、配音、音乐或剪辑生成
- 动画制作进度、素材生产管理和发布排期
- 云同步、多人协作与账号权限
- 普通文本的逐字流式渲染；结构化任务始终非流式

### 已知问题

- 本地独立性检查是透明启发式规则，不等同于已证实的语义判断；角色历史重复和未公开信息仍需人工或 AI 复核。
- 30 秒正文估算按约每秒 5 个汉字粗算，最终以分镜、表演和配音测试为准。
- 暂未配置自有图标和 Authenticode 证书，安装包可能显示默认 Electron 图标及“未知发布者”。
- SQLite 使用 Node 22+ 的实验性 `node:sqlite` API；已通过当前 Electron 43/Windows x64 验证。

### 下一阶段建议

优先用 3 条真实余光里故事完成闭环试创，验证核心表述问题、30 秒节奏和成长写回字段是否足够；在真实使用数据出现前，不建议扩展到视频生成或制作排期。

## 数据与隐私

角色内容与模型配置均保存在应用的本地用户数据目录。模型设置页会显示实际 SQLite 路径。

只有用户主动调用 AI 协助时，Main Process 才会把当前角色的已确认上下文和当前草稿发送到所配置的 API。API Key 不写入角色导出文件或普通日志。

## 当前边界

- 完整 SKU 业务表仍保留在独立经营工作台；中枢只保存可搜索的 SKU 外部关联编号。
- 不实现 AI 生图、图片编辑、动画 GIF 编辑、双向 Obsidian 同步或永久物理删除。
- 感知哈希只产生相似候选，最终重复判断与淘汰由人确认。
- 第一版只实现 OpenAI Compatible Chat Completions；不同服务商对字段的兼容程度需要通过“测试 API 连接”确认。

## 验证命令

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```
