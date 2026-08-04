import type { ProductAssociation, StoryCoordinates, StoryCore, StoryMetadata, StoryStatus } from './story-types'

export const EMPTY_STORY_COORDINATES: StoryCoordinates = {
  activityType: '', businessPurpose: '', plannedPublishAt: '', targetAudience: '', desiredEmotion: '',
  contentRole: '', initialIdea: '', productMustAppear: false, productExposureLevel: '自然出现',
  brandStage: '', chapter: '', campaign: ''
}

export const EMPTY_STORY_CORE: StoryCore = {
  protagonist: '', startState: '', externalEvent: '', internalQuestion: '', action: '',
  subtleChange: '', audienceEmotion: '', whyTell: '', statement: ''
}

export const EMPTY_STORY_METADATA: StoryMetadata = {
  worldTime: '', location: '', audienceLearned: '', unresolvedQuestions: '', commercialAssociation: '',
  aiParticipationNotes: '', videoRatio: '16:9', targetResolution: '1920×1080', productionNotes: ''
}

export const EMPTY_PRODUCT_ASSOCIATION: ProductAssociation = {
  product: '', series: '', mustAppear: false, exposureMethod: '生活物件自然出现', needsCloseup: false,
  appearanceAdjustment: '', wearingState: '', lifeRelationship: '', survivesRemoval: true
}

export const STORY_STATUS_LABELS: Record<StoryStatus, string> = {
  inspiration: '灵感', coordinates: '任务坐标', core_drafting: '核心表述整理中', core_confirmed: '核心表述已确认',
  story_draft: '故事草稿', story_confirmed: '故事已确认', archived: '已存档', storyboard_drafting: '分镜设计中',
  storyboard_confirmed: '分镜已确认', handoff_generated: '已生成制作交接包', in_production: '已进入制作'
}

export const ASSET_LEVEL_LABELS = {
  anchor: '锚点角色', anchor_candidate: '候选锚点角色', campaign: '活动角色', unclassified: '未分类角色'
} as const

export const STORY_WEIGHT_LABELS = {
  lead: '主角', co_lead: '共同主角', major_support: '重要配角', support: '普通配角',
  background: '背景出现', weak_link: '弱关联'
} as const

export const STORY_AI_TASK_LABELS = {
  core_extract: '核心表述提炼', clarify: '追问与澄清', directions: '故事方向提议', story_generate: '完整故事生成',
  story_diagnose: '手写故事诊断', character_consistency: '角色一致性检查', product_independence: '脱离商品检查',
  duration_check: '30 秒可表达性检查', story_compress: '故事压缩', impact_generate: '角色影响记录生成',
  storyboard_generate: '分镜生成', storyboard_timing: '分镜时长检查', handoff_organize: '制作交接包整理'
} as const
