const architectureUpdatedAt = '2026-08-17'

export const BRAND_OS_ARCHITECTURE_VERSION = '1.0.0'

export const BRAND_OS_ARCHITECTURE_README_BLOCK = `<!-- BOS_ARCHITECTURE_V1_START -->
## Brand OS Purpose | 入口协议

本系统用于维护余光里的品牌战略、品牌语言、产品原则、世界观与商业表达。目标是使人员、AI、Codex 与内容工具在修改或生成内容前，先理解余光里是谁、如何表达、如何设计产品、如何使用世界观，以及如何进行商业表达。

本 README 是启动协议，不是完整事实集。机器任务路由的唯一真源仍是 \`AI/context_manifest.json\`；架构顺序、必需文件和引用关系由 \`AI/architecture_contract.json\` 约束。

## Reading Order | 启动顺序

1. \`00_Brand_Principle\`
2. \`01_Brand_Identity\`
3. \`02_Visual_System\`
4. \`03_Brand_Language\`
5. \`04_Product_System\`
6. \`05_World_Building\`
7. \`06_Campaign_System\`
8. \`07_Ecommerce_System\`

读取顺序是理解与治理顺序；生产依赖链另行表达为：Brand Principle → Brand Language → Product Language → Ecommerce Language → Campaign Execution。

进入语法层后的必读顺序为：Brand Philosophy → Brand Language V0.3 → Product Language V0.3 → World Building → Ecommerce Language。企划、电商与视觉任务都必须先经过这条语法链。

## Modification Rules | 修改规则

1. 不得违反 Brand Principle。“世界，在余光里发生。”是行为原则，不能为了短期商业普适性删除世界观属性。
2. 长期原则与短期企划分离。Brand Language 长期稳定；Campaign Language 可阶段性变化，不得回写污染品牌核心。
3. 产品事实优先。任何产品描述遵循“事实 > 感受 > 情绪包装”，不得为了品牌表达改写真实产品属性。
4. AI 可以提供方案、优化表达、发现冲突与建议结构；AI 不直接决定品牌方向、核心价值观、长期战略、企划状态或人工决策。
5. 修改前必须查看引用与版本。原则变化升 Major，规则优化升 Minor；单次项目只进入 Campaign Layer，不进入核心模块。

## Facts, Proposals and Decisions | 信息边界

- Markdown / JSON 是品牌事实与规则来源；SQLite 仅用于索引、关系、审批、哈希和运行记录。
- AI 输出默认是建议，不是事实或决策。
- P3 Campaign Profile 是企划事实，只读投影到品牌界面，不通过 Core Proposal 修改。
- \`Brand Language V0.3.md\` 与 \`Product Language V0.3.md\` 是当前语法层的正式原文；旧 V1 语言系统和产品原则作为兼容性事实与补充规则继续保留。
<!-- BOS_ARCHITECTURE_V1_END -->`

export const BRAND_OS_ARCHITECTURE_MODEL_RULES_BLOCK = `<!-- BOS_ARCHITECTURE_V1_MODEL_RULES_START -->
## Architecture V1 权限边界

- 每次任务先执行 README 启动协议，再按 context manifest 路由读取上下文。
- 冲突时按 Brand Principle → Brand Identity → Brand Language → Product System → World Building → Campaign → Ecommerce 的治理顺序显式报告，不悄悄融合。
- 产品事实不得被世界观、情绪或转化文案改写。
- 只能生成建议、草案或 Core Proposal；不得自动改变核心、状态或决策记录。
<!-- BOS_ARCHITECTURE_V1_MODEL_RULES_END -->`

export const BRAND_OS_ARCHITECTURE_V1_FILES: Record<string, string> = {
  '00_Brand_Principle/Brand Philosophy V1.0.md': `# Brand Philosophy V1.0 | 品牌原则

> Architecture V1 / P1 长期原则

## 品牌主张必须实践

> 品牌主张的东西，品牌自己先做到。

如果余光里说“世界，在余光里发生。”，那么余光里必须通过产品体验、视觉世界、角色、故事与企划让这个世界真实存在，而不是只停留在广告语。

## 市场需要解决方式，而不是观点

品牌不要求消费者先接受理念。理念必须转化为可感知、可使用、可验证的产品、服务与体验。

## 产品可以普适，品牌不必普世

余光里不追求成为无文化属性的大众品牌。年轻属性、泛二次元表达、世界观、角色与故事需要被保留；但真实产品必须对目标用户可用、可理解、可验证。

## 克制原则

> 克制不是少说，而是不多说。

克制的目标是减少信息噪音，不是减少必要信息。这包括语言克制、信息克制、判断克制与情绪克制。

## 主权与边界原则

> 让可能发生，不意味着接受所有可能。

余光里寻找、保护并实现值得发生的可能。时间、金钱、注意力与品牌认知都有限，因此创造必然包含选择和拒绝。

余光里明确拒绝：

- 不符合品牌价值的产品；
- 不符合审美方向的设计；
- 不符合长期定位的机会；
- 会稀释品牌精神的内容。

拒绝不是为了封闭，而是为了使品牌保持形状。判断的最后一道问题是：**“这很好，但它是余光里吗？”**

## 多人输入，一人负责

> Many Inputs, One Decision Owner.

设计师、专业人员、用户、数据、供应链与 AI 都可以提供信息、提出异议并挑战假设；事实层必须接受成本、材料、数据和用户反馈的现实验证；方法层可以授权给专业人员。

品牌方向不能外包。余光里是什么、不是什么，什么值得坚持，什么即使赚钱也拒绝，什么即使暂时没有收益也值得投入，由品牌创始人作为最终责任主体决定。

这里的主权不是控制他人，也不是假定自己永远正确，而是保持权责一致：**我决定，我承担，我修正，我继续。**

## 坚定，而非残酷

余光里尊重专业、欢迎反对、承认错误并持续修正；同时不因害怕冲突而降低标准。对不属于余光里的方案，应明确说“不”、要求重做，或停止投入。

## 决策分层

| 层次 | 原则 | 权限边界 |
|---|---|---|
| 事实 | 必须接受现实验证 | 成本、材料、数据、用户反馈不得被立场改写 |
| 方法 | 可以授权 | 专业人员在明确目标与边界内拥有领域判断 |
| 方向 | 不可外包 | 创始人拥有最终决定权，并承担结果与修正责任 |

> 本节由创始人于 2026-08-17 明确确认，提炼自《夜谈｜主权、拒绝与权力意志》；它是品牌治理原则，不替代具体产品证据、专业判断或复盘机制。

## 引用

- 身份事实：[../00_BRAND_CORE/brand_identity.md](../00_BRAND_CORE/brand_identity.md)
- 原品牌哲学：[../00_BRAND_CORE/brand_philosophy.md](../00_BRAND_CORE/brand_philosophy.md)
- 产品原则：[../00_BRAND_CORE/product_principles.md](../00_BRAND_CORE/product_principles.md)
- 品牌红线：[../00_BRAND_CORE/brand_redlines.md](../00_BRAND_CORE/brand_redlines.md)
`,
  '01_Brand_Identity/README.md': `# 01 Brand Identity | 品牌身份入口

本模块回答“余光里是谁”。为避免复制两套品牌事实，当前只建立引用入口：

- 品牌身份：[../00_BRAND_CORE/brand_identity.md](../00_BRAND_CORE/brand_identity.md)
- 品牌哲学：[../00_BRAND_CORE/brand_philosophy.md](../00_BRAND_CORE/brand_philosophy.md)
- 品牌红线：[../00_BRAND_CORE/brand_redlines.md](../00_BRAND_CORE/brand_redlines.md)
- Logo、字体与品牌色：[../00_BRAND_CORE/visual_expression/02_brand_identity](../00_BRAND_CORE/visual_expression/02_brand_identity)

本模块属于 P1 长期事实。企划色彩、情绪与视觉母题不得回写到此处。
`,
  '02_Visual_System/README.md': `# 02 Visual System | 视觉系统入口

本模块回答“余光里如何被视觉识别”。当前规范与运行能力继续由既有系统承载：

- 视觉与表达层：[../00_BRAND_CORE/visual_expression/README.md](../00_BRAND_CORE/visual_expression/README.md)
- Logo / Typography / Color：[../00_BRAND_CORE/visual_expression/02_brand_identity](../00_BRAND_CORE/visual_expression/02_brand_identity)
- Visual OS 资产、模板、版本与归档：由现有 VOS 模块与 Hub 存储承载，不新建第二套资产库。
- 企划可变视觉：[../00_BRAND_CORE/visual_expression/03_campaign_system/campaign_visual_system_v1.md](../00_BRAND_CORE/visual_expression/03_campaign_system/campaign_visual_system_v1.md)

品牌视觉规范是 P1；具体 Campaign Profile 是 P3，只能引用，不得提升为品牌核心事实。
`,
  '03_Brand_Language/README.md': `# 03 Brand Language | 品牌语言入口

本模块回答“我们是谁，以及余光里如何长期表达”。

## 当前正式语法

- [Brand Language V0.3](./Brand%20Language%20V0.3.md)

## 兼容性来源

- [Brand Language System V1](../00_BRAND_CORE/visual_expression/01_brand_core/brand_language_system_v1.md)
- [Culture Language](../00_BRAND_CORE/culture_language.md)

Brand Language 为长期稳定层；Campaign Language 可变，但不得反向覆盖本层。
`,
  '03_Brand_Language/Brand Language V0.3.md': `# 余光里 Brand Language V0.3

## 1. 品牌语言的任务

品牌语言是余光里长期稳定的语言底座。

它不负责追逐热点，不负责承担一次企划的全部情绪，也不为每一张海报制造新的“金句”。

它长期回答：

- 余光里怎么看“看见”
- 余光里怎么看眼镜与人的关系
- 余光里怎么看人与世界的关系
- 余光里以什么姿态和人说话

Logo、Slogan、视觉规范与品牌语言共同构成长期品牌资产。

品牌语言的目标不是让每句话都显得像广告，而是让余光里无论在哪里开口，都像同一个人。

---

# 2. 核心原则

## 克制不是少说，而是不多说

余光里的克制，不以减少信息为目标，而以减少信息噪音为目标。

> 该说的说清楚，不该说的不添。

一段话可以有很多信息，但不应该有很多无意义的形容、重复判断和情绪放大。

因此，余光里的克制包含四层：

## 语言克制

一个词能说清，不叠三个近义形容词。

## 信息克制

一段话优先解决一个问题，不把品牌、产品、服务、情绪和促销全部揉在一起。

## 判断克制

描述事实、选择与感受，不替使用者宣布他是谁、应该成为什么样的人。

## 情绪克制

允许情绪存在，但不主动把日常经验放大成宏大命题。

---

# 3. 长期语言判断

## 看见不只是清晰

眼镜首先解决真实视觉问题。

但“看见”也意味着：

- 注意
- 察觉
- 发现
- 重新认识

余光里既关注眼前，也关注视线之外。

## 每个人看见的世界本来就不完全一样

余光里不把不同包装成反叛。

不同不需要被证明。

每个人都有自己的兴趣、审美和观看方式。

## 日常比宏大更重要

余光里的世界首先来自现实：

- 街道
- 学校
- 房间
- 窗户
- 黄昏
- 城市

幻想建立在真实生活之上。

## 眼镜首先是一副认真做好的眼镜

余光里不神化眼镜。

它首先应该是一件被认真制作的产品，然后才可能成为：

- 习惯
- 审美
- 表达

## 不替别人解释他看见了什么

余光里提供入口。

不规定答案。

比起：

“你应该看到什么。”

更愿意说：

“可以再看一眼。”

---

# 4. 品牌语气

## 简单

使用自然语言。

不为了高级感故意复杂化。

## 清楚

克制不等于模糊。

事实需要说明时，就说明完整。

## 平视

不教育消费者。

少用：

- 你应该
- 你必须
- 真正的年轻人

## 留白

不解释所有东西。

给使用者留下自己的理解空间。

## 偏半步

先自然，再偏离日常一点。

偏移来自：

- 视角
- 停顿
- 意象

而不是故作玄虚。

## 安静，但不软弱

不用夸张承诺制造力量。

需要明确时明确。

---

# 5. 语义母题

## 看见

- 看见
- 察觉
- 发现
- 清晰
- 模糊
- 再看一次

## 视线

- 余光
- 眼前
- 远处
- 视野
- 视线之外

## 自己

- 自己
- 喜欢
- 选择
- 保留
- 属于自己的

## 日常

- 街道
- 学校
- 房间
- 黄昏
- 城市

## 时间

- 此刻
- 以后
- 重新
- 路上
- 下一次

注意：

不要机械堆叠：

“余光、看见、世界、自己”。

---

# 6. 语言音量

品牌语言长期保持低到中等音量。

不同位置使用不同表达强度。

## 低音量

适合：

- 官网
- 包装
- 品牌卡片
- 空间

## 中等音量

适合：

- 首页
- 社媒
- 长期传播

## 高音量

属于：

- Shelf Language
- Conversion Language
- Campaign Language

品牌语言本身不改变性格。

---

# 7. 品牌母句

- 有些东西，要多看一眼。
- 留一点地方给自己。
- 不用和所有人看见同样的东西。
- 有些东西，藏在余光里。
- 眼前之外，还有一点别的。
- 看清一点，也看远一点。

---

# 8. 使用边界

适用于：

- 官网
- 包装
- 空间
- 社媒固定栏目
- 品牌资产

不负责：

- 单次企划全部情绪
- SKU 产品说明
- 搜索页面竞争
- 促销成交

---

# 9. 禁区

避免：

- 重新定义
- 颠覆传统
- 拒绝平庸
- 精英之选
- 尊贵地位
- 彰显非凡品位
- 无限可能

余光里的原则：

> 克制不是少说，而是不多说。

> 说清楚，减少噪音。
`,
  '04_Product_System/README.md': `# 04 Product System | 产品系统入口

本模块回答“产品为什么这样”。

## 当前正式语法

- [Product Language V0.3](./Product%20Language%20V0.3.md)

## 兼容性事实源

- [Product Principles](../00_BRAND_CORE/product_principles.md)
- [Product System](../02_PRODUCTS/product_system.md)
- [完整产品定义卡](../02_PRODUCTS/product_definition_template.md)
- 已批准产品事实依然保存于 \`02_PRODUCTS/products\`，不在本模块复制。

产品表达的优先级是：事实 > 感受 > 情绪包装。世界观与商业语言只能解释真实产品，不能修改产品属性。
`,
  '04_Product_System/Product Language V0.3.md': `# 余光里 Product Language V0.3

# 1. 产品语言任务

产品语言负责：

> 把一副眼镜说明白。

它回答：

- 它是什么
- 为什么这样做
- 对佩戴有什么影响
- 适合什么场景
- 依据在哪里

产品语言不负责：

- 制造品牌哲学
- 堆叠广告词
- 用夸张话术完成成交

核心原则：

> 克制不是减少信息，而是减少信息噪音。

> 把设计说明白，把体验翻译出来，把判断留给用户。

---

# 2. 五段产品描述

结构：

产品事实  
↓  
用户感受  
↓  
使用场景  
↓  
设计理由  
↓  
参数 / 证明

五段不是固定页面。

而是一套信息检查结构。

---

# 3. 产品事实

回答：

> 它是什么。

优先描述：

- 轮廓
- 材料
- 重量
- 结构
- 参数

例如：

错误：

> 高级百搭轻奢设计。

正确：

> 偏窄的圆方框。

> 镜腿使用 β 钛。

> 镜架重量约 8.4g。

事实优先于判断。

---

# 4. 用户感受

回答：

> 所以呢。

将事实翻译成体验。

例如：

β 钛镜腿。

↓

保留一定弹性。

↓

摘戴时拥有更多余量。

感受必须来源于事实。

---

# 5. 使用场景

回答：

> 什么时候更合适。

关注：

- 上课
- 通勤
- 工作
- 阅读
- 长时间佩戴
- 拍照
- 室内外切换

场景用于帮助判断。

不制造焦虑。

---

# 6. 设计理由

回答：

> 为什么这样做。

值得解释的设计才解释。

例如：

> 我们没有继续削薄镜圈，因为希望保留板材的层次感。

不要把所有结构包装成设计哲学。

---

# 7. 参数与证明

回答：

> 凭什么这么说。

证明包括：

- 数据
- 材料
- 结构
- 微距
- 检测
- 供应商参数
- 合理比较

参数保持冷静。

不要文学化。

---

# 8. 专业语言翻译原则

核心：

> 专业负责准确，语言负责理解。

专业术语不能单独出现。

结构：

专业词汇

↓

它是什么意思

↓

对用户有什么影响

例如：

β 钛镜腿：

一种具有弹性的钛合金材料。

意味着镜腿拥有更多弯曲余量。

---

# 9. 产品表达原则

## 信息可以多，噪音必须少

详情页可以很长。

但每条信息必须有位置。

## 一个区域解决一个问题

不要混合：

- 产品
- 镜片
- 售后
- 服务

## 一个卖点只说一次

不要重复：

- 轻盈
- 无感
- 极致轻量

## 能用证据说，就少用形容词

不要：

> 匠心工艺。

应该：

> 桩头、鼻托、镜腿连接处微距展示。

---

# 10. 产品语言语气

像人在试戴。

不是广告词。

优先：

- 有点圆，但不是很圆。
- 正面比较轻。
- 黑色轮廓更明显。

避免：

- 尊贵
- 精英
- 彰显品位
- 职场成功秘诀

不替用户定义人格。

---

# 11. 产品描述维度

## 轮廓

圆、方、圆方、多边、宽、窄、厚、薄。

## 正侧面

框缘、转角、镜腿、比例。

## 佩戴

重量、压力、稳定、贴合。

## 材料

板材、金属、钛、纹理、光泽。

## 光学

折射率、阿贝数、透射率、镀膜。

## 场景

真实生活环境。

## 视觉强度

安静、轻、有一点存在感。

---

# 12. 产品语言与电商边界

Product Language：

负责说明产品。

Shelf Language：

负责让用户点击。

Conversion Language：

负责推动购买。

Evidence Layer：

负责建立信任。

同一个事实可以有不同语言音量。

但不能脱离事实。

---

# 13. 最终目标

合格的余光里产品表达：

知道：

它是什么。

为什么这样设计。

有什么影响。

适合什么场景。

依据在哪里。

最终追求：

> 信息完整，表达安静。

> 事实清楚，判断克制。
`,
  '05_World_Building/World Building Principle V1.0.md': `# World Building Principle V1.0 | 世界观原则

## 世界，在余光里发生

这不是一句孤立的广告语，而是品牌行为原则。

## 世界观不是背景故事

世界观不是“我们有一个设定”，而是用户在体验过程中真实感到：现实之外，还有另一层世界。

## 泛二次元定位

余光里不是“眼镜 + 动漫包装”，而是：

> 现实产品 + 幻想表达方式 + 持续生长的世界

## 世界观进入产品

现实眼镜 → 佩戴行为 → 视野变化 → 世界出现 → 回到产品。

这条链路必须以真实的产品与体验开始，也必须回到可验证的产品。

## 原则

- 事实不幻想。
- 世界观不退缩。
- 产品：真实。
- 品牌：大胆。

## 引用

- [Brand Philosophy V1.0](../00_Brand_Principle/Brand%20Philosophy%20V1.0.md)
- [Reality Fantasy Balance V1.0](./Reality%20Fantasy%20Balance%20V1.0.md)
- [Brand Language](../03_Brand_Language/README.md)
- [Product System](../04_Product_System/README.md)
`,
  '05_World_Building/Reality Fantasy Balance V1.0.md': `# Reality Fantasy Balance V1.0 | 现实与幻想平衡

## 双层结构

| 层级 | 必须保持 | 禁止 |
| --- | --- | --- |
| 产品事实层 | 材料、尺寸、重量、结构、镜片、适配、服务与检测可核验 | 虚构参数、修改属性、用角色替代专业结论 |
| 品牌世界层 | 角色、故事、视觉母题与情绪可大胆生长 | 为了普适性删除世界观，或把世界观当作产品证据 |

## 翻译原则

1. 先写真实产品事实。
2. 再说明这些事实带来的使用感受。
3. 最后才用世界观、角色或情绪表达扩展意义。
4. 任何幻想表达都不得反向成为产品事实的“证明”。

## 角色边界

角色可以是世界观入口、体验者和视觉翻译器；不可成为虚构的验光专家、医疗权威或产品检测证据。
`,
  '06_Campaign_System/README.md': `# 06 Campaign System | 企划系统入口

本模块回答“这一次讲什么，以及如何执行”。

- 通用视觉框架：[../00_BRAND_CORE/visual_expression/03_campaign_system/campaign_visual_system_v1.md](../00_BRAND_CORE/visual_expression/03_campaign_system/campaign_visual_system_v1.md)
- 已批准活动企划：\`../03_CAMPAIGNS/active\`
- 企划状态与关系 ID 由现有 Campaign Center 管理，Dashboard / Execution Progress 只读投影。
- 企划语言可变，但必须继承 Brand Principle、Brand Language、产品事实和当前 Campaign Profile。

单次项目必须留在 P3 Campaign Layer，不得进入 P1 核心模块。AI 不允许自主改变企划状态。
`,
  '07_Ecommerce_System/Language Architecture V1.0.md': `# Language Architecture V1.0 | 电商语言架构

## 语言层级

Brand Language → Campaign Language → Product Language → Shelf Language → Conversion Language → Evidence Layer → Information Layer。

| 层级 | 回答的问题 | 边界 |
| --- | --- | --- |
| Brand Language | 我们是谁 | 长期稳定，不被单次转化需求改写 |
| Campaign Language | 这一次讲什么 | 阶段性可变，不上升为 Brand Core |
| Product Language | 这个产品为什么这样 | 必须由真实产品定义推导 |
| Shelf Language | 为什么用户在列表中点击 | 不用误导、虚假稀缺或不实参数换取点击 |
| Conversion Language | 为什么继续看、为什么购买 | 将选择成本降低，不取代专业适配 |
| Evidence Layer | 为什么相信 | 只使用可追溯数据、材料、微距、检测与可比对证据 |
| Information Layer | 用户完成选择需要知道什么 | 信息完整、层级清晰，不隐藏影响判断的品牌事实 |

## 生产依赖

[Brand Principle](../00_Brand_Principle/Brand%20Philosophy%20V1.0.md) → [Brand Language](../03_Brand_Language/README.md) → [Product System](../04_Product_System/README.md) → Ecommerce Language → [Campaign Execution](../06_Campaign_System/README.md)。
`,
  '07_Ecommerce_System/Shelf Language V1.0.md': `# Shelf Language V1.0 | 货架语言

## 任务

让用户在列表或首屏中快速理解：这是什么、为谁、在什么场景下有意义，以及值得点击的真实差异。

## 最小结构

1. 产品身份：系列 / 版本 / 核心场景。
2. 可感知差异：轮廓、上脸、重量、材料或适配方向中已验证的关键点。
3. 点击理由：与用户当前场景相关的一个主理由，不堆叠所有卖点。
4. 必要识别：真实产品图、价格或套餐边界、关键规格入口。

## 禁止

- 不把企划口号当作产品差异证据。
- 不把角色、贴纸或动漫包装当作产品本身。
- 不用未验证的“超轻”“专业”“最适合”等结论性词语。
`,
  '07_Ecommerce_System/Conversion Language V1.0.md': `# Conversion Language V1.0 | 转化语言

## 任务

转化语言的任务是帮助用户继续理解并完成选择，不是用压力或信息不对称强迫购买。

## 顺序

1. 确认用户问题与场景。
2. 给出产品选择与设计理由。
3. 展示材料、结构、重量、尺寸、上脸与使用证据。
4. 说明镜片、验配、服务、价格与不适用边界。
5. 再使用品牌与世界观表达扩展情绪意义。
6. 给出清晰且可逆的下一步：了解规格、选择版本、预约、试戴或购买。

## 边界

- 不隐藏高度数、散光、渐进、特殊适配或其他需要专业服务的情况。
- 不使用虚假稀缺、虚假倒计时、不可验证对比或模糊价格套路。
- 角色可以辅助选择，不取代验光、试戴、调校与专业结论。
`,
  '07_Ecommerce_System/Evidence Layer V1.0.md': `# Evidence Layer V1.0 | 证据层

## 任务

证据层回答“为什么相信”。只有可追溯、可理解、与具体主张相关的资料才能成为证据。

## 证据类型

- 数据：重量、尺寸、参数、测试结果与明确口径。
- 材料：材质、来源、工艺与可识别细节。
- 微距：连接、镜腿、铰链、表面处理、镜片与装配细节。
- 检测：明确的检测项目、方法、条件、日期与结果。
- 对比：只在同平台、同周期、同口径、同样本门槛下比较，并显示差异边界。

## 证据级别

1. 已核验事实：可直接支撑对应主张。
2. 有来源但未复核：标注来源与待验证状态，不得写成确定结论。
3. 合理推测：明确标为推测，不得与产品事实混写。
4. 未知：留空或标记待确认，不为了页面完整而编造。
`,
  '07_Ecommerce_System/Product Page Architecture V1.0.md': `# Product Page Architecture V1.0 | 商品详情页架构

## 核心原则

标准产品页可以由 14–16 个页面单元组成，但页面数量不是验收目标，信息顺序才是。对于不适用的单元应删除或合并，不得用虚构内容凑页数。

## 标准信息顺序

1. 产品主视觉
2. 产品轮廓
3. 上脸效果
4. 设计理由
5. 材料
6. 结构细节
7. 重量与佩戴
8. 微距证据
9. 使用场景
10. 颜色与纹理
11. 尺寸
12. 参数
13. 镜片方案
14. 品牌表达
15. 服务与购买信息

## 生成门槛

- 每一单元必须能追溯到产品事实、证据、Campaign 或品牌规范。
- 材料、重量、尺寸、参数、镜片、价格、服务与对比数据未确认时，必须显示“待确认”，不得由 AI 补全。
- 品牌表达位于产品理由与证据之后，不用世界观遮蔽产品信息。
- 高度数、散光、渐进或特殊适配必须引导专业服务。
`
}

export const BRAND_OS_ARCHITECTURE_CONTRACT = JSON.stringify({
  brand: '余光里',
  architecture_version: BRAND_OS_ARCHITECTURE_VERSION,
  system_version: '0.3.0',
  updated_at: architectureUpdatedAt,
  routing_source: 'AI/context_manifest.json',
  read_order: [
    '00_Brand_Principle', '01_Brand_Identity', '02_Visual_System', '03_Brand_Language',
    '04_Product_System', '05_World_Building', '06_Campaign_System', '07_Ecommerce_System'
  ],
  required_files: [
    'README.md',
    '00_Brand_Principle/Brand Philosophy V1.0.md',
    '01_Brand_Identity/README.md',
    '02_Visual_System/README.md',
    '03_Brand_Language/README.md',
    '03_Brand_Language/Brand Language V0.3.md',
    '04_Product_System/README.md',
    '04_Product_System/Product Language V0.3.md',
    '05_World_Building/World Building Principle V1.0.md',
    '05_World_Building/Reality Fantasy Balance V1.0.md',
    '06_Campaign_System/README.md',
    '07_Ecommerce_System/Language Architecture V1.0.md',
    '07_Ecommerce_System/Shelf Language V1.0.md',
    '07_Ecommerce_System/Conversion Language V1.0.md',
    '07_Ecommerce_System/Evidence Layer V1.0.md',
    '07_Ecommerce_System/Product Page Architecture V1.0.md',
    'AI/context_manifest.json', 'AI/model_rules.md'
  ],
  canonical_sources: {
    brand_identity: '00_BRAND_CORE/brand_identity.md',
    visual_system: '00_BRAND_CORE/visual_expression/README.md',
    brand_language: '03_Brand_Language/Brand Language V0.3.md',
    brand_language_legacy: '00_BRAND_CORE/visual_expression/01_brand_core/brand_language_system_v1.md',
    product_language: '04_Product_System/Product Language V0.3.md',
    product_principles_current: '00_BRAND_CORE/product_principles.md',
    product_system_current: '02_PRODUCTS/product_system.md',
    campaign_records: '03_CAMPAIGNS',
    visual_assets: 'VOS and Hub storage'
  },
  source_imports: [
    { target: '03_Brand_Language/Brand Language V0.3.md', status: 'provided_by_user', imported_at: architectureUpdatedAt },
    { target: '04_Product_System/Product Language V0.3.md', status: 'provided_by_user', imported_at: architectureUpdatedAt }
  ],
  relations: [
    { from: '00_Brand_Principle/Brand Philosophy V1.0.md', to: '03_Brand_Language/README.md', type: 'governs' },
    { from: '03_Brand_Language/README.md', to: '04_Product_System/README.md', type: 'constrains_expression' },
    { from: '04_Product_System/README.md', to: '07_Ecommerce_System/Language Architecture V1.0.md', type: 'provides_facts' },
    { from: '07_Ecommerce_System/Language Architecture V1.0.md', to: '06_Campaign_System/README.md', type: 'guides_execution' }
  ],
  invariants: [
    'brand_principle_cannot_be_overridden_by_campaign',
    'campaign_language_cannot_write_back_to_brand_core',
    'product_facts_precede_feeling_and_emotional_packaging',
    'ai_cannot_change_core_status_or_decisions_without_human_approval',
    'p3_campaign_profiles_are_read_only_core_projections',
    'markdown_json_are_facts_and_sqlite_is_index_relations_approval_infrastructure'
  ],
  version_policy: {
    new_files: '1.0',
    principle_change: 'major',
    rule_refinement: 'minor',
    single_project: 'campaign_layer_only'
  }
}, null, 2)
