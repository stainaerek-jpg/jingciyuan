import type { AnswerMap, AnswerValue, StageId } from './types'

export type QuestionType = 'text' | 'single' | 'multi' | 'slider' | 'tags' | 'rank' | 'scenario'

export interface QuestionOption {
  value: string
  label: string
  description?: string
}

export interface StageQuestion {
  id: string
  prompt: string
  help?: string
  type: QuestionType
  required?: boolean
  options?: QuestionOption[]
  minLabel?: string
  maxLabel?: string
  placeholder?: string
}

export interface StageDefinition {
  id: StageId
  title: string
  number: number
  goal: string
  description: string
  resultLabels: string[]
  questions: StageQuestion[]
}

const option = (label: string, description?: string): QuestionOption => ({ value: label, label, description })

export const STAGES: StageDefinition[] = [
  {
    id: 'seed',
    number: 1,
    title: '角色种子',
    goal: '保留最初的创作冲动，不急着把角色定义得过满。',
    description: '记录你为什么想创造她，以及你希望别人最先感受到什么。',
    resultLabels: ['原始描述', '初始印象', '核心感觉', '模糊画面', '未确定内容', '角色种子摘要'],
    questions: [
      { id: 'origin', prompt: '你为什么想创造这个角色？', type: 'text', required: true, placeholder: '可以从一个瞬间、一种感受或一个缺口说起。' },
      { id: 'memoryPoint', prompt: '你最希望别人记住她什么？', type: 'text', placeholder: '一句话、一个动作、一种气质都可以。' },
      { id: 'mentalImage', prompt: '你脑中是否已经出现了一个画面？', type: 'text', placeholder: '不用完整，写下光线、姿态、地点或颜色。' },
      { id: 'existence', prompt: '她更像真实的人，还是一种精神的化身？', type: 'single', options: [option('更像真实的人'), option('两者之间'), option('更像精神化身')] },
      { id: 'firstFeeling', prompt: '她给人的第一感觉是什么？', type: 'tags', placeholder: '输入关键词，用逗号或回车分隔。' }
    ]
  },
  {
    id: 'positioning',
    number: 2,
    title: '角色定位',
    goal: '明确角色在品牌、内容和角色体系中的职责。',
    description: '用五组坐标和具体场景，决定她需要靠近谁、承担什么。',
    resultLabels: ['角色身份', '品牌职责', '目标受众', '第一印象', '个性强度', '使用场景'],
    questions: [
      { id: 'identity', prompt: '她在角色体系中是什么身份？', type: 'text', required: true, placeholder: '例如：陪伴型主角、观察者、问题提出者。' },
      { id: 'brandDuty', prompt: '她最主要的品牌职责是什么？', type: 'multi', options: [option('建立亲近感'), option('表达价值观'), option('承载产品故事'), option('推动内容连载'), option('连接社群')] },
      { id: 'audience', prompt: '她最想与怎样的人建立关系？', type: 'text' },
      { id: 'massVsIndividual', prompt: '大众接受度 ←→ 强烈个人性', type: 'slider', minLabel: '更易被广泛接受', maxLabel: '更鲜明独特' },
      { id: 'closenessVsDistance', prompt: '亲近感 ←→ 距离感', type: 'slider', minLabel: '像身边的人', maxLabel: '有神秘距离' },
      { id: 'realityVsSymbol', prompt: '现实感 ←→ 象征感', type: 'slider', minLabel: '现实具体', maxLabel: '象征抽象' },
      { id: 'dailyVsSpirit', prompt: '日常角色 ←→ 精神角色', type: 'slider', minLabel: '日常生活', maxLabel: '精神命题' },
      { id: 'stableVsContrast', prompt: '稳定形象 ←→ 高反差形象', type: 'slider', minLabel: '稳定一致', maxLabel: '强烈反差' },
      { id: 'useCases', prompt: '你最希望先在哪些场景使用她？', type: 'rank', options: [option('商品与包装'), option('短内容'), option('长故事'), option('门店互动'), option('社群运营')] }
    ]
  },
  {
    id: 'spirit',
    number: 3,
    title: '精神核心',
    goal: '找到支撑角色长期行动的欲望、恐惧与边界。',
    description: '精神核心不是口号，而是她在选择时反复暴露的内在秩序。',
    resultLabels: ['精神核心', '核心信念', '核心欲望', '核心恐惧', '不可退让的边界', '未解决的问题'],
    questions: [
      { id: 'protect', prompt: '她最想保护什么？', type: 'text', required: true },
      { id: 'fearLoss', prompt: '她最害怕失去什么？', type: 'text' },
      { id: 'resist', prompt: '她正在反抗什么？', type: 'text' },
      { id: 'hiddenPart', prompt: '她不愿被别人看见的部分是什么？', type: 'text' },
      { id: 'desiredSelf', prompt: '她希望成为怎样的人？', type: 'text' },
      { id: 'answerOrQuestion', prompt: '她代表答案，还是一个尚未解决的问题？', type: 'single', options: [option('更像一个答案'), option('答案与问题并存'), option('更像未解决的问题')] }
    ]
  },
  {
    id: 'contradiction',
    number: 4,
    title: '人格矛盾',
    goal: '让角色的内外差异能够稳定地产生行为，而不是只靠标签制造反差。',
    description: '从外在人格和内在人格开始，追踪她防御、失控与成长的方式。',
    resultLabels: ['外在人格', '内在人格', '核心矛盾', '防御方式', '情绪触发点', '失控方式', '成长方向', '冲突案例'],
    questions: [
      { id: 'outerSelf', prompt: '别人通常会怎样形容她？', type: 'tags', required: true },
      { id: 'innerSelf', prompt: '只有她自己知道的内在状态是什么？', type: 'tags' },
      { id: 'coreContradiction', prompt: '她最稳定的内外矛盾是什么？', type: 'text' },
      { id: 'defense', prompt: '感到危险时，她通常怎样保护自己？', type: 'multi', options: [option('沉默退出'), option('理性分析'), option('开玩笑化解'), option('主动攻击'), option('讨好顺从'), option('假装不在意')] },
      { id: 'triggers', prompt: '什么最容易触发她的情绪？', type: 'tags' },
      { id: 'lossControl', prompt: '她失控时会做出什么反常行为？', type: 'text' },
      { id: 'growth', prompt: '她真正需要学会的是什么？', type: 'text' },
      { id: 'conflictCase', prompt: '写一个能暴露她矛盾的具体行为场景。', type: 'scenario', placeholder: '发生了什么，她表面做了什么，真正想要什么？' }
    ]
  },
  {
    id: 'appearance',
    number: 5,
    title: '外观系统',
    goal: '建立可被持续复用的视觉规则，而不是堆积孤立的外观偏好。',
    description: '依次确定轮廓、色彩、材质、动作和不可随意修改的视觉锚点。',
    resultLabels: ['视觉关键词', '轮廓关键词', '色彩比例', '材质方向', '标志性动作', '视觉锚点', '禁止随意修改项'],
    questions: [
      { id: 'ageFeeling', prompt: '她呈现出怎样的年龄感？', type: 'text' },
      { id: 'body', prompt: '她的身高、体态与重心有什么特征？', type: 'text' },
      { id: 'faceMood', prompt: '她的面部气质是什么？', type: 'tags' },
      { id: 'hair', prompt: '发型与发色怎样服务她的性格？', type: 'text' },
      { id: 'skin', prompt: '肤色或妆面有哪些稳定规则？', type: 'text' },
      { id: 'silhouette', prompt: '服装的主轮廓是什么？', type: 'tags' },
      { id: 'colors', prompt: '主色、辅助色与点缀色如何分配？', type: 'text', placeholder: '例如：深灰 60% / 雾蓝 30% / 荧光绿 10%。' },
      { id: 'materials', prompt: '哪些材质最符合她？', type: 'multi', options: [option('柔软针织'), option('挺括棉布'), option('金属'), option('透明材质'), option('皮革'), option('机能面料'), option('天然纹理')] },
      { id: 'accessories', prompt: '她会稳定佩戴哪些饰品？', type: 'tags' },
      { id: 'motion', prompt: '她有什么标志性动作习惯？', type: 'text' },
      { id: 'expressionHabit', prompt: '她最常见的表情习惯是什么？', type: 'text' },
      { id: 'visualAnchor', prompt: '去掉其他细节后，什么仍能让人认出她？', type: 'text', required: true },
      { id: 'immutable', prompt: '哪些视觉项不能被随意修改？', type: 'multi', options: [option('轮廓'), option('发型'), option('主色'), option('眼镜'), option('标志饰品'), option('动作习惯')] }
    ]
  },
  {
    id: 'glasses',
    number: 6,
    title: '眼镜设计',
    goal: '让眼镜同时成为角色结构、心理关系与现实商品的连接点。',
    description: '先解释她为什么戴，再决定框型、结构、材质与商品化边界。',
    resultLabels: ['眼镜结构', '眼镜材质', '眼镜色彩', '戴镜人格', '摘镜人格', '与精神核心的关系', '商品化方向'],
    questions: [
      { id: 'whyWear', prompt: '她为什么戴眼镜？', type: 'text', required: true },
      { id: 'meaning', prompt: '眼镜对她意味着什么？', type: 'multi', options: [option('工具'), option('习惯'), option('屏障'), option('保护'), option('身份'), option('承诺')] },
      { id: 'frameShape', prompt: '框型和框宽是什么方向？', type: 'text' },
      { id: 'templeBridge', prompt: '镜腿与鼻梁需要什么结构特征？', type: 'text' },
      { id: 'frameMaterial', prompt: '材质与触感是什么？', type: 'multi', options: [option('板材'), option('金属'), option('钛'), option('混合材质'), option('透明材质'), option('实验性材质')] },
      { id: 'glassesColor', prompt: '镜框与镜片的颜色关系是什么？', type: 'text' },
      { id: 'lens', prompt: '镜片有哪些视觉或功能属性？', type: 'tags' },
      { id: 'decoration', prompt: '是否有克制的装饰或识别细节？', type: 'text' },
      { id: 'wearingState', prompt: '她通常怎样佩戴或触碰眼镜？', type: 'text' },
      { id: 'takeOffChange', prompt: '她摘下眼镜后会发生什么变化？', type: 'scenario' },
      { id: 'temperament', prompt: '眼镜强化了她的哪一种气质？', type: 'tags' },
      { id: 'productDirection', prompt: '它与现实商品应如何对应？', type: 'single', options: [option('可直接转为常规商品'), option('保留符号后再商品化'), option('仅作为角色专属概念')] }
    ]
  },
  {
    id: 'expression',
    number: 7,
    title: '表达测试',
    goal: '用具体情境验证角色是否真的能稳定地“活起来”。',
    description: '先写下你认为她会怎样反应，再让 AI 模拟；你的改写会成为更可靠的表达依据。',
    resultLabels: ['语言节奏', '常用表达', '边界表达', '亲密表达', '失控表达', '动作与台词关系', '反例记录'],
    questions: [
      { id: 'intro', prompt: '她会怎样自我介绍？', type: 'scenario' },
      { id: 'stranger', prompt: '被陌生人搭话时，她会怎样回应？', type: 'scenario' },
      { id: 'misunderstood', prompt: '被误解时，她先解释、反击还是离开？', type: 'scenario' },
      { id: 'praised', prompt: '被真诚夸奖时，她会怎样接住这句话？', type: 'scenario' },
      { id: 'boundary', prompt: '被冒犯边界时，她说什么、做什么？', type: 'scenario' },
      { id: 'likedOne', prompt: '面对喜欢的人，她有哪些不自觉的变化？', type: 'scenario' },
      { id: 'dislikedOne', prompt: '面对讨厌的人，她如何保持或放弃体面？', type: 'scenario' },
      { id: 'alone', prompt: '独处时，她会对自己说什么？', type: 'scenario' },
      { id: 'losingControl', prompt: '即将失控时，她最后的自控动作是什么？', type: 'scenario' },
      { id: 'withoutGlasses', prompt: '摘下眼镜时，她的语言和动作怎样改变？', type: 'scenario' },
      { id: 'expressionRules', prompt: '总结她的语言节奏、常用表达与绝不会说的话。', type: 'text', required: true }
    ]
  },
  {
    id: 'generation',
    number: 8,
    title: '角色生成',
    goal: '把已确认内容整理为可继续设计、创作、运营与产品开发的角色基础卡。',
    description: '这里负责汇总与确认，不擅自补全前面未确定的内容。',
    resultLabels: ['角色名称', '一句话介绍', '基础档案', '精神档案', '人格档案', '视觉档案', '眼镜档案', '表达档案', '待验证项'],
    questions: [
      { id: 'finalName', prompt: '确认角色名称。', type: 'text', required: true },
      { id: 'oneLiner', prompt: '用一句话介绍她。', type: 'text', required: true },
      { id: 'uncertainties', prompt: '哪些内容仍然需要验证或保留开放？', type: 'tags' },
      { id: 'nextUse', prompt: '这张角色卡接下来优先用于什么？', type: 'rank', options: [option('视觉设计'), option('故事创作'), option('IP 运营'), option('眼镜产品开发')] }
    ]
  }
]

export const STAGE_BY_ID = Object.fromEntries(STAGES.map((stage) => [stage.id, stage])) as Record<StageId, StageDefinition>

export function stageIndex(stageId: StageId): number {
  return STAGES.findIndex((stage) => stage.id === stageId)
}

export function isAnswered(value: AnswerValue): boolean {
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'string') return value.trim().length > 0
  return value !== null && value !== undefined
}

export function buildBasicSummary(stageId: StageId, answers: AnswerMap): string {
  const stage = STAGE_BY_ID[stageId]
  const parts = stage.questions
    .filter((question) => isAnswered(answers[question.id]))
    .slice(0, 5)
    .map((question) => {
      const value = answers[question.id]
      const rendered = Array.isArray(value) ? value.join('、') : String(value)
      return `${question.prompt.replace(/[？。]$/, '')}：${rendered}`
    })
  return parts.length > 0 ? parts.join('；') : '本阶段尚未形成已确认摘要。'
}

export function defaultAnswerFor(type: QuestionType): AnswerValue {
  if (type === 'multi' || type === 'tags' || type === 'rank') return []
  if (type === 'slider') return 50
  return ''
}
