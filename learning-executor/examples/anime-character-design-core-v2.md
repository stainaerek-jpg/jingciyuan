---
schema_version: "2.0"
execution_mode: capability_guided
package_id: package-anime-character-design-core-v2
course_id: anime-character-design-core-v2
version: 2.0.0
name: 二次元人物设计核心能力课程 V2
description: 从角色识读、人物表达、视觉转译到原创角色方案，建立独立设计二次元人物所需的核心能力。
purpose: 能够分析成熟二次元角色，并独立输出一个人格清楚、视觉统一、具有辨识度的原创角色方案。
start_date: 2026-08-03
expected_end_date: 2026-09-01
priority: high
color: "#7656A8"
domain:
  id: domain-anime-character-design
  name: 二次元人物设计
  description: 角色视觉识读、人物表达、视觉转译与原创角色整合。
weekly_cycles: 14
rotation_weight: 2
preferred_days: [monday, tuesday, wednesday, thursday, friday, saturday, sunday]
daily_cycle_limit: 2
minimum_cycles_per_week: 14
maximum_cycles_per_week: 14
review_intervals: [1, 3, 7, 14, 30]
tags: [镜次元, 人物设计, V2能力课程]
course_extensions:
  daily_learning_minutes: 60
  cycle_minutes: 25
  cycles_per_day: 2
  estimated_core_cycles: 50
  estimated_review_cycles: 10
  estimated_total_cycles: 60
  estimated_total_minutes: 1500
  estimated_total_hours: 25
  estimated_learning_days: 30
  estimated_calendar_duration:
    daily_learning: 30天
    five_days_per_week: 约6周
  remediation_estimate:
    minimum_extra_cycles: 0
    maximum_extra_cycles: 12
    possible_extra_days: 0至6天
  scope_included:
    - 角色视觉记忆点识别
    - 轮廓、比例、配色和服装语言分析
    - 人物身份、状态、欲望和矛盾表达
    - 人格向视觉形态的转译
    - 原创角色概念发散
    - 角色档案整理
    - 角色一致性验证
  scope_excluded:
    - 系统人体绘画
    - 专业透视与解剖
    - 高完成度商业插画
    - 游戏原画生产流程
    - 3D 建模
    - 动画制作
    - 长篇故事结构
    - 完整品牌商业化验证
  progress_mode: capability_weighted
  total_capability_weight: 19
  source_consistency_note: 原稿完成标准写为12项原子能力且总权重写为18，但能力地图实际定义14项、逐项权重合计19；可执行结构按能力地图识别，原始措辞保留在文末。
---

# Course: 二次元人物设计核心能力课程 V2

课程只解决一个具体问题：如何从零开始，设计一个别人能够看懂、记住，并且能够继续用于绘制、叙事和品牌表达的二次元人物。

## Capability Group [visual-reading]: 阶段 A：角色视觉识读

- description: 能够从角色外观中识别设计者做出的主要选择，而不是只说“好看”或“不好看”。阶段核心周期10，计划复习周期2，预计学习时间5小时。

### Atomic Capability [cap-A1]: 能够识别角色最主要的视觉记忆点

- description: 区分主要视觉记忆点与普通装饰细节，并控制角色视觉信息数量。
- use_context: 判断角色是否容易被记住；分析成熟角色为什么具有辨识度；设计原创角色时控制视觉信息数量。
- pass_criteria: [能够区分主要记忆点和装饰细节, 能够为三个角色各指出一到三个核心视觉锚点, 能够解释删除哪些元素后角色仍然可以被识别]
- weight: 1
- prerequisites: []

#### Learning Unit [A1-U1]: 视觉记忆点识别

- objective: 从成熟角色和陌生角色中提取一到三个主要视觉锚点。
- context: 成熟二次元角色案例的快速识别与原创角色信息控制。
- required_knowledge: [大轮廓, 发型, 主色, 标志物, 特殊面部特征, 固定动作, 强烈的形状组合, 记忆点不是细节越多越好]
- pass_criteria: [区分主要记忆点和装饰细节, 为三个角色各指出一到三个核心视觉锚点, 解释删除元素后是否仍可识别]
- review_intervals: [1, 3, 7, 14, 30]
- extensions: { source_remediation_unit_id: A1-RM, remediation_instruction: 只观察角色黑白剪影和纯色块，不分析服装细节，重新完成三个案例 }

##### Learning Session [A1-S1]: 区分视觉记忆点与普通细节

- objective: 区分视觉记忆点与普通细节。
- session_type: understanding
- duration_minutes: 25
- material: { type: case_set, references: [CASE-01, CASE-02, CASE-06] }
- instructions: [分别写出三个最先被注意到的元素, 对照案例说明, 删除不能影响识别的细节]
- output_requirement: { type: short_response, required: true, prompt: 提交三个案例的视觉记忆点判断 }
- sequence: 1
- next_session_id: A1-S2
- is_required: true
- is_validation: false

##### Learning Session [A1-S2]: 判断删除信息后能否认出角色

- objective: 判断什么信息被删除后仍能认出角色。
- session_type: recognition
- duration_minutes: 25
- material: { type: case_set, references: [CASE-03, CASE-07, CASE-11] }
- instructions: [分别只保留三个信息, 检查是否包含轮廓主色或核心符号]
- output_requirement: { type: short_response, required: true, prompt: 提交三个案例各自保留的信息 }
- sequence: 2
- next_session_id: A1-S3
- is_required: true
- is_validation: false

##### Learning Session [A1-S3]: 在陌生角色中快速提取记忆点

- objective: 在陌生角色中快速提取主要视觉记忆点。
- session_type: validation
- duration_minutes: 25
- material: { type: case_set, references: [CASE-08, CASE-09, CASE-13] }
- instructions: [每个案例限时60秒写出视觉锚点, 检查三个案例中至少两个能指出主要记忆点]
- output_requirement: { type: short_response, required: true, prompt: 提交三个案例的视觉锚点 }
- sequence: 3
- next_session_id: A2-S1
- is_required: true
- is_validation: true

```feedback
id: FB-A1
mode: checklist
criteria: [能够区分主要记忆点和装饰细节, 三个案例中至少两个指出主要视觉记忆点, 能够解释删除哪些元素后仍可识别]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

### Atomic Capability [cap-A2]: 能够分析角色轮廓、比例和大形结构

- description: 从剪影中提取角色的大形结构，并说明比例、重心和线条倾向的表达作用。
- use_context: 对成熟角色做剪影辨识、比例比较和大形结构分析。
- pass_criteria: [能够从剪影中提取角色的大形结构, 能够说明比例如何影响年龄感和性格感, 能够指出角色的重心外扩区域和主要线条倾向]
- weight: 1
- prerequisites: [cap-A1]

#### Learning Unit [A2-U1]: 轮廓、比例和大形结构分析

- objective: 独立提取角色的比例、重心与主要轮廓方向。
- context: 剪影辨识、头身比例与性格暗示分析。
- required_knowledge: [头部与身体比例, 上宽下窄或上窄下宽, 发型形成的外轮廓, 服装外扩程度, 四肢的视觉长度, 重心位置, 直线曲线和尖角的比例]
- pass_criteria: [从剪影提取大形结构, 说明比例对年龄感和性格感的影响, 指出重心外扩区域和主要线条倾向]
- review_intervals: [1, 3, 7, 14, 30]

##### Learning Session [A2-S1]: 理解剪影辨识

- objective: 理解什么是剪影辨识。
- session_type: understanding
- duration_minutes: 25
- material: { type: case_set, references: [CASE-01, CASE-02, CASE-12] }
- instructions: [将案例转为纯黑轮廓观察, 检查不看颜色时是否仍能识别]
- output_requirement: { type: short_response, required: true, prompt: 提交剪影辨识判断 }
- sequence: 1
- next_session_id: A2-S2
- is_required: true
- is_validation: false

##### Learning Session [A2-S2]: 分析头身比例与人物气质

- objective: 分析头身比例与人物气质的关系。
- session_type: analysis
- duration_minutes: 25
- material: { type: case_set, references: [CASE-07, CASE-08, CASE-15] }
- instructions: [比较三个案例的比例差异, 用幼态轻盈稳重中性等词说明作用]
- output_requirement: { type: short_response, required: true, prompt: 提交比例差异分析 }
- sequence: 2
- next_session_id: A2-S3
- is_required: true
- is_validation: false

##### Learning Session [A2-S3]: 比较大形方向的性格暗示

- objective: 比较大形方向如何产生性格暗示。
- session_type: comparison
- duration_minutes: 25
- material: { type: case_set, references: [CASE-05, CASE-09, CASE-13] }
- instructions: [比较直线与曲线使用, 检查判断是否与角色行为一致]
- output_requirement: { type: short_response, required: true, prompt: 提交大形方向比较 }
- sequence: 3
- next_session_id: R01
- is_required: true
- is_validation: false

##### Learning Session [R01]: A1视觉记忆点复习

- objective: 不看旧答案重新分析三个案例的视觉记忆点。
- session_type: review
- duration_minutes: 25
- material: { type: review_set, reference: A1 }
- instructions: [不看旧答案重新分析三个案例, 对照原结果检查判断一致性]
- output_requirement: { type: short_response, required: true, prompt: 提交三个案例的重新分析 }
- sequence: 4
- next_session_id: A2-S4
- is_required: true
- is_validation: false

##### Learning Session [A2-S4]: 独立提取角色大形结构

- objective: 独立提取一个角色的大形结构。
- session_type: validation
- duration_minutes: 25
- material: { type: case_set, references: [CASE-10] }
- instructions: [制作一份轮廓分析或画三个简化黑块, 至少指出比例重心和主要轮廓方向]
- output_requirement: { type: project_evidence, required: true, prompt: 提交轮廓分析或三个简化黑块 }
- sequence: 5
- next_session_id: A3-S1
- is_required: true
- is_validation: true

```feedback
id: FB-A2
mode: checklist
criteria: [能够从剪影中提取大形结构, 能够说明比例对年龄感和性格感的影响, 能够指出重心外扩区域和主要线条倾向]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

### Atomic Capability [cap-A3]: 能够解释配色、材质和装饰的表达作用

- description: 区分主色、辅助色和强调色，并解释颜色、材质和装饰为什么适合人物。
- use_context: 拆解成熟角色的颜色层级、材质印象和装饰作用。
- pass_criteria: [能够区分主色辅助色和强调色, 能够解释颜色为什么适合人物, 能够说明材质与人物身份性格或世界观的关系]
- weight: 1
- prerequisites: [cap-A1]

#### Learning Unit [A3-U1]: 配色、材质和装饰语言分析

- objective: 独立完成一份角色色彩、材质和装饰语言说明。
- context: 成熟角色配色层级与身份表达分析。
- required_knowledge: [主色决定第一印象, 辅助色建立层次, 强调色吸引视线, 中性色控制信息密度, 金属表达力量纪律科技, 毛绒表达柔软亲近幼态, 皮革表达行动性危险感, 透明材质表达脆弱未来感非现实感, 旧布料表达经历贫困生活痕迹]
- pass_criteria: [区分主色辅助色和强调色, 解释颜色适配人物的原因, 说明材质与身份性格或世界观的关系]
- review_intervals: [1, 3, 7, 14, 30]

##### Learning Session [A3-S1]: 拆解颜色层级

- objective: 理解主色、辅助色和强调色。
- session_type: understanding
- duration_minutes: 25
- material: { type: case_set, references: [CASE-03, CASE-04, CASE-05] }
- instructions: [拆解三个案例的颜色层级, 不只记录颜色名称还要写颜色承担的作用]
- output_requirement: { type: short_response, required: true, prompt: 提交颜色层级拆解 }
- sequence: 1
- next_session_id: A3-S2
- is_required: true
- is_validation: false

##### Learning Session [A3-S2]: 分析材质与人物身份

- objective: 分析材质与人物身份的关系。
- session_type: analysis
- duration_minutes: 25
- material: { type: case_set, references: [CASE-02, CASE-08, CASE-12] }
- instructions: [比较三个案例的服装材质印象, 判断材质是否服务职业时代和性格]
- output_requirement: { type: short_response, required: true, prompt: 提交材质与身份分析 }
- sequence: 2
- next_session_id: A3-S3
- is_required: true
- is_validation: false

##### Learning Session [A3-S3]: 完成色彩语言说明

- objective: 独立完成一份色彩、材质和装饰语言说明。
- session_type: validation
- duration_minutes: 25
- material: { type: case_set, references: [CASE-11] }
- instructions: [分析配色材质和装饰, 至少说明一个主色作用一个强调色作用和一个材质作用]
- output_requirement: { type: long_response, required: true, prompt: 提交完整色彩语言说明 }
- sequence: 3
- next_session_id: R02
- is_required: true
- is_validation: false

##### Learning Session [R02]: 阶段A综合复习

- objective: 分析一个新角色的轮廓、配色和符号。
- session_type: review_validation
- duration_minutes: 25
- material: { type: new_case, reference: stage-A }
- instructions: [选择一个未使用的新角色, 完成轮廓配色和符号的完整视觉拆解]
- output_requirement: { type: long_response, required: true, prompt: 提交阶段A综合视觉拆解 }
- sequence: 4
- next_session_id: B1-S1
- is_required: true
- is_validation: true

```feedback
id: FB-A3
mode: checklist
criteria: [能够完成完整视觉拆解, 区分主色辅助色和强调色, 说明材质与身份性格或世界观的关系]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

## Capability Group [character-expression]: 阶段 B：人物清晰表达

- description: 能够不用大量背景故事，让别人快速理解一个人物是谁、处于什么状态、为什么会行动。阶段核心周期11，计划复习周期2，预计学习时间5小时25分钟。

### Atomic Capability [cap-B1]: 能够用一句话清楚定位人物

- description: 使用“身份或位置 + 当前状态 + 核心张力”在45字内清楚定位人物。
- use_context: 快速向陌生人、画师或AI说明一个人物方向。
- pass_criteria: [能够在45字内完成角色定位, 表达中包含身份或位置, 表达中包含当前状态, 表达中存在张力而不是纯粹性格标签]
- weight: 1
- prerequisites: []

#### Learning Unit [B1-U1]: 一句话人物定位

- objective: 在45字内用身份或位置、当前状态和核心张力定位人物。
- context: 修改模糊人物描述，并为成熟角色独立写定位。
- required_knowledge: [一句话人物定位等于身份或位置加当前状态加核心张力, 形容词堆积不等于人物定位]
- pass_criteria: [45字内完成定位, 包含身份或位置, 包含当前状态, 存在可行动的张力]
- review_intervals: [1, 3, 7, 14, 30]
- extensions: { remediation_template: 这是一个______，她现在______，但她必须面对______。 }

##### Learning Session [B1-S1]: 区分形容词堆积和人物定位

- objective: 区分形容词堆积和人物定位。
- session_type: understanding
- duration_minutes: 25
- material: { type: text, content: 五句模糊人物描述 }
- instructions: [修改五句模糊人物描述, 检查是否加入身份状态和张力]
- output_requirement: { type: short_response, required: true, prompt: 提交修改后的五句人物定位 }
- sequence: 1
- next_session_id: B1-S2
- is_required: true
- is_validation: false

##### Learning Session [B1-S2]: 使用固定结构描述成熟角色

- objective: 使用固定结构描述成熟角色。
- session_type: imitation
- duration_minutes: 25
- material: { type: case_set, references: [CASE-04, CASE-07, CASE-13] }
- instructions: [为三个案例各写一句定位, 每句不超过45字]
- output_requirement: { type: short_response, required: true, prompt: 提交三句人物定位 }
- sequence: 2
- next_session_id: B1-S3
- is_required: true
- is_validation: false

##### Learning Session [B1-S3]: 独立描述角色

- objective: 不参考模板独立描述角色。
- session_type: validation
- duration_minutes: 25
- material: { type: case_set, references: [CASE-08, CASE-09, CASE-10] }
- instructions: [为三个案例写定位, 检查至少两句能让陌生人迅速理解角色方向]
- output_requirement: { type: short_response, required: true, prompt: 提交三句独立人物定位 }
- sequence: 3
- next_session_id: B2-S1
- is_required: true
- is_validation: true

```feedback
id: FB-B1
mode: checklist
criteria: [每句不超过45字, 包含身份或位置, 包含当前状态, 存在张力而不是性格标签]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

### Atomic Capability [cap-B2]: 能够区分并组织身份、状态与核心矛盾

- description: 准确区分人物身份、当前状态和能够影响行动的核心矛盾。
- use_context: 从成熟角色提取三层信息，或为原创雏形建立人物结构。
- pass_criteria: [能够准确区分身份状态和矛盾, 矛盾不是两个性格词的拼接, 矛盾能够解释人物为什么采取行动]
- weight: 1
- prerequisites: [cap-B1]

#### Learning Unit [B2-U1]: 身份、状态与核心矛盾

- objective: 为人物建立互不重复且能够产生行动的身份、状态与矛盾结构。
- context: 信息分类、成熟角色分析和原创人物雏形。
- required_knowledge: [身份回答她是谁以及处在什么位置, 状态回答她现在正在经历什么, 矛盾回答她想做什么却被什么阻挡, 背景故事不等于当前状态, 性格标签不等于核心矛盾]
- pass_criteria: [准确区分身份状态和矛盾, 矛盾不是性格词拼接, 矛盾能够解释行动]
- review_intervals: [1, 3, 7, 14, 30]
- extensions: { remediation_prompt: 如果她什么都不做，会失去什么？ }

##### Learning Session [B2-S1]: 区分身份、性格、背景和状态

- objective: 区分身份、性格、背景和状态。
- session_type: recognition
- duration_minutes: 25
- material: { type: classification_set, count: 12 }
- instructions: [将12条人物信息放入四个分类, 对照答案修正错误分类]
- output_requirement: { type: checklist, required: true, prompt: 提交分类结果 }
- sequence: 1
- next_session_id: B2-S2
- is_required: true
- is_validation: false

##### Learning Session [B2-S2]: 从成熟角色提取三层信息

- objective: 从成熟角色提取身份、状态和矛盾。
- session_type: analysis
- duration_minutes: 25
- material: { type: case_set, references: [CASE-06, CASE-08] }
- instructions: [为每个角色分别写身份状态和矛盾, 检查三项是否重复]
- output_requirement: { type: short_response, required: true, prompt: 提交两个角色的三层信息 }
- sequence: 2
- next_session_id: B2-S3
- is_required: true
- is_validation: false

##### Learning Session [B2-S3]: 识别并修正伪矛盾

- objective: 识别并修正伪矛盾。
- session_type: correction
- duration_minutes: 25
- material: { type: text, examples: [内向但善良, 强大但孤独] }
- instructions: [修改空泛表达, 确保矛盾能够影响行动]
- output_requirement: { type: short_response, required: true, prompt: 提交修正后的矛盾表达 }
- sequence: 3
- next_session_id: R03
- is_required: true
- is_validation: false

##### Learning Session [R03]: B1与B2复习

- objective: 重写三个角色的一句话定位。
- session_type: review
- duration_minutes: 25
- material: { type: review_set, references: [B1, B2] }
- instructions: [不看旧答案重写三个角色定位, 检查身份状态和矛盾是否清楚]
- output_requirement: { type: short_response, required: true, prompt: 提交重写后的三句定位 }
- sequence: 4
- next_session_id: B2-S4
- is_required: true
- is_validation: false

##### Learning Session [B2-S4]: 为原创雏形建立三层结构

- objective: 为原创雏形建立身份、状态和矛盾三层结构。
- session_type: validation
- duration_minutes: 25
- material: { type: original_prompt, content: 自拟一个角色 }
- instructions: [填写身份状态和矛盾, 确保三项不能互相重复, 确保矛盾能够产生行动]
- output_requirement: { type: long_response, required: true, prompt: 提交原创角色的三层结构 }
- sequence: 5
- next_session_id: B3-S1
- is_required: true
- is_validation: true

```feedback
id: FB-B2
mode: checklist
criteria: [身份状态和矛盾互不重复, 矛盾不是性格词拼接, 矛盾能够产生行动]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

### Atomic Capability [cap-B3]: 能够建立欲望、恐惧与行动之间的关系

- description: 建立表面目标、深层欲望、核心恐惧、行动方式和行为代价之间的因果关系。
- use_context: 预测原创人物在不同压力和突发场景中的一致行动。
- pass_criteria: [能够区分目标和深层欲望, 恐惧能够解释回避或过度反应, 行动方式在不同场景中具有一致性, 人物行为会产生代价]
- weight: 2
- prerequisites: [cap-B2]

#### Learning Unit [B3-U1]: 人物驱动力链

- objective: 用目标、欲望、恐惧、行动和代价建立人物驱动力链。
- context: 成熟角色分析、原创人物练习和突发场景预测。
- required_knowledge: [表面目标是人物眼下想做什么, 深层欲望是人物真正想获得什么, 核心恐惧是人物最不愿面对什么, 行动方式是人物通常如何解决问题, 代价是这种行动方式会制造的问题]
- pass_criteria: [区分目标和深层欲望, 恐惧解释行为, 行动跨场景一致, 行动产生代价]
- review_intervals: [1, 3, 7, 14, 30]
- extensions: { remediation_template: 她想要______，但害怕______，所以她选择______，结果______。 }

##### Learning Session [B3-S1]: 区分表面目标和深层欲望

- objective: 区分表面目标和深层欲望。
- session_type: understanding
- duration_minutes: 25
- material: { type: case_set, references: [CASE-07, CASE-08, CASE-13] }
- instructions: [分析三个案例, 确保深层欲望不是更大的任务]
- output_requirement: { type: short_response, required: true, prompt: 提交三个案例的目标与欲望分析 }
- sequence: 1
- next_session_id: B3-S2
- is_required: true
- is_validation: false

##### Learning Session [B3-S2]: 分析恐惧如何影响行为

- objective: 分析恐惧如何影响行为。
- session_type: analysis
- duration_minutes: 25
- material: { type: character_scenarios, count: 2 }
- instructions: [分析两个角色遇到压力时会做什么, 检查行为是否来自恐惧]
- output_requirement: { type: short_response, required: true, prompt: 提交恐惧与行为分析 }
- sequence: 2
- next_session_id: B3-S3
- is_required: true
- is_validation: false

##### Learning Session [B3-S3]: 完成人物驱动力链

- objective: 为原创人物完成驱动力链。
- session_type: guided_practice
- duration_minutes: 25
- material: { type: original_prompt, count: 2 }
- instructions: [为两个原创人物填写目标欲望恐惧行动和代价, 确保五项之间存在因果关系]
- output_requirement: { type: long_response, required: true, prompt: 提交两个人物的驱动力链 }
- sequence: 3
- next_session_id: B3-S4
- is_required: true
- is_validation: false

##### Learning Session [B3-S4]: 在新场景中预测人物行动

- objective: 在新场景中预测人物行动。
- session_type: validation
- duration_minutes: 25
- material: { type: scenario_set, count: 3 }
- instructions: [给原创人物三个突发场景并写出反应, 确保三次反应来自同一驱动力]
- output_requirement: { type: long_response, required: true, prompt: 提交三个场景中的人物反应 }
- sequence: 4
- next_session_id: R04
- is_required: true
- is_validation: false

##### Learning Session [R04]: 阶段B综合复习

- objective: 为一个新人物完成驱动力链。
- session_type: review_validation
- duration_minutes: 25
- material: { type: new_character_prompt, reference: stage-B }
- instructions: [填写目标欲望恐惧行动和代价, 检查五项信息是否具有因果关系]
- output_requirement: { type: long_response, required: true, prompt: 提交新人物的驱动力链 }
- sequence: 5
- next_session_id: C1-S1
- is_required: true
- is_validation: true

```feedback
id: FB-B3
mode: checklist
criteria: [目标与深层欲望有区别, 恐惧能够解释行为, 五项信息具有因果关系, 行动会产生代价]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

## Capability Group [visual-translation]: 阶段 C：人格视觉转译

- description: 能够把人物性格、处境和行为方式转译成可见的形状、服装、符号和姿态。阶段核心周期15，计划复习周期3，预计学习时间7小时30分钟。

### Atomic Capability [cap-C1]: 能够使用形状语言表达人物倾向

- description: 把人格信息转化为大形选择，并为同一人物发展可区分的轮廓方向。
- use_context: 分析成熟角色形状语言，或为原创人物生成大形与黑白剪影。
- pass_criteria: [能够将人格信息转化为大形选择, 能够说明具体部位使用某种形状的原因, 能够为同一个人物发展三个不同轮廓方向]
- weight: 1
- prerequisites: [cap-A2, cap-B2]

#### Learning Unit [C1-U1]: 形状语言与人物倾向

- objective: 为同一人物设计三个明显不同且可解释的黑白轮廓方向。
- context: 人格关键词、大形、比例和姿态的视觉转译。
- required_knowledge: [圆形表达柔和亲近幼态包容, 方形表达稳定可靠笨重纪律, 三角形表达速度攻击危险方向性, 细长形表达优雅克制疏离, 宽大形表达力量保护压迫, 不对称形表达不稳定个性变化, 形状不是固定答案需要结合角色处境]
- pass_criteria: [人格信息转化为大形选择, 说明具体部位形状原因, 发展三个不同轮廓方向]
- review_intervals: [1, 3, 7, 14, 30]
- extensions: { remediation_instruction: 禁止加入服装细节，只用圆方三角和线条完成三个方案 }

##### Learning Session [C1-S1]: 分析形状语言与性格暗示

- objective: 分析形状语言与性格暗示。
- session_type: understanding
- duration_minutes: 25
- material: { type: case_set, references: [CASE-07, CASE-09, CASE-11] }
- instructions: [分析三个案例的主要形状, 每个判断必须引用具体部位]
- output_requirement: { type: short_response, required: true, prompt: 提交形状语言分析 }
- sequence: 1
- next_session_id: C1-S2
- is_required: true
- is_validation: false

##### Learning Session [C1-S2]: 为同一性格设计不同形状表达

- objective: 理解同一性格可以有不同形状表达。
- session_type: comparison
- duration_minutes: 25
- material: { type: design_prompt, content: 温柔但警惕 }
- instructions: [设计两个形状方向, 两个方案不能只改变颜色]
- output_requirement: { type: project_evidence, required: true, prompt: 提交两个形状方向 }
- sequence: 2
- next_session_id: C1-S3
- is_required: true
- is_validation: false

##### Learning Session [C1-S3]: 从人格关键词生成大形

- objective: 从人格关键词生成大形。
- session_type: guided_practice
- duration_minutes: 25
- material: { type: original_character_prompt }
- instructions: [生成头部躯干和服装三层形状, 确保形状与身份和行动方式一致]
- output_requirement: { type: project_evidence, required: true, prompt: 提交三层形状方案 }
- sequence: 3
- next_session_id: C1-S4
- is_required: true
- is_validation: false

##### Learning Session [C1-S4]: 设计三个黑白轮廓方向

- objective: 为同一人物设计三个明显不同的黑白轮廓方向。
- session_type: validation
- duration_minutes: 25
- material: { type: original_character_prompt }
- instructions: [制作三个明显不同剪影, 说明各自性格倾向]
- output_requirement: { type: project_evidence, required: true, prompt: 提交三个黑白轮廓方向及说明 }
- sequence: 4
- next_session_id: C2-S1
- is_required: true
- is_validation: true

```feedback
id: FB-C1
mode: checklist
criteria: [人格信息已转化为大形选择, 具体部位形状有原因, 三个轮廓方向明显不同且可解释]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

### Atomic Capability [cap-C2]: 能够让服装服务人物身份与生活方式

- description: 让服装与身份、环境、行动方式和生活痕迹一致，并控制纯装饰信息。
- use_context: 从人物日常需求反推服装部件、携带物和磨损状态。
- pass_criteria: [服装与身份环境和行动方式一致, 主要部件能够说明功能或个人选择, 装饰不会压过人物核心信息, 能够说明服装为什么只能属于这个角色]
- weight: 2
- prerequisites: [cap-B2, cap-C1]

#### Learning Unit [C2-U1]: 服装与人物生活方式

- objective: 完成一套可追溯到身份、环境和行动需求的服装逻辑说明。
- context: 成熟角色拆解、生活痕迹比较和原创人物服装设计。
- required_knowledge: [人物生活在哪里, 人物平时做什么, 人物如何移动, 人物需要携带什么, 人物在意体面还是便利, 服装是崭新维护良好还是磨损, 哪些细节来自世界观哪些来自个人选择]
- pass_criteria: [服装与身份环境行动一致, 主要部件有功能或个人选择, 装饰不压过人物核心信息, 服装具有角色专属性]
- review_intervals: [1, 3, 7, 14, 30]
- extensions: { remediation_instruction: 先设计人物一天的行动路线，再根据行动需要反推服装 }

##### Learning Session [C2-S1]: 分析服装如何说明身份

- objective: 分析服装如何说明身份。
- session_type: analysis
- duration_minutes: 25
- material: { type: case_set, references: [CASE-02, CASE-09, CASE-15] }
- instructions: [拆解三个案例, 写出每个主要服装部件承担的功能]
- output_requirement: { type: short_response, required: true, prompt: 提交服装部件功能分析 }
- sequence: 1
- next_session_id: C2-S2
- is_required: true
- is_validation: false

##### Learning Session [C2-S2]: 分析服装生活痕迹

- objective: 分析服装如何留下生活痕迹。
- session_type: analysis
- duration_minutes: 25
- material: { type: comparison_set, states: [干净, 磨损, 改装] }
- instructions: [比较三种服装状态, 判断不同状态说明了什么经历]
- output_requirement: { type: short_response, required: true, prompt: 提交三种服装状态分析 }
- sequence: 2
- next_session_id: C2-S3
- is_required: true
- is_validation: false

##### Learning Session [C2-S3]: 从人物日常生成服装需求

- objective: 从人物日常生成服装需求。
- session_type: guided_practice
- duration_minutes: 25
- material: { type: original_character_prompt }
- instructions: [为原创人物列出六项现实需求, 每个服装元素至少对应一项需求]
- output_requirement: { type: long_response, required: true, prompt: 提交六项现实需求与服装映射 }
- sequence: 3
- next_session_id: R05
- is_required: true
- is_validation: false

##### Learning Session [R05]: C1与C2复习

- objective: 检查一个设计中的形状和服装逻辑。
- session_type: review
- duration_minutes: 25
- material: { type: design_review, references: [C1, C2] }
- instructions: [检查一个设计的形状和服装逻辑, 指出至少三项设计原因]
- output_requirement: { type: long_response, required: true, prompt: 提交形状与服装逻辑检查 }
- sequence: 4
- next_session_id: C2-S4
- is_required: true
- is_validation: false

##### Learning Session [C2-S4]: 完成服装逻辑说明

- objective: 完成一套服装逻辑说明。
- session_type: validation
- duration_minutes: 25
- material: { type: original_character_prompt }
- instructions: [输出上装下装鞋外套携带物和磨损痕迹, 删除纯装饰后检查角色身份是否仍然清楚]
- output_requirement: { type: project_evidence, required: true, prompt: 提交完整服装逻辑说明 }
- sequence: 5
- next_session_id: C3-S1
- is_required: true
- is_validation: true

```feedback
id: FB-C2
mode: checklist
criteria: [服装与身份环境行动一致, 主要部件有功能或个人选择, 纯装饰不压过人物核心信息, 服装具有角色专属性]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

### Atomic Capability [cap-C3]: 能够设计少量有效的角色符号

- description: 选择一个主符号和两个辅助符号，使符号承担角色信息而不是成为无关贴纸。
- use_context: 从人物经历、行为、工具、纹样、随身物与动作中生成可重复使用的角色符号。
- pass_criteria: [主符号与人物核心状态有关, 辅助符号不会与主符号争夺注意力, 能够解释符号在人物生活中的来源, 符号可以在不同画面中重复使用]
- weight: 1
- prerequisites: [cap-A1, cap-C2]

#### Learning Unit [C3-U1]: 角色符号设计

- objective: 从十个候选中选出一个主符号和两个辅助符号，并解释来源与使用位置。
- context: 成熟角色符号分析和原创角色符号发散。
- required_knowledge: [工具, 饰品, 发饰, 纹样, 伤痕, 眼睛, 随身物品, 固定动作, 重复出现的形状, 符号需要承担角色信息不能只是贴纸]
- pass_criteria: [主符号关联人物核心状态, 辅助符号不争夺注意力, 符号有生活来源, 符号可跨画面复用]
- review_intervals: [1, 3, 7, 14, 30]
- extensions: { remediation_instruction: 从人物最常做的一件事或最不愿丢失的一件物品开始设计 }

##### Learning Session [C3-S1]: 分析核心符号如何建立识别

- objective: 分析核心符号如何建立识别。
- session_type: analysis
- duration_minutes: 25
- material: { type: case_set, references: [CASE-03, CASE-06, CASE-14] }
- instructions: [分析三个案例, 说明符号与人物经历或行为的关系]
- output_requirement: { type: short_response, required: true, prompt: 提交核心符号分析 }
- sequence: 1
- next_session_id: C3-S2
- is_required: true
- is_validation: false

##### Learning Session [C3-S2]: 生成十个符号候选

- objective: 从同一个人物生成十个符号候选。
- session_type: ideation
- duration_minutes: 25
- material: { type: original_character_prompt }
- instructions: [使用工具纹样随身物动作四类进行发散, 删除与人物无关的纯装饰]
- output_requirement: { type: long_response, required: true, prompt: 提交十个符号候选 }
- sequence: 2
- next_session_id: C3-S3
- is_required: true
- is_validation: false

##### Learning Session [C3-S3]: 选择主符号和辅助符号

- objective: 选出一个主符号和两个辅助符号。
- session_type: validation
- duration_minutes: 25
- material: { type: candidate_set, source: C3-S2 }
- instructions: [写明选择理由和使用位置, 检查主符号缩小后是否仍可识别]
- output_requirement: { type: project_evidence, required: true, prompt: 提交一个主符号和两个辅助符号及说明 }
- sequence: 3
- next_session_id: C4-S1
- is_required: true
- is_validation: true

```feedback
id: FB-C3
mode: checklist
criteria: [主符号关联人物核心状态, 辅助符号不争夺注意力, 符号有生活来源, 主符号缩小后仍可识别]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

### Atomic Capability [cap-C4]: 能够统一人物表情、姿态和行为语言

- description: 让人物在不同情绪和场景中保持由同一欲望、恐惧与身体习惯驱动的行为一致性。
- use_context: 设计默认姿态、基础表情系统和压力场景反应。
- pass_criteria: [姿态和表情与人物驱动力一致, 不同情绪下仍能辨认同一人物, 行为变化有原因而不是为剧情随意变化, 能够总结人物固定动作或习惯]
- weight: 1
- prerequisites: [cap-B3, cap-C1]

#### Learning Unit [C4-U1]: 表情、姿态和行为语言一致性

- objective: 建立人物默认姿态、基础表情和跨场景一致的行为反应。
- context: 成熟角色姿态分析和原创人物行为设计。
- required_knowledge: [站立方式, 视线习惯, 手部动作, 与人距离, 情绪隐藏方式, 紧张时的动作, 放松时的动作, 遭遇冲突时的第一反应]
- pass_criteria: [姿态表情符合驱动力, 不同情绪仍可识别, 行为变化有原因, 总结固定动作或习惯]
- review_intervals: [1, 3, 7, 14, 30]
- extensions: { remediation_instruction: 为人物设定一个固定身体习惯，再围绕该习惯设计不同情绪 }

##### Learning Session [C4-S1]: 分析姿态如何暴露人格

- objective: 分析姿态如何暴露人格。
- session_type: analysis
- duration_minutes: 25
- material: { type: case_set, references: [CASE-05, CASE-09, CASE-13] }
- instructions: [比较三个案例, 指出重心视线和手部动作]
- output_requirement: { type: short_response, required: true, prompt: 提交姿态与人格分析 }
- sequence: 1
- next_session_id: C4-S2
- is_required: true
- is_validation: false

##### Learning Session [C4-S2]: 建立人物默认姿态

- objective: 建立人物默认姿态。
- session_type: design
- duration_minutes: 25
- material: { type: original_character_prompt }
- instructions: [设计站立坐下和等待三种状态, 三种姿态保持同一行为习惯]
- output_requirement: { type: project_evidence, required: true, prompt: 提交三种默认姿态 }
- sequence: 2
- next_session_id: C4-S3
- is_required: true
- is_validation: false

##### Learning Session [C4-S3]: 建立基础表情系统

- objective: 建立基础表情系统。
- session_type: design
- duration_minutes: 25
- material: { type: original_character_prompt }
- instructions: [设计平静开心紧张生气四种表情说明, 确保表情变化不让人物完全变成另一个人]
- output_requirement: { type: project_evidence, required: true, prompt: 提交四种基础表情说明 }
- sequence: 3
- next_session_id: R06
- is_required: true
- is_validation: false

##### Learning Session [R06]: 阶段C综合复习

- objective: 为同一人物建立一套视觉语言说明。
- session_type: review
- duration_minutes: 25
- material: { type: review_set, reference: stage-C }
- instructions: [建立人物形状服装符号姿态的视觉语言说明, 检查人物内核和视觉能否互相对应]
- output_requirement: { type: long_response, required: true, prompt: 提交阶段C视觉语言说明 }
- sequence: 4
- next_session_id: C4-S4
- is_required: true
- is_validation: false

##### Learning Session [C4-S4]: 在三个场景中保持行为一致

- objective: 在三个场景中保持行为一致。
- session_type: validation
- duration_minutes: 25
- material: { type: scenario_set, scenarios: [陌生人接近, 计划失败, 收到礼物] }
- instructions: [写出三个场景中的反应, 确保反应符合人物欲望和恐惧]
- output_requirement: { type: long_response, required: true, prompt: 提交三个场景中的人物反应 }
- sequence: 5
- next_session_id: D1-S1
- is_required: true
- is_validation: true

```feedback
id: FB-C4
mode: checklist
criteria: [姿态表情符合人物驱动力, 不同情绪下仍可识别同一人物, 行为变化有原因, 能够总结固定动作或习惯]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

## Capability Group [original-design]: 阶段 D：原创角色整合

- description: 能够把前面的能力组合起来，形成一个完整、可解释、可继续开发的原创角色。阶段核心周期14，计划复习周期3，预计学习时间7小时5分钟。

### Atomic Capability [cap-D1]: 能够从主题生成清楚的角色概念

- description: 将抽象主题转译为现实处境、人物身份、行动方式和可继续发展的视觉方向。
- use_context: 从镜次元主题生成具体人物概念和驱动力结构。
- pass_criteria: [角色不是抽象词语的拟人化标签, 身份和处境能够产生具体行动, 人物拥有欲望恐惧和代价, 概念能够继续转化为视觉方案]
- weight: 2
- prerequisites: [cap-B3, cap-C1]

#### Learning Unit [D1-U1]: 从主题到角色概念

- objective: 从抽象主题输出可自然进入视觉设计的一句话定位和五项驱动力结构。
- context: 主题处境转换、身份发散与方向收束。
- required_knowledge: [抽象主题不能直接等于角色, 转译顺序是主题到现实处境到人物身份到行动方式到视觉方向]
- pass_criteria: [角色不是抽象标签, 身份处境产生行动, 人物有欲望恐惧代价, 概念可转视觉方案]
- review_intervals: [1, 3, 7, 14, 30]
- extensions: { remediation_instruction: 把主题放入一个具体日常场景，回答人物今天必须完成什么 }

##### Learning Session [D1-S1]: 从抽象主题转为人物处境

- objective: 从抽象主题转为人物处境。
- session_type: understanding
- duration_minutes: 25
- material: { type: theme_set, themes: [孤独, 拒绝, 重生] }
- instructions: [每个主题写三个现实处境, 确保处境能够影响日常生活]
- output_requirement: { type: long_response, required: true, prompt: 提交九个现实处境 }
- sequence: 1
- next_session_id: D1-S2
- is_required: true
- is_validation: false

##### Learning Session [D1-S2]: 从一个主题生成不同身份

- objective: 从一个主题生成不同身份。
- session_type: ideation
- duration_minutes: 25
- material: { type: mirror_dimension_theme }
- instructions: [选择一个镜次元主题, 生成五种人物身份, 确保五种身份不只是职业替换]
- output_requirement: { type: long_response, required: true, prompt: 提交五种人物身份 }
- sequence: 2
- next_session_id: D1-S3
- is_required: true
- is_validation: false

##### Learning Session [D1-S3]: 选择最有行动潜力的方向

- objective: 选择最有行动潜力的方向。
- session_type: synthesis
- duration_minutes: 25
- material: { type: candidate_set, source: D1-S2 }
- instructions: [用身份状态欲望恐惧筛选五个方向, 选择理由不能只写更喜欢]
- output_requirement: { type: long_response, required: true, prompt: 提交筛选过程和选择理由 }
- sequence: 3
- next_session_id: D1-S4
- is_required: true
- is_validation: false

##### Learning Session [D1-S4]: 输出角色核心概念

- objective: 输出一个角色核心概念。
- session_type: validation
- duration_minutes: 25
- material: { type: selected_direction, source: D1-S3 }
- instructions: [完成一句话定位和五项驱动力结构, 检查概念能否自然进入视觉设计]
- output_requirement: { type: project_evidence, required: true, prompt: 提交角色核心概念 }
- sequence: 4
- next_session_id: R07
- is_required: true
- is_validation: false

##### Learning Session [R07]: D1概念复习

- objective: 从新主题快速生成三个处境。
- session_type: review_validation
- duration_minutes: 25
- material: { type: new_theme }
- instructions: [从新主题快速生成三个处境, 确保三个处境存在明显差异]
- output_requirement: { type: short_response, required: true, prompt: 提交三个新处境 }
- sequence: 5
- next_session_id: D2-S1
- is_required: true
- is_validation: true

```feedback
id: FB-D1
mode: checklist
criteria: [角色不是抽象标签, 身份处境产生具体行动, 人物有欲望恐惧和代价, 概念可继续转化为视觉方案]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

### Atomic Capability [cap-D2]: 能够为同一主题发展三个不同方向

- description: 在概念和视觉上发展三个能够独立成立的方向，并按明确标准选择最终方向。
- use_context: 为同一主题生成顺从型、对抗型和逃离型人物方向。
- pass_criteria: [三个方案在概念和视觉上明显不同, 差异不是换发型换颜色等表层修改, 每个方案都能够独立成立, 能够根据明确标准选择最终方向]
- weight: 1
- prerequisites: [cap-D1]

#### Learning Unit [D2-U1]: 同主题三方向发散与选择

- objective: 为同一主题建立三个概念与视觉方向，并使用辨识度、统一性和发展空间进行选择。
- context: 概念、轮廓、服装、符号的多方向发散。
- required_knowledge: [人物身份, 年龄感, 行动方式, 人物与主题的关系, 轮廓, 服装结构, 主色, 标志物, 外向或内向程度, 三个方案至少改变其中三项]
- pass_criteria: [三个方案概念视觉明显不同, 差异不止表层修改, 每个方案独立成立, 按明确标准选择]
- review_intervals: [1, 3, 7, 14, 30]
- extensions: { remediation_instruction: 强制使用三种不同身份和三种不同形状语言重新设计 }

##### Learning Session [D2-S1]: 建立三个概念方向

- objective: 为同一主题建立三个概念方向。
- session_type: ideation
- duration_minutes: 25
- material: { type: selected_theme }
- instructions: [分别设计顺从型对抗型逃离型人物, 确保三者有不同的行动方式]
- output_requirement: { type: long_response, required: true, prompt: 提交三个概念方向 }
- sequence: 1
- next_session_id: D2-S2
- is_required: true
- is_validation: false

##### Learning Session [D2-S2]: 为三个方向分配轮廓和形状语言

- objective: 为三个方向分配轮廓和形状语言。
- session_type: visual_ideation
- duration_minutes: 25
- material: { type: candidate_set, source: D2-S1 }
- instructions: [每个方向写出大形比例和姿态, 禁止只换颜色]
- output_requirement: { type: project_evidence, required: true, prompt: 提交三个方向的轮廓和形状语言 }
- sequence: 2
- next_session_id: D2-S3
- is_required: true
- is_validation: false

##### Learning Session [D2-S3]: 发散服装与符号

- objective: 为三个方向设计服装逻辑与主符号。
- session_type: visual_ideation
- duration_minutes: 25
- material: { type: candidate_set, source: D2-S1 }
- instructions: [为三个方向设计服装逻辑与主符号, 确保每个符号都有来源]
- output_requirement: { type: project_evidence, required: true, prompt: 提交三个方向的服装与符号 }
- sequence: 3
- next_session_id: D2-S4
- is_required: true
- is_validation: false

##### Learning Session [D2-S4]: 比较并选择最终方向

- objective: 比较并选择最终方向。
- session_type: validation
- duration_minutes: 25
- material: { type: candidate_set, source: D2-S1 }
- instructions: [使用辨识度统一性发展空间三项评分, 写出放弃另外两个方向的原因]
- output_requirement: { type: long_response, required: true, prompt: 提交评分、最终选择和放弃理由 }
- sequence: 4
- next_session_id: D3-S1
- is_required: true
- is_validation: true

```feedback
id: FB-D2
mode: checklist
criteria: [三个方案概念视觉明显不同, 差异不止表层修改, 每个方案可独立成立, 使用明确标准完成选择]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

### Atomic Capability [cap-D3]: 能够整理完整的角色设计档案

- description: 整理人物内核、视觉结构、行为与使用场景，形成可直接交给画师或AI使用的角色档案。
- use_context: 将原创角色方向转化为完整、可阅读、可执行的设计文档。
- pass_criteria: [人物内核信息完整且不互相冲突, 视觉设计能够追溯到人物身份和状态, 档案可以直接交给画师或AI使用, 档案没有大量无法执行的抽象形容词]
- weight: 2
- prerequisites: [cap-D2, cap-C4]

#### Learning Unit [D3-U1]: 完整角色设计档案

- objective: 输出陌生人无需额外解释即可理解的角色档案V1。
- context: 人物内核、视觉结构、行为和使用场景的系统整理。
- required_knowledge: [角色名称, 一句话定位, 身份, 当前状态, 核心欲望, 核心恐惧, 主要矛盾, 行动方式, 行为代价, 性格关键词, 默认姿态, 常用表情, 轮廓方向, 比例方向, 主色, 辅助色, 强调色, 服装逻辑, 主符号, 辅助符号, 生活痕迹, 代表动作, 代表台词, 三个使用场景]
- pass_criteria: [内核完整不冲突, 视觉可追溯到身份状态, 可直接交付, 没有大量空泛形容词]
- review_intervals: [1, 3, 7, 14, 30]
- extensions: { remediation_instruction: 只保留人物内核、视觉方向、行为方式三个核心区块，重新整理后再补充细节 }

##### Learning Session [D3-S1]: 完成人物内核部分

- objective: 完成人物内核部分。
- session_type: organization
- duration_minutes: 25
- material: { type: character_archive_template, section: core }
- instructions: [填写身份状态欲望恐惧矛盾和行动, 删除重复信息]
- output_requirement: { type: project_evidence, required: true, prompt: 提交人物内核部分 }
- sequence: 1
- next_session_id: D3-S2
- is_required: true
- is_validation: false

##### Learning Session [D3-S2]: 完成视觉结构部分

- objective: 完成视觉结构部分。
- session_type: organization
- duration_minutes: 25
- material: { type: character_archive_template, section: visual }
- instructions: [填写轮廓比例配色服装和符号, 每项视觉选择说明原因]
- output_requirement: { type: project_evidence, required: true, prompt: 提交视觉结构部分 }
- sequence: 2
- next_session_id: D3-S3
- is_required: true
- is_validation: false

##### Learning Session [D3-S3]: 完成行为和使用场景

- objective: 完成行为和使用场景。
- session_type: organization
- duration_minutes: 25
- material: { type: character_archive_template, section: behavior }
- instructions: [设计默认动作四种表情和三个场景, 检查行为是否来自人物内核]
- output_requirement: { type: project_evidence, required: true, prompt: 提交行为与使用场景部分 }
- sequence: 3
- next_session_id: R08
- is_required: true
- is_validation: false

##### Learning Session [R08]: D2与D3复习

- objective: 检查三个方向和角色档案。
- session_type: review
- duration_minutes: 25
- material: { type: design_review, references: [D2, D3] }
- instructions: [检查三个方向和角色档案, 发现信息重复或缺失]
- output_requirement: { type: checklist, required: true, prompt: 提交重复与缺失清单 }
- sequence: 4
- next_session_id: D3-S4
- is_required: true
- is_validation: false

##### Learning Session [D3-S4]: 输出角色档案V1

- objective: 输出角色档案V1。
- session_type: validation
- duration_minutes: 25
- material: { type: assembled_archive, sources: [D3-S1, D3-S2, D3-S3] }
- instructions: [整理为一份可阅读文档, 检查陌生人无需额外解释即可理解角色]
- output_requirement: { type: project_evidence, required: true, prompt: 提交角色档案V1 }
- sequence: 5
- next_session_id: D4-S1
- is_required: true
- is_validation: true

```feedback
id: FB-D3
mode: checklist
criteria: [人物内核完整且不冲突, 视觉可追溯到身份状态, 档案可以直接交付, 没有大量空泛形容词]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

### Atomic Capability [cap-D4]: 能够验证并修正角色一致性

- description: 将角色放入非预设场景做压力测试，发现并修正人物内核、行为与视觉之间的割裂。
- use_context: 对角色档案V1进行工作、冲突和放松场景压力测试并输出V2。
- pass_criteria: [角色在三个不同场景中保持核心一致, 行为变化能够被人物内核解释, 视觉设计没有明显与身份冲突的元素, 能够指出并修正至少三个初版问题, 角色档案达到可继续绘制叙事和使用的状态]
- weight: 2
- prerequisites: [cap-D3]

#### Learning Unit [D4-U1]: 角色一致性压力测试与修正

- objective: 对角色档案完成压力测试、最终预检与至少三项有效修改，输出角色档案V2。
- context: 工作、冲突、放松等非预设场景中的角色一致性检查。
- required_knowledge: [人物说的话是否符合身份和经历, 行为是否符合欲望和恐惧, 服装是否适合生活方式, 轮廓是否表达人物倾向, 主色是否支持人物情绪, 符号是否有来源, 不同场景下是否仍能认出人物, 删除某个细节后是否影响角色核心]
- pass_criteria: [三个场景保持核心一致, 行为变化可由内核解释, 视觉无明显身份冲突, 修正至少三个初版问题, 档案可继续绘制叙事和使用]
- review_intervals: [1, 3, 7, 14, 30]
- extensions:
    remediation_routes:
      说不清人物: [B1, B2]
      行为不稳定: [B3, C4]
      外观不统一: [C1, C2]
      符号无意义: [C3]
      概念过于相似: [D2]

##### Learning Session [D4-S1]: 三个非预设场景压力测试

- objective: 将角色放入三个非预设场景。
- session_type: stress_test
- duration_minutes: 25
- material: { type: scenario_set, scenarios: [工作, 冲突, 放松] }
- instructions: [设计三个场景下的反应和形象, 标记出现割裂的地方]
- output_requirement: { type: project_evidence, required: true, prompt: 提交压力测试与割裂清单 }
- sequence: 1
- next_session_id: R09
- is_required: true
- is_validation: false

##### Learning Session [R09]: 最终预检

- objective: 使用一致性检查表审查角色V1。
- session_type: review
- duration_minutes: 25
- material: { type: consistency_checklist, source: D3-S4 }
- instructions: [使用一致性检查表审查角色V1, 找到至少三个可修改点]
- output_requirement: { type: checklist, required: true, prompt: 提交至少三个可修改点 }
- sequence: 2
- next_session_id: D4-S2
- is_required: true
- is_validation: false

##### Learning Session [D4-S2]: 修改角色档案并输出V2

- objective: 修改角色档案并输出V2。
- session_type: validation
- duration_minutes: 25
- material: { type: character_archive, source: D3-S4 }
- instructions: [至少完成三项有效修改, 对照全部通过标准进行最终检查]
- output_requirement: { type: project_evidence, required: true, prompt: 提交角色档案V2和修改记录 }
- sequence: 3
- next_session_id: R10
- is_required: true
- is_validation: false

##### Learning Session [R10]: 迁移复习

- objective: 用同样方法分析或创造第二个简短角色。
- session_type: review_validation
- duration_minutes: 25
- material: { type: transfer_prompt, content: 第二个简短角色 }
- instructions: [不依赖完整模板完成核心结构, 检查能否迁移角色分析与创造方法]
- output_requirement: { type: project_evidence, required: true, prompt: 提交第二个简短角色的核心结构 }
- sequence: 4
- next_session_id: null
- is_required: true
- is_validation: true

```feedback
id: FB-D4
mode: checklist
criteria: [三个场景保持核心一致, 行为变化可由人物内核解释, 视觉无明显身份冲突, 至少修正三个初版问题, 能将方法迁移到第二个简短角色]
result_mapping:
  all_checked: mastered
  with_hint: passed_with_hint
  incomplete: needs_reinforcement
```

## 课程参考附录

### 案例库

| 案例编号 | 角色 | 主要观察方向 |
|---|---|---|
| CASE-01 | 初音未来 | 发型轮廓、主色、符号稳定性 |
| CASE-02 | 2B | 黑白配色、眼罩、裙装与战斗身份 |
| CASE-03 | 胡桃 | 帽子、梅花、深色配色和动作感 |
| CASE-04 | 绫波丽 | 冷色、克制表情、简洁轮廓 |
| CASE-05 | 明日香 | 高饱和色、攻击性姿态、强烈性格 |
| CASE-06 | 祢豆子 | 口枷、粉色纹样、身份符号 |
| CASE-07 | 阿尼亚 | 发饰、圆形语言、表情系统 |
| CASE-08 | 芙莉莲 | 长寿感、安静感、简洁服装 |
| CASE-09 | 玛奇玛 | 职业服装、眼睛、克制危险感 |
| CASE-10 | 锦木千束 | 校服、动作、亲和力与战斗反差 |
| CASE-11 | 时崎狂三 | 红黑配色、时钟元素、双马尾轮廓 |
| CASE-12 | 杀生丸 | 长发、宽大服装、冷峻和高贵感 |
| CASE-13 | 后藤独 | 粉色运动服、内向姿态、表情反差 |
| CASE-14 | 小鸟游六花 | 眼罩、手势、中二行为语言 |
| CASE-15 | 旅行者·荧 | 中性接受度、旅行身份、装饰结构 |

### 默认执行队列

每天执行两个25分钟周期。以下顺序已同时编码为60个学习周期之间的 `next_session_id` 连续引用。

| 学习日 | 第一个周期 | 第二个周期 |
|---:|---|---|
| 1 | A1-S1 | A1-S2 |
| 2 | A1-S3 | A2-S1 |
| 3 | A2-S2 | A2-S3 |
| 4 | R01 | A2-S4 |
| 5 | A3-S1 | A3-S2 |
| 6 | A3-S3 | R02 |
| 7 | B1-S1 | B1-S2 |
| 8 | B1-S3 | B2-S1 |
| 9 | B2-S2 | B2-S3 |
| 10 | R03 | B2-S4 |
| 11 | B3-S1 | B3-S2 |
| 12 | B3-S3 | B3-S4 |
| 13 | R04 | C1-S1 |
| 14 | C1-S2 | C1-S3 |
| 15 | C1-S4 | C2-S1 |
| 16 | C2-S2 | C2-S3 |
| 17 | R05 | C2-S4 |
| 18 | C3-S1 | C3-S2 |
| 19 | C3-S3 | C4-S1 |
| 20 | C4-S2 | C4-S3 |
| 21 | R06 | C4-S4 |
| 22 | D1-S1 | D1-S2 |
| 23 | D1-S3 | D1-S4 |
| 24 | R07 | D2-S1 |
| 25 | D2-S2 | D2-S3 |
| 26 | D2-S4 | D3-S1 |
| 27 | D3-S2 | D3-S3 |
| 28 | R08 | D3-S4 |
| 29 | D4-S1 | R09 |
| 30 | D4-S2 | R10 |

### 反馈规则

每个周期结束后，只完成与当前原子能力有关的即时自检；正式能力反馈位于各学习单元的末个验证周期。检查表默认检查是否完成规定操作、是否满足当前能力标准、是否加入无关内容、是否能够解释选择原因。没有AI API也可以完成课程；使用GPT反馈时，只评价当前原子能力，不扩展评价绘画水平、服装美感、世界观深度或商业价值。

反馈结果及处理：

```yaml
mastered:
  action: 进入下一能力并生成复习
passed_with_hint:
  action: 插入一个强化周期
needs_reinforcement:
  action: 进入补充路径后重新验证
```

### 进度与阶段完成条件

执行进度为已完成学习周期数除以60。能力进度为已通过能力权重除以全部能力权重。原稿写“全部能力总权重为18”，但按能力地图逐项相加实际为19；可执行结构按19计算。

- 阶段A：A1、A2、A3全部通过。
- 阶段B：B1、B2必须通过，B3至少达到passed_with_hint，才可进入阶段C。
- 阶段C：C1、C2、C3、C4全部通过。
- 阶段D：D1、D2、D3通过，D4达到mastered，课程完成。

### 课程成果与最终检查

最终成果至少包含角色名称、一句话定位、身份与当前状态、核心欲望、核心恐惧、主要矛盾、性格关键词、行为习惯、轮廓方向、体型和比例方向、主色、辅助色、强调色、服装逻辑、标志物、常用表情、常用姿态、三个使用场景、一致性检查和一份设计修改记录。

视觉成果可以使用手绘草图、拼贴图、AI概念图、黑白剪影、结构化文字描述或角色设计提示词；绘画完成度不是主要评分依据。

课程完成需要60个计划周期已完成或被有效替代，完成一份原创角色档案V2、至少三个视觉方向、至少一次一致性压力测试，能够说明主要设计选择的原因，并使最终角色可以交给画师、AI或团队继续制作。

原稿另写有“12项原子能力达到课程规定状态”和“全部能力总权重18”；能力地图实际定义14项、权重合计19。本文件不删除这些来源差异，但可执行验收以14项原子能力、总权重19为准。

### 课程总结

- 核心学习：50个25分钟周期
- 集中复习：10个25分钟周期
- 总计：60个周期
- 总学习时间：25小时
- 每天学习1小时：约30个学习日
- 每周学习5天：约6周
- 若部分能力未通过，系统插入补充周期，实际时间可能增加0至6天

课程时间来自能力训练量，而不是预先规定的周数。
