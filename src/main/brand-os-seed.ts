import {
  BRAND_OS_ARCHITECTURE_CONTRACT,
  BRAND_OS_ARCHITECTURE_MODEL_RULES_BLOCK,
  BRAND_OS_ARCHITECTURE_README_BLOCK,
  BRAND_OS_ARCHITECTURE_V1_FILES,
  BRAND_OS_ARCHITECTURE_VERSION
} from './brand-os-architecture-v1'

const today = '2026-08-13'

export const BRAND_OS_SEED_VERSION = '0.3.0'

export const BRAND_OS_SEED: Record<string, string> = {
  'README.md': `# 余光里 Brand OS

> 版本：v0.3.0
> 架构版本：v${BRAND_OS_ARCHITECTURE_VERSION}
> 状态：品牌中枢架构层
> 最近更新：${today}

## 这是什么
余光里 Brand OS 是既有品牌内容中枢的兼容性领域层。原系统继续承担角色、故事、视觉资产、商品资料与内容生产；Brand OS 在品牌核心、当前战略、产品定义、企划管理、决策记录与 AI 上下文路由上，增加品牌收件箱与分级信息输出。

## AI 启动协议
任何模型处理品牌任务前，必须读取本 README、\`AI/context_manifest.json\`、当前阶段与当前优先级，再按 manifest 的任务路由加载文件。必须区分已确认原则、当前项目、候选企划、灵感与归档；不得把 Idea 自动升级为执行任务。

${BRAND_OS_ARCHITECTURE_README_BLOCK}

## 品牌一句话
余光里从人的场景与体验出发，把镜架、镜片、材料、工艺、服务、设计与文化整合成一副完整的眼镜产品。

## 知识层级
P0 当前用户明确指令；P1 Brand Core；P2 Current State；P3 已批准产品与执行企划；P4 Decision Log；P5 Idea Bank；P6 Archive。

## Brand Compass · Visual & Expression Layer
视觉与表达层按“品牌核心 → 品牌识别 → 企划系统”组织。品牌语言与品牌识别保持稳定；企划继承品牌规则，但可在独立 Campaign Profile 中改变 Color、Mood 与 Visual Motif。
`,
  ...BRAND_OS_ARCHITECTURE_V1_FILES,
  '00_BRAND_CORE/brand_identity.md': `# Brand Identity | 品牌身份

## 品牌名
余光里

## 当前定位
面向年轻人的眼镜品牌，以“完整眼镜产品”为产品基础，以场景、审美、自我表达与长期文化建设形成差异。

## 不是什么
- 不是镜架货架。
- 不是镜片参数超市。
- 不是给传统眼镜商品套二次元皮肤。
- 不是依靠海量 SKU 制造选择感的店铺。
`,
  '00_BRAND_CORE/brand_philosophy.md': `# Brand Philosophy | 品牌哲学

## 时间观
每一代产品都应该是当时的好产品。新一代不通过贬低旧一代来证明价值，而是在新的时代、技术、审美与生活方式下给出新的答案。

## 产品观
完整产品优先于零件。材料、镜架、镜片、工艺与供应商是实现体验的手段。

## 长期母问题
> 在不同的时间里，人应该怎样看见世界，也怎样看见自己？
`,
  '00_BRAND_CORE/culture_language.md': `# Culture Language | 文化语法

## 文化不是“二次元”
二次元是余光里的表达语言之一，不是品牌文化本身。

## 当前文化关键词
看见 / 余光 / 特殊 / 克制 / 少年 / 时间 / 成长 / 远方 / 陪伴 / 自我 / 不同 / 告别 / 被看见 / 未完成

## 少年感理解
少年感不是年龄标签，而是一个人在尚未被世界完全定型之前，与世界发生碰撞的状态。
`,
  '00_BRAND_CORE/brand_redlines.md': `# Brand Redlines | 品牌红线

1. 不因为供应商有新品就默认上架。
2. 不以海量 SKU 作为“丰富”的主要方式。
3. 不把镜架与镜片重新割裂成消费者必须自行研究的两套商品系统。
4. 不把零件参数当作产品价值本身。
5. 不为了新一代销售而贬低上一代产品。
6. 不把故事、角色、二次元视觉凌驾于产品之上。
7. 不把 Idea Bank 中的灵感自动升级为当前项目。
8. 不允许模型在没有读取当前状态与相关品牌文件时直接制定重大品牌策略。
`,
  '00_BRAND_CORE/product_principles.md': `# Product Principles | 产品原则

1. 消费者购买的是一副完整眼镜产品，而不是镜架与镜片两个独立商品的临时组合。
2. 场景先行，再定义体验、性能、结构、镜架、镜片、版本与价格。
3. 产品与版本尽量标准化；光学参数个性化。
4. 少 SKU，高意义密度。
5. 技术服务体验，版本代替零件菜单。
6. 每款产品必须记录目标、指标、选择、反馈、失败点与下一代方向。
`,
  '00_BRAND_CORE/brand_system_principles.md': `# Brand System Principles | 品牌系统原则

## 品牌事实不可隐藏

**Brand Facts Must Be Visible**

Brand OS 不是为了压缩信息密度的普通后台。它的核心任务是帮助用户准确理解品牌当前状态。

任何影响品牌判断的信息，不得默认隐藏，不得通过复杂滚动、折叠或隐藏区域降低可见性。

## 阅读优先级

1. 阅读理解
2. 信息完整
3. 编辑效率
4. 页面紧凑

## 界面要求

- 企划定位、产品原则、视觉方向、内容方向和决策记录必须容易阅读。
- 长文本默认完整展示，避免小文本框与内部滚动。
- 列表默认优先呈现内容，编辑操作不得打断阅读。
- 理解优先于编辑；事实可见优先于页面紧凑。
`,
  '00_BRAND_CORE/information_boundary_principles.md': `# Information Boundary Principles | 信息边界原则

## Information Boundary Principle

品牌信息应根据接收对象、协作目的和任务需求进行分层输出。任何外部输出只能包含完成当前任务所需的信息，不得默认输出完整品牌战略、完整企划逻辑或未公开规划。

> 正确的信息。给正确的人。用于正确的目的。

## Principle of Least Necessary Information | 最小必要信息原则

每一个信息接收对象，只获得完成其职责所需的最少信息，以降低品牌战略泄露风险，并保持品牌思考路径的独立性。

## Classification is not Authorization | 信息分级不等于访问授权

信息分类、字段白名单和输出模板只定义“文件应包含什么”，不能证明“谁有权访问什么”。在身份认证、角色模型与运行时授权校验完成前，不得把信息分级描述为 Permission System。

## Information Classification System | 信息分类

- Level 0 · Public Information：面向消费者的已公开商品、故事、视觉与内容。
- Level 1 · Partner Execution Information：面向供应商与外部执行团队的产品、设计、制造、数量和时间要求。
- Level 2 · Internal Operation Information：完整 Campaign、用户与内容策略、商业目标、验证目标和决策记录。
- Level 3 · Strategic Confidential Information：长期品牌规划、未公开路线、市场判断、竞争策略和未来企划方向。

## 当前系统边界

V0.2.2 已实现 Level 1 Partner Brief 与 Level 2 Internal Campaign Report 的字段级输出边界。Level 0 Public View 与 Level 3 Strategic Archive 仅作分类预留；真正的 Permission System 属于 V0.3 或以后版本。
`,
  '00_BRAND_CORE/visual_expression/README.md': `# Visual & Expression Layer | 视觉与表达层

## 层级

1. 01 Brand Core：定义品牌长期如何表达自己。
2. 02 Brand Identity：定义稳定的 Logo、字体与品牌色识别规则。
3. 03 Campaign System：定义企划如何在继承品牌规则的前提下变化。

## 治理边界

- 品牌是什么，不轻易变化。
- 品牌讲什么，不轻易变化。
- 企划如何表达，可以自由变化。
- Campaign Profile 是 P3 企划事实，不写入 P1 Brand Core；本层只保存企划通用框架与继承边界。
`,
  '00_BRAND_CORE/visual_expression/01_brand_core/brand_language_system_v1.md': `# Brand Language System V1 | 品牌语言系统规范

> Brand Compass / Visual & Expression Layer / 01 Brand Core / Brand Language

## 文档目的

定义余光里的核心语言资产，回答“余光里如何表达自己？”。本规范不是营销文案库，而是品牌长期语言规则。

## Brand Slogan

> 世界，在余光里发生。

用于官网首页、品牌介绍、发布会与核心宣传物料。

## Brand Phrase

> 在余光里发生。

用于企划标题、活动物料与内容传播。

## Brand Signature

> 在余光里。

用于包装、视频结尾与品牌落款。“在余光里”为最高级语言资产。

## Language Generator

固定结构：

> XX，在余光里 XX。

用于生成企划语言。示例：

- 青春，在余光里发生。
- 时间，在余光里经过。
- 故事，在余光里发生。

## AI 调用规则

- 任何 AI 生成品牌文案时，必须优先读取本语言系统。
- 禁止随意创造与品牌精神冲突的新核心表达。
- 企划文案可以变化，但不得把临时企划表达提升为新的 Brand Slogan、Brand Phrase 或 Brand Signature。
`,
  '00_BRAND_CORE/visual_expression/02_brand_identity/logo_system_v1.md': `# Logo System V1 | 标识系统边界

> Brand Compass / Visual & Expression Layer / 02 Brand Identity / Logo System

## 已确认规则

- 余光里 Logo 不直接使用现成字体。
- 流程为：字体参考 → 矢量调整 → 专属标准字。
- Logo 字体属于独立 Brand Asset，不等同普通排版字体。

## 暂未确认

本次指令未提供 Logo 的标准制图、保护区、最小尺寸、反白版本、组合方式与禁用示例。这些内容不得由 AI 或测试数据补写为正式事实，待后续人工确认后升级本规范。
`,
  '00_BRAND_CORE/visual_expression/02_brand_identity/typography_system_v1.md': `# Typography System V1 | 品牌字体系统规范

> Brand Compass / Visual & Expression Layer / 02 Brand Identity / Typography

## 字体角色系统

### Brand Serif

- 中文：Source Han Serif SC / 思源宋体
- 用途：Logo 参考、品牌标题、Slogan、重要文案

### Brand Sans

- 中文：Source Han Sans SC / 思源黑体
- 用途：正文、商品信息、UI、参数说明

### English Serif

- 字体：Source Serif 4
- 用途：YUGUANGLI、英文品牌标题、品牌英文表达

### English Sans

- 字体：Source Sans 3
- 用途：数字、UI、英文正文

### Campaign Typeface

- 字体：LXGW WenKai / 霞鹜文楷
- 仅限：课间、少年、手记、毕业季、情绪型企划
- 禁止作为品牌主字体

## Logo 字体规则

余光里 Logo 不直接使用现成字体。字体只作为参考，之后必须经过矢量调整，形成专属标准字。

## 授权规则

- 优先使用 OFL 等具有明确商业授权的字体。
- 记录字体来源与许可证。
- 禁止使用授权未经确认的商业字体。

## AI 调用规则

- AI 生成视觉方案时，必须根据场景调用对应字体角色。
- 禁止混乱替换字体。
- Logo 字体属于独立 Brand Asset，不等同普通排版字体。
`,
  '00_BRAND_CORE/visual_expression/02_brand_identity/color_system_v1.md': `# Color System V1 | 品牌色彩系统规范

> Brand Compass / Visual & Expression Layer / 02 Brand Identity / Color System

## Brand Core Colors

| 角色 | 名称 | 色值 | 用途 |
| --- | --- | --- | --- |
| Field / 环境 | 月纸白 | #F5F1E8 | 背景、留白 |
| Subject / 主题 | 错时蓝紫 | #6B6F9E | 品牌识别 |
| Edge / 边缘 | 深葡萄灰 | #5C5563 | 文字、线条、结构 |
| Glint / 微光 | 日落杏 | #E6A07A | 微光、局部强调 |
| Transition / 过渡 | 雾樱灰 | #D8CED1 | 柔化、过渡 |

## Brand Color Ratio

- 月纸白 45%
- 错时蓝紫 25%
- 深葡萄灰 18%
- 日落杏 8%
- 雾樱灰 4%

## Visual Rule

> 中心安静 / 边缘发生 / 单点强调

## Campaign Color Exception

企划允许突破品牌色饱和限制，但必须满足：

- 品牌基础视觉保持稳定。
- 企划拥有独立主题色。
- 不破坏品牌识别。
- Brand Color 不可随意改变。
- Campaign Color 属于 Campaign Layer，不覆盖 Brand Layer。
`,
  '00_BRAND_CORE/visual_expression/03_campaign_system/campaign_visual_system_v1.md': `# Campaign Visual System V1 | 企划视觉系统规范

> Brand Compass / Visual & Expression Layer / 03 Campaign System / Campaign Visual Framework

## 一个企划的视觉组成

每个企划必须拥有：

- 1 个主题色
- 2–3 个辅助色
- 固定比例
- 固定视觉母题

## 企划色原则

企划允许高饱和、强情绪与独立表达，但不得替代品牌色或破坏品牌识别。

## 继承与可变边界

所有企划必须继承：

- Typography
- Layout
- Brand Language

企划允许变化：

- Color
- Mood
- Visual Motif

## 数据边界

- 企划颜色不得写入 Brand Core Color System。
- 每个企划建立独立 Color Profile。
- 本文件只定义通用框架；具体主题色、辅助色、比例和母题写入对应的 P3 Campaign Profile。
- 课间 Profile：\`03_CAMPAIGNS/active/profiles/idea-余光里-课间-企划-campaign-visual-profile-v1.md\`。
`,
  '01_CURRENT_STATE/current_stage.md': `# Current Stage | 当前阶段

日期：${today}

## 阶段
2026 开学季准备期

## 当前最高目标
完成第一轮完整眼镜产品化实验，并形成可复用流程。
`,
  '01_CURRENT_STATE/current_priorities.md': `# Current Priorities | 当前优先级

## P0 当前唯一主线
2026 开学季。

## P1 产品化基础
建立第一版完整眼镜产品定义标准。

## P2 开学季两大企划
1. 少年感：孤独与特殊
2. 视觉青春感

## 注意
其他新灵感记录进 Idea Bank，不改变当前执行优先级。
`,
  '01_CURRENT_STATE/next_actions.md': `# Next Actions | 下一步

1. 建立完整眼镜产品定义卡并用于开学季。
2. 分别为两个开学季企划写出场景与产品目标，不先选框。
3. 按目标从现有供应链或现货中筛选候选镜架。
4. 为候选产品确定镜片体系与版本。
5. 明确消费者最少决策与必须提供的光学参数。
6. 完成第一轮样品或组合验证。
7. 产品确认后进入视觉与内容生产。
`,
  '02_PRODUCTS/product_system.md': `# Product System | 产品体系

用户 / 场景 → 问题 → 体验目标 → 性能指标 → 镜架 → 镜片 → 工艺 → 版本 → 个体参数 → 测试 → 发布。

产品型号应代表真实产品定义，而不是库存编号。
`,
  '02_PRODUCTS/product_definition_template.md': `# 余光里完整产品定义卡

产品必须回答：为什么存在、为谁服务、在什么场景使用、用户应感受到什么、做了哪些取舍、如何验证产品承诺，以及下一代改进什么。
`,
  '04_BRAND_ASSETS/characters/momo.md': `# 茉茉 | Momo

状态：余光里核心看板娘 / 品牌人物入口

茉茉是产品体验者、品牌世界观入口、青春状态承载者，以及产品与用户之间的视觉翻译器；不替代真实验配与专业结论。
`,
  '04_BRAND_ASSETS/visual/current_palette.md': `# Current Visual Palette | 当前视觉线索

错位黄昏：月纸白、错时蓝紫、深葡萄灰、日落杏、雾樱灰。提高月纸白作为底色比例，整体年轻、泛二次元但避免过度商务。
`,
  'AI/model_rules.md': `# AI Model Rules | 模型规则

AI 是余光里 Brand OS 的智能支持层，不是品牌本身。必须先读取当前状态，区分事实、决策、建议和灵感；不得擅自升级灵感、增加大量 SKU、覆盖 Core 或用空洞技术语言代替产品定义。

${BRAND_OS_ARCHITECTURE_MODEL_RULES_BLOCK}
`,
  'AI/task_routing.md': `# Task Routing | AI 任务路由

本文件只供人阅读。机器路由唯一真源为 context_manifest.json，修改路由请修改 manifest。
`,
  'AI/architecture_contract.json': `${BRAND_OS_ARCHITECTURE_CONTRACT}\n`,
  'AI/context_manifest.json': JSON.stringify({
    brand: '余光里', system_version: '0.3.0', architecture_version: BRAND_OS_ARCHITECTURE_VERSION, updated_at: today, current_stage: '2026开学季准备期',
    top_priority: '完成第一轮完整眼镜产品化实验并推进开学季',
    active_campaigns: ['campaign-youth-special', 'campaign-visual-youth'],
    always_load: [
      'README.md', 'AI/architecture_contract.json',
      '00_Brand_Principle/Brand Philosophy V1.0.md', '01_Brand_Identity/README.md', '02_Visual_System/README.md',
      '03_Brand_Language/Brand Language V0.3.md', '04_Product_System/Product Language V0.3.md',
      '05_World_Building/World Building Principle V1.0.md', '06_Campaign_System/README.md',
      '07_Ecommerce_System/Language Architecture V1.0.md',
      '01_CURRENT_STATE/current_stage.md', '01_CURRENT_STATE/current_priorities.md', 'AI/model_rules.md'
    ],
    routes: {
      brand_strategy: ['00_BRAND_CORE/brand_identity.md', '00_BRAND_CORE/brand_philosophy.md', '00_BRAND_CORE/brand_system_principles.md', '00_BRAND_CORE/information_boundary_principles.md', '00_BRAND_CORE/brand_redlines.md', '00_BRAND_CORE/visual_expression/01_brand_core/brand_language_system_v1.md', '05_World_Building/Reality Fantasy Balance V1.0.md'],
      product: ['00_BRAND_CORE/product_principles.md', '02_PRODUCTS/product_system.md', '02_PRODUCTS/product_definition_template.md', '07_Ecommerce_System/Product Page Architecture V1.0.md', '07_Ecommerce_System/Evidence Layer V1.0.md'],
      campaign: ['00_BRAND_CORE/culture_language.md', '00_BRAND_CORE/visual_expression/01_brand_core/brand_language_system_v1.md', '00_BRAND_CORE/visual_expression/02_brand_identity/typography_system_v1.md', '00_BRAND_CORE/visual_expression/02_brand_identity/color_system_v1.md', '00_BRAND_CORE/visual_expression/03_campaign_system/campaign_visual_system_v1.md', '03_CAMPAIGNS/active/campaign-youth-special.md', '03_CAMPAIGNS/active/campaign-visual-youth.md'],
      idea: ['03_CAMPAIGNS/idea_bank/ideas.md'],
      character: ['04_BRAND_ASSETS/characters/momo.md', '05_World_Building/Reality Fantasy Balance V1.0.md'],
      visual: ['00_BRAND_CORE/visual_expression/01_brand_core/brand_language_system_v1.md', '00_BRAND_CORE/visual_expression/02_brand_identity/logo_system_v1.md', '00_BRAND_CORE/visual_expression/02_brand_identity/typography_system_v1.md', '00_BRAND_CORE/visual_expression/02_brand_identity/color_system_v1.md', '00_BRAND_CORE/visual_expression/03_campaign_system/campaign_visual_system_v1.md', '05_World_Building/Reality Fantasy Balance V1.0.md'],
      world_building: ['00_BRAND_CORE/culture_language.md', '04_BRAND_ASSETS/characters/momo.md', '05_World_Building/Reality Fantasy Balance V1.0.md'],
      ecommerce: ['00_BRAND_CORE/product_principles.md', '02_PRODUCTS/product_system.md', '07_Ecommerce_System/Shelf Language V1.0.md', '07_Ecommerce_System/Conversion Language V1.0.md', '07_Ecommerce_System/Evidence Layer V1.0.md', '07_Ecommerce_System/Product Page Architecture V1.0.md']
    },
    dynamic_routes: { campaign: { entity_kind: 'campaign', statuses: ['active'], selection: 'explicit_or_active' }, visual: { entity_kind: 'campaign', statuses: ['active'], selection: 'explicit_or_active' } },
    priority_order: ['P0_USER', 'P1_BRAND_CORE', 'P2_CURRENT_STATE', 'P3_APPROVED', 'P4_DECISION_LOG', 'P5_IDEA_BANK', 'P6_ARCHIVE']
  }, null, 2),
  '03_CAMPAIGNS/idea_bank/ideas.md': `# Idea Bank | 企划点子库

此处是旧格式灵感索引。新的灵感由软件写入本目录的独立 Markdown 文件，默认只记录、不排期。
`,
  '03_CAMPAIGNS/active/profiles/idea-余光里-课间-企划-campaign-visual-profile-v1.md': `# 课间 Campaign Profile V1 | 企划视觉档案

> P3 Campaign Layer / Campaign ID: idea-余光里-课间-企划
> 继承：Brand Language System V1 / Typography System V1 / Color System V1 / Campaign Visual System V1

## 定位

青春、校园、短暂自由时间。

## 固定视觉母题

- 课桌
- 窗光
- 课表
- 笔记
- 眼镜
- 十分钟时间感

## 次级海报主题色测试候选

以下颜色是候选测试项，不代表四个颜色同时成为主题色。每张次级海报仍须遵守“1 个主题色 + 2–3 个辅助色”。

| 候选 | 色值 | 关键词 |
| --- | --- | --- |
| 晴空蓝 | #4FA3D1 | 天空、自由、轻盈 |
| 操场绿 | #7FA96B | 成长、校园、生机 |
| 日光黄 | #F2C94C | 阳光、活力 |
| 活力橙 | #F36A3D | 青春、热度 |

## 课间基础比例

- 月纸白 55%
- 企划主题色 25%
- 深葡萄灰 10%
- 错时蓝紫 5%
- 雾樱灰 3%
- 日落杏 2%

## 未决项

- 每张次级海报使用哪个主题色，需在具体视觉方案中人工选择。
- 2–3 个辅助色的具体组合尚未在本次指令中逐张确认。

## 边界

- 企划色不写回 Brand Core Colors。
- 企划色不替代品牌色。
- 课间必须继承 Typography、Layout 与 Brand Language；Color、Mood、Visual Motif 可以按本 Profile 变化。
`,
  '06_BRAND_INBOX/README.md': `# Brand Inbox | 品牌收件箱

这里保存未经确认的原始思考、来源、提炼稿与人工状态。accepted 只表示内容可进入下一步，不能自动成为品牌事实、产品或 Active Campaign。
`,
  '07_EXTERNAL_BRIEFS/README.md': `# External Collaboration Briefs | 外部协作简报

这里保存 Level 1 合作执行信息。新生成版本采用字段白名单，只包含当前任务所需的产品、设计、制造、数量和时间要求。历史版本保持不可变，不反向覆盖事实源，也不自动发送。
`,
  '08_INTERNAL_REPORTS/README.md': `# Internal Campaign Reports | 内部企划报告

这里保存 Level 2 内部运营信息快照。报告从 Campaign 及其关系生成，完整呈现总览、产品、视觉、内容、资产关系 ID 与决策历史；不复制或反向覆盖任何事实源。
`
}

function frontmatter(data: Record<string, unknown>): string {
  return `---\n${Object.entries(data).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n')}\n---\n`
}

function campaignV2Defaults(): Record<string, unknown> {
  return {
    alias: '', type: 'unclassified', positioning: '', reason: '', commercialGoal: '', targetAudience: '', targetScenario: '',
    boundary: '',
    selection: { goal: '', keywords: [], preferredShapes: [], preferredMaterials: [], preferredColors: [], preferredWeight: '', preferredDimensions: '', excludedFeatures: [], priceDirection: '', skuTarget: '', genderDirection: '', faceFitDirection: '', usageDirection: '' },
    productSlots: [],
    visual: { motifs: [], keywords: [], colorDirection: [], shapeLanguage: '', materialLanguage: '', stylingDirection: '', photographyDirection: '', graphicDirection: '' },
    content: { coreMessage: '', copyDirection: '', tone: '', topics: [], scenes: [], formats: [], platformDirection: '', avoidExpression: '' },
    relationships: { productIds: [], characterIds: [], visualAssetIds: [], contentAssetIds: [], referenceIds: [] },
    execution: { owner: '', nextAction: '', blockers: '', deadline: '', milestones: [] }
  }
}

const campaignSeed = [
  { id: 'campaign-youth-special', title: '少年感：孤独与特殊', summary: '向内的青春。标准化生活中的自我认同，以及克制地保留一点只有自己知道的不同。', objective: '把克制的特殊真正写入产品，而不是只做广告主题。' },
  { id: 'campaign-visual-youth', title: '视觉青春感', summary: '向外的青春。明亮、轻盈、校园、朋友、运动、穿搭、上脸效果与活力。', objective: '承担更直接的大众吸引与销售作用。' }
]
for (const item of campaignSeed) {
  BRAND_OS_SEED[`03_CAMPAIGNS/active/${item.id}.md`] = `${frontmatter({ schema_version: '2.0', entity_type: 'campaign', id: item.id, title: item.title, parent_id: 'campaign-2026-back-to-school', status: 'active', created_at: today, updated_at: today, data: { ...campaignV2Defaults(), ...item, parentId: 'campaign-2026-back-to-school', status: 'active', boundary: '必须最终落到完整产品上，不允许只挑现货后套主题。' } })}# ${item.title}\n\n${item.summary}\n\n## 目标\n${item.objective}\n`
}

const ideaSeed = ['毕业季告别礼物眼镜', '偷偷喜欢你', '最后一个夏天', '被看见', '我们', '我的第一副真正喜欢的眼镜', '普通人的主角时刻', '下一站', '今天戴什么人格']
for (const [index, title] of ideaSeed.entries()) {
  const id = `idea-seed-${String(index + 1).padStart(2, '0')}`
  BRAND_OS_SEED[`03_CAMPAIGNS/idea_bank/${id}.md`] = `${frontmatter({ schema_version: '2.0', entity_type: 'campaign', id, title, parent_id: '', status: 'idea', created_at: today, updated_at: today, data: { ...campaignV2Defaults(), title, parentId: '', status: 'idea', summary: '基础知识包中的候选灵感，尚未进入执行。', objective: '' } })}# ${title}\n\n> Idea：尚未批准，不进入当前执行列表。\n`
}

const decisions = [
  ['眼镜产品化', '镜架与镜片在叙事和销售中内化为一个完整产品。'],
  ['场景先行', '先问场景需要怎样的眼镜，再寻找供应链实现。'],
  ['不参与 SKU 军备竞赛', '优先少量核心产品与高意义密度。'],
  ['企划库等于购买理由库', '企划用于探索新的消费场景与购买理由。'],
  ['文化必须进入产品', '文化通过长期判断影响产品选择、设计、故事与视觉。'],
  ['不背刺上一代', '新一代是新的时代答案，不靠旧产品失效来成立。'],
  ['Brand OS 架构升级', '在既有品牌内容中枢上增加 Brand OS 层。']
]
for (const [index, [title, decision]] of decisions.entries()) {
  const id = `decision-20260808-${String(index + 1).padStart(2, '0')}`
  BRAND_OS_SEED[`05_DECISIONS_AND_HISTORY/decisions/${id}.md`] = `${frontmatter({ schema_version: '1.0', entity_type: 'decision', id, title, decided_at: today, data: { title, decision, reason: '余光里 2026-08-08 品牌与产品方向确认。', rejected: '', relatedEntities: [], decidedBy: '用户', decidedAt: today, reviewAt: '' } })}# ${title}\n\n## 决定\n${decision}\n`
}
