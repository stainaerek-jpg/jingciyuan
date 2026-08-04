import { storyAiResultSchema } from '../shared/story-schemas'
import type { StoryAiInput, StoryAiResult, StoryRecord } from '../shared/story-types'
import { decryptApiKey, OpenAiCompatibleAdapter, publicError } from './ai'
import type { StoredApiProfile } from './database'

const OUTPUT_CONTRACT = `只返回一个 JSON 对象，不要 Markdown。格式：
{"title":"短标题","message":"说明","content":"可编辑正文或诊断","questions":["追问"],"suggestions":[{"id":"唯一id","title":"方向","content":"内容","rationale":"依据"}],"checks":[{"id":"唯一id","label":"检查项","verdict":"pass|attention|deviation","reason":"原因","suggestion":"建议","source":"ai"}],"core":{"protagonist":"","startState":"","externalEvent":"","internalQuestion":"","action":"","subtleChange":"","audienceEmotion":"","whyTell":"","statement":""},"impact":{},"shots":[]}
不适用字段省略；questions、suggestions、checks 不适用时返回空数组。不得声称 AI 候选已经被用户确认。`

function buildContext(story: StoryRecord, input: StoryAiInput): { context: Record<string, unknown>; preview: string[] } {
  const preview = ['故事核心表述', '当前任务指令']
  const context: Record<string, unknown> = {
    project: { title: story.title, entryType: story.entryType, status: story.status, creationMode: story.creationMode },
    core: story.core,
    instruction: input.instruction ?? ''
  }
  if (input.sendWorld) {
    context.worldAndCommercialCoordinates = { ...story.coordinates, worldTime: story.metadata.worldTime, location: story.metadata.location }
    preview.push('品牌阶段、章节、活动与任务坐标')
  }
  if (input.sendCharacterPrivate) {
    context.characters = story.characters.map((character) => ({ ...character, priorImpacts: story.impacts.filter((impact) => impact.characterId === character.characterId) }))
    preview.push('角色设定快照、成长影响与连续性约束')
  } else {
    context.characters = story.characters.map(({ characterName, assetLevel, storyWeight, isObserver }) => ({ characterName, assetLevel, storyWeight, isObserver }))
    preview.push('角色名称、资产等级与本次权重')
  }
  if (input.sendUnpublished || story.visibility === 'published') {
    context.storyText = story.storyText
    context.metadata = story.metadata
    preview.push(story.visibility === 'published' ? '故事正文与已公开信息' : '未公开故事正文与元数据')
  }
  if (input.sendHistory) {
    context.versionHistory = story.versions.slice(0, 10).map((version) => ({ kind: version.kind, version: version.version, content: version.content }))
    preview.push('最近 10 条历史版本')
  }
  if (input.sendProduct) {
    context.productAssociation = story.productAssociation
    preview.push('商品关联资料')
  }
  if (['storyboard_generate', 'storyboard_timing', 'handoff_organize'].includes(input.taskType)) {
    context.storyboard = story.storyboard
    preview.push('现有分镜')
  }
  return { context, preview }
}

export class NarrativeAiService {
  constructor(private readonly adapter: OpenAiCompatibleAdapter) {}

  async run(
    story: StoryRecord,
    input: StoryAiInput,
    profile: StoredApiProfile,
    prompt: { version: number; content: string }
  ): Promise<{ result: StoryAiResult; rawOutput: string; repaired: boolean; preview: string[] }> {
    const apiKey = decryptApiKey(profile)
    const { context, preview } = buildContext(story, input)
    const system = `你是“镜·界品牌叙事仪表台”的受限协作模型。固定流程、状态和最终决定权属于用户。
故事必须能脱离商品独立成立；商品不能解决人物精神问题；单条目标时长不超过 30 秒。
当前任务：${prompt.content}
${OUTPUT_CONTRACT}`
    const first = await this.adapter.completeWithRaw({ profile, apiKey, system, user: JSON.stringify(context) })
    const parsed = storyAiResultSchema.safeParse(first.value)
    if (parsed.success) return { result: parsed.data, rawOutput: first.rawContent, repaired: false, preview }

    const repairSystem = `你只负责修复 JSON 结构，不新增内容、不改变含义。${OUTPUT_CONTRACT}`
    const repairUser = JSON.stringify({ validationIssues: parsed.error.issues.slice(0, 8), original: first.rawContent.slice(0, 80_000) })
    try {
      const repaired = await this.adapter.completeWithRaw({ profile: { ...profile, temperature: 0 }, apiKey, system: repairSystem, user: repairUser })
      const repairedParsed = storyAiResultSchema.safeParse(repaired.value)
      if (!repairedParsed.success) throw new Error(`修复后的结构仍不符合约定：${repairedParsed.error.issues[0]?.message ?? '未知错误'}`)
      return { result: repairedParsed.data, rawOutput: `${first.rawContent}\n\n--- JSON REPAIR ---\n${repaired.rawContent}`, repaired: true, preview }
    } catch (error) {
      const wrapped = new Error(`模型返回结构校验失败，自动修复一次后仍不可用：${publicError(error)}`) as Error & { rawOutput?: string; preview?: string[] }
      wrapped.rawOutput = first.rawContent
      wrapped.preview = preview
      throw wrapped
    }
  }
}

export function storyAiErrorDetails(error: unknown): { message: string; rawOutput: string; preview: string[] } {
  const typed = error as Error & { rawOutput?: string; preview?: string[] }
  return { message: publicError(error), rawOutput: typed.rawOutput ?? '', preview: typed.preview ?? [] }
}
