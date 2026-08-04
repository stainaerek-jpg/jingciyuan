import { net, safeStorage } from 'electron'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { aiStructuredResultSchema } from '../shared/schemas'
import { buildBasicSummary, STAGE_BY_ID, STAGES, stageIndex } from '../shared/stages'
import type { AiAction, AiAssistResponse, AiStructuredResult, CharacterRecord, ConflictItem, StageId } from '../shared/types'
import type { StoredApiProfile } from './database'

export interface ProviderRequest {
  profile: StoredApiProfile
  apiKey: string
  system: string
  user: string
}

export interface ProviderAdapter {
  complete(request: ProviderRequest): Promise<unknown>
}

export interface ProviderRawResponse {
  value: unknown
  rawContent: string
}

function chatEndpoint(baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, '')
  return base.endsWith('/chat/completions') ? base : `${base}/chat/completions`
}

function publicError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  const cause = error instanceof Error && 'cause' in error ? error.cause : undefined
  const causeMessage = cause instanceof Error ? cause.message : ''
  const combined = causeMessage && causeMessage !== message ? `${message}；底层原因：${causeMessage}` : message
  return combined
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [已隐藏]')
    .replace(/sk-[A-Za-z0-9_-]{8,}/gi, 'sk-[已隐藏]')
    .slice(0, 800)
}

function extractJson(content: string): unknown {
  const trimmed = content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try {
    return JSON.parse(trimmed)
  } catch {
    const start = trimmed.indexOf('{')
    const end = trimmed.lastIndexOf('}')
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1))
    throw new Error('模型没有返回可解析的 JSON。')
  }
}

export class OpenAiCompatibleAdapter implements ProviderAdapter {
  async complete(request: ProviderRequest): Promise<unknown> {
    return (await this.completeWithRaw(request)).value
  }

  async completeWithRaw({ profile, apiKey, system, user }: ProviderRequest): Promise<ProviderRawResponse> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), profile.timeout_ms)
    try {
      const customHeaders = (() => {
        try { return JSON.parse(profile.custom_headers_json || '{}') as Record<string, string> } catch { return {} }
      })()
      // Electron's Chromium network stack honors the user's Windows/session
      // proxy configuration. Node's global fetch does not reliably do so.
      const response = await net.fetch(chatEndpoint(profile.base_url), {
        method: 'POST',
        headers: {
          ...customHeaders,
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: profile.model,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user }
          ],
          temperature: profile.temperature,
          max_tokens: profile.max_tokens,
          response_format: { type: 'json_object' },
          stream: false
        }),
        signal: controller.signal
      })
      const rawText = await response.text()
      if (!response.ok) {
        let detail = rawText.slice(0, 500)
        try {
          const body = JSON.parse(rawText) as { error?: { message?: string } }
          detail = body.error?.message ?? detail
        } catch {
          // Keep the bounded response text.
        }
        throw new Error(`HTTP ${response.status}：${detail}`)
      }
      const body = JSON.parse(rawText) as { choices?: Array<{ message?: { content?: string } }> }
      const content = body.choices?.[0]?.message?.content
      if (!content) throw new Error('响应中没有 choices[0].message.content。')
      return { value: extractJson(content), rawContent: content }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw new Error(`请求超过 ${profile.timeout_ms} ms，已取消。`)
      throw new Error(publicError(error))
    } finally {
      clearTimeout(timer)
    }
  }
}

export function encryptApiKey(apiKey: string): { encrypted: string; suffix: string } {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('当前系统无法使用安全存储，应用不会以明文保存 API Key。')
  return {
    encrypted: safeStorage.encryptString(apiKey).toString('base64'),
    suffix: apiKey.slice(-4)
  }
}

export function decryptApiKey(profile: StoredApiProfile): string {
  if (!profile.encrypted_api_key) throw new Error('该配置尚未保存 API Key。')
  if (!safeStorage.isEncryptionAvailable()) throw new Error('当前系统无法解密 API Key。')
  return safeStorage.decryptString(Buffer.from(profile.encrypted_api_key, 'base64'))
}

const actionInstruction: Record<AiAction, string> = {
  followup: '基于当前缺口提出最多三个短追问，不要替用户作决定。',
  directions: '给出恰好三个差异明确的候选方向，每个方向说明为什么适合现有设定。',
  suggest: '根据所有已确认内容，为当前问题提供可编辑建议。',
  summarize: '只整理已有内容，不新增事实；summary 给出阶段摘要。',
  conflict: '检查已确认设定之间的真实冲突、含混或需要验证处；不要把正常的角色反差误判为冲突。',
  roleplay: '模拟当前情境下角色的台词与动作，并在 rationale 说明依据；不要把模拟结果写成已确认设定。'
}

function promptFor(character: CharacterRecord, stageId: StageId, action: AiAction, focus?: string): { system: string; user: string } {
  const current = character.stages.find((stage) => stage.stageId === stageId)
  if (!current) throw new Error('找不到当前阶段。')
  const confirmedContext = character.stages
    .filter((stage) => Object.keys(stage.confirmed).length > 0 || stage.summary)
    .map((stage) => ({ stage: STAGE_BY_ID[stage.stageId].title, confirmed: stage.confirmed, summary: stage.summary }))
  const system = `你是阶段式角色创建系统中的受限 AI 助手。固定流程由程序控制，你只能协助当前阶段“${STAGE_BY_ID[stageId].title}”。
用户拥有最终决定权。禁止覆盖已确认内容，禁止把候选描述成事实，禁止编造未提供的设定。
${actionInstruction[action]}
只返回一个 JSON 对象，不要 Markdown。必须符合：
{"title":"短标题","message":"说明","questions":["追问"],"suggestions":[{"id":"唯一短id","title":"方向名","content":"候选内容","tags":["标签"]}],"summary":"可选摘要","conflicts":[{"id":"唯一短id","severity":"info|warning|critical","title":"标题","description":"说明","stageIds":["seed|positioning|spirit|contradiction|appearance|glasses|expression|generation"],"suggestion":"处理建议"}],"roleplay":{"line":"台词","action":"动作","rationale":"依据"}}
不适用的数组返回 []，不适用的 roleplay 省略。`
  const user = JSON.stringify({
    characterName: character.name,
    confirmedContext,
    currentStage: STAGE_BY_ID[stageId],
    currentDraftAnswers: current.answers,
    focus: focus ?? ''
  })
  return { system, user }
}

function basicConflicts(character: CharacterRecord): ConflictItem[] {
  const conflicts: ConflictItem[] = []
  const positioning = character.stages.find((stage) => stage.stageId === 'positioning')
  const glasses = character.stages.find((stage) => stage.stageId === 'glasses')
  const productDirection = glasses?.confirmed.productDirection
  const materials = glasses?.confirmed.frameMaterial
  if (productDirection === '可直接转为常规商品' && Array.isArray(materials) && materials.includes('实验性材质')) {
    conflicts.push({
      id: randomUUID(),
      severity: 'warning',
      title: '商品化方向需要验证',
      description: '“可直接转为常规商品”与“实验性材质”并非必然冲突，但成本、供应链和量产稳定性尚未被验证。',
      stageIds: ['glasses'],
      suggestion: '保留设定，同时增加打样与供应链验证项。'
    })
  }
  if (typeof positioning?.confirmed.realityVsSymbol === 'number' && positioning.confirmed.realityVsSymbol > 80) {
    const useCases = positioning.confirmed.useCases
    if (Array.isArray(useCases) && useCases[0] === '商品与包装') {
      conflicts.push({
        id: randomUUID(),
        severity: 'info',
        title: '高象征角色的商品表达待验证',
        description: '角色偏强象征性，同时首要用途是商品与包装，需要确认消费者能否快速理解。',
        stageIds: ['positioning'],
        suggestion: '在不削弱个性的前提下准备一句更直接的外部解释。'
      })
    }
  }
  for (const stage of character.stages) {
    if (stageIndex(stage.stageId) > 0 && stage.status === 'completed') {
      const previous = character.stages[stageIndex(stage.stageId) - 1]
      if (previous.status === 'not_started') {
        conflicts.push({
          id: randomUUID(),
          severity: 'info',
          title: '前置信息尚未确认',
          description: `${STAGE_BY_ID[stage.stageId].title}已完成，但前一阶段${STAGE_BY_ID[previous.stageId].title}尚未开始。`,
          stageIds: [previous.stageId, stage.stageId],
          suggestion: '这不是错误；回看前一阶段，确认后续结论是否仍然成立。'
        })
      }
    }
  }
  return conflicts
}

export function basicAssist(character: CharacterRecord, stageId: StageId, action: AiAction, focus?: string): AiStructuredResult {
  const stage = STAGE_BY_ID[stageId]
  const current = character.stages.find((item) => item.stageId === stageId)
  if (!current) throw new Error('找不到当前阶段。')
  const unanswered = stage.questions.filter((question) => {
    const value = current.answers[question.id]
    return value === undefined || value === '' || value === null || (Array.isArray(value) && value.length === 0)
  })
  const suggestions = stage.resultLabels.slice(0, 3).map((label, index) => ({
    id: `basic-${stageId}-${index + 1}`,
    title: `${label}方向`,
    content: `围绕“${label}”补充一个具体选择，并用一个行为或场景验证它。`,
    tags: ['基础引导', stage.title]
  }))
  const roleplay = action === 'roleplay' ? {
    line: focus ? `（请先按你的理解写下：${focus}）` : '（请先写下你认为她会说的一句话。）',
    action: '基础模式不替角色生成台词，保留给用户手动定义。',
    rationale: '未调用模型，避免用通用模板假装成角色表达。'
  } : undefined
  return {
    title: action === 'conflict' ? '基础规则检查' : `${stage.title} · 基础引导`,
    message: action === 'summarize' ? buildBasicSummary(stageId, current.answers) : '当前未调用大模型。以下内容来自固定问题与本地规则，可继续完成流程。',
    questions: action === 'followup' ? unanswered.slice(0, 3).map((question) => question.prompt) : [],
    suggestions: ['directions', 'suggest'].includes(action) ? suggestions : [],
    summary: action === 'summarize' ? buildBasicSummary(stageId, current.answers) : undefined,
    conflicts: action === 'conflict' ? basicConflicts(character) : [],
    roleplay
  }
}

export async function assistWithFallback(
  character: CharacterRecord,
  stageId: StageId,
  action: AiAction,
  profile: StoredApiProfile | undefined,
  adapter: ProviderAdapter,
  focus?: string
): Promise<AiAssistResponse> {
  if (!profile || !profile.enabled) {
    return { mode: 'basic', result: basicAssist(character, stageId, action, focus), fallbackReason: '未启用可用的 AI 配置。' }
  }
  try {
    const apiKey = decryptApiKey(profile)
    const prompt = promptFor(character, stageId, action, focus)
    const raw = await adapter.complete({ profile, apiKey, ...prompt })
    const parsed = aiStructuredResultSchema.safeParse(raw)
    if (!parsed.success) throw new Error(`模型返回结构不符合约定：${parsed.error.issues[0]?.message ?? '未知校验错误'}`)
    return { mode: 'ai', result: parsed.data }
  } catch (error) {
    return {
      mode: 'basic',
      result: basicAssist(character, stageId, action, focus),
      fallbackReason: `AI 不可用，已自动切回基础引导：${publicError(error)}`
    }
  }
}

export async function testProfile(profile: StoredApiProfile, adapter: ProviderAdapter): Promise<string> {
  const apiKey = decryptApiKey(profile)
  const raw = await adapter.complete({
    profile: { ...profile, max_tokens: Math.min(profile.max_tokens, 128), temperature: 0 },
    apiKey,
    system: '你是 API 连接测试。只返回 JSON 对象，不要 Markdown 或解释。',
    user: '请原样返回这个 JSON 对象：{"ok":true}'
  })
  const parsed = z.record(z.string(), z.unknown()).safeParse(raw)
  if (!parsed.success) throw new Error('服务可访问，但连接测试没有返回 JSON 对象。')
  return `连接成功，模型 ${profile.model} 已返回可解析的 JSON。`
}

export { publicError }
