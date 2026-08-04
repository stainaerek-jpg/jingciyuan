import { afterEach, describe, expect, it } from 'vitest'
import { AppDatabase } from './database'

let database: AppDatabase | undefined

afterEach(() => database?.close())

describe('SQLite character persistence', () => {
  it('creates all eight stages and preserves later content when an earlier confirmation changes', () => {
    database = new AppDatabase(':memory:')
    const created = database.createCharacter({ name: '测试角色', entryType: 'blank' })
    expect(created.stages).toHaveLength(8)

    database.saveStage({
      characterId: created.id,
      stageId: 'seed',
      answers: { origin: '第一次答案' },
      confirmed: { origin: '第一次答案' },
      summary: '第一次种子',
      status: 'completed'
    })
    database.saveStage({
      characterId: created.id,
      stageId: 'appearance',
      answers: { visualAnchor: '窄框眼镜' },
      confirmed: { visualAnchor: '窄框眼镜' },
      summary: '窄框眼镜是视觉锚点',
      status: 'completed'
    })
    const changed = database.saveStage({
      characterId: created.id,
      stageId: 'seed',
      answers: { origin: '修改后的答案' },
      confirmed: { origin: '修改后的答案' },
      summary: '修改后的种子',
      status: 'completed'
    })

    const appearance = changed.stages.find((stage) => stage.stageId === 'appearance')
    expect(appearance?.status).toBe('affected')
    expect(appearance?.confirmed.visualAnchor).toBe('窄框眼镜')
  })

  it('duplicates formal content without reusing the character id', () => {
    database = new AppDatabase(':memory:')
    const created = database.createCharacter({ name: '原角色', entryType: 'sentence', seedText: '一句描述' })
    const duplicate = database.duplicateCharacter(created.id)
    expect(duplicate.id).not.toBe(created.id)
    expect(duplicate.name).toBe('原角色 副本')
    expect(duplicate.stages[0].answers.origin).toBe('一句描述')
  })

  it('persists extended OpenAI-compatible provider settings without exposing the key', () => {
    database = new AppDatabase(':memory:')
    const saved = database.saveApiProfile({ providerName: 'DeepSeek', baseUrl: 'https://api.deepseek.com', model: 'deepseek-v4-flash',
      timeoutMs: 30000, maxTokens: 2400, temperature: 0.4, streamEnabled: true,
      customHeaders: { 'X-Project': 'mirror-world' }, systemPromptVersion: 'brand-v2', enabled: true, isDefault: true },
    'encrypted-value', '1234')
    expect(saved.keyMask).toBe('••••••••••••1234')
    expect(saved.customHeaders).toEqual({ 'X-Project': 'mirror-world' })
    expect(saved.streamEnabled).toBe(true)
    expect(saved.systemPromptVersion).toBe('brand-v2')
  })
})
