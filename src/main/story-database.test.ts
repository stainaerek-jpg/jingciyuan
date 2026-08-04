import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { EMPTY_PRODUCT_ASSOCIATION, EMPTY_STORY_COORDINATES, EMPTY_STORY_CORE, EMPTY_STORY_METADATA } from '../shared/story-defaults'
import type { StoryboardShot } from '../shared/story-types'
import { AppDatabase } from './database'
import { StoryDatabase } from './story-database'

let directory = ''
let characters: AppDatabase | undefined
let stories: StoryDatabase | undefined

afterEach(() => {
  stories?.close()
  characters?.close()
  if (directory) rmSync(directory, { recursive: true, force: true })
  directory = ''
  stories = undefined
  characters = undefined
})

function setup(): { characterId: string } {
  directory = mkdtempSync(join(tmpdir(), 'yuguangli-story-'))
  const path = join(directory, 'test.sqlite')
  characters = new AppDatabase(path)
  const character = characters.createCharacter({ name: '白榆', entryType: 'sentence', seedText: '习惯把没说完的话写在纸上。' })
  stories = new StoryDatabase(path, characters)
  return { characterId: character.id }
}

function shot(id: string, order: number, duration: number): StoryboardShot {
  return { id, order, shotNumber: '', startTime: 0, duration, visual: `画面 ${order + 1}`, scene: '门口', characters: '白榆',
    action: '停下', expression: '犹豫', shotSize: '中景', cameraMovement: '固定', dialogue: '', narration: '', ambience: '风声',
    soundEffect: '', musicState: '克制', musicChange: '', transition: '切', productAppears: false, productMethod: '',
    requiredAssets: '便签', productionNotes: '' }
}

describe('narrative local-first workflow', () => {
  it('goes from an idea to confirmed impact, storyboard and read-only handoff', () => {
    const { characterId } = setup()
    const created = stories!.createStory({ title: '门口的便签', entryType: 'idea', initialIdea: '她在门口停下。', characterIds: [characterId] })
    const saved = stories!.saveStory({ id: created.id, title: created.title, status: 'archived', creationMode: 'manual', visibility: 'reserve',
      coordinates: { ...EMPTY_STORY_COORDINATES, initialIdea: '她在门口停下。' },
      core: { ...EMPTY_STORY_CORE, protagonist: '白榆', startState: '想解释却开不了口', externalEvent: '对方准备离开',
        internalQuestion: '她是否愿意留下真实想法', action: '写下一张便签', subtleChange: '第一次允许解释晚一点发生',
        audienceEmotion: '被轻轻理解', whyTell: '一次小行动让关系没有立即关闭', statement: '一个说不出口的人，在对方离开前写下一张便签，因此第一次允许解释晚一点发生。' },
      coreLocked: true, storyText: '她在门口停了一秒，写下便签，塞进即将合上的门缝。', summary: '一张便签让告别留下余地。',
      metadata: EMPTY_STORY_METADATA, characters: created.characters.map(({ characterId, characterName, assetLevel, storyWeight, isObserver, snapshotSummary }) => ({ characterId, characterName, assetLevel, storyWeight, isObserver, snapshotSummary })),
      productAssociation: EMPTY_PRODUCT_ASSOCIATION, checks: [] })
    expect(saved.coreVersion).toBe(2)
    expect(saved.storyVersion).toBe(2)
    expect(saved.checks.length).toBeGreaterThan(10)

    const impacted = stories!.saveImpact({ storyId: saved.id, characterId, characterName: '白榆', experience: '在告别前留下便签',
      beforeState: '沉默退开', afterState: '允许解释延后', cognitionChange: '开口不是唯一表达方式', actionChange: '主动留下文字',
      relationshipChange: '关系没有立即关闭', newMemory: '门缝里的便签', unresolved: '对方是否会回应', publicInfoChange: '观众知道她会写便签',
      continuityConstraints: '后续不能让她忘记自己曾主动留下文字', confirmed: true })
    expect(impacted.impacts[0].confirmed).toBe(true)

    const boarded = stories!.saveStoryboard({ storyId: saved.id, status: 'confirmed', shots: [shot('s1', 0, 12), shot('s2', 1, 20)] })
    expect(boarded.storyboard.shots[1].startTime).toBe(12)
    expect(boarded.storyboard.shots.reduce((sum, value) => sum + value.duration, 0)).toBe(32)

    const handed = stories!.generateHandoff(saved.id)
    expect(handed.status).toBe('in_production')
    expect(handed.readOnly).toBe(true)
    expect(handed.handoff?.content.totalDuration).toBe(32)
    expect(() => stories!.saveStory({ ...saved, characters: saved.characters })).toThrow('只读')
  })

  it('does not write observer-layer growth records', () => {
    const { characterId } = setup()
    const created = stories!.createStory({ title: '观察者', entryType: 'continue_character', characterIds: [characterId] })
    const withObserver = stories!.saveStory({ id: created.id, title: created.title, status: 'story_draft', creationMode: 'manual', visibility: 'unpublished',
      coordinates: EMPTY_STORY_COORDINATES, core: EMPTY_STORY_CORE, coreLocked: false, storyText: '', summary: '', metadata: EMPTY_STORY_METADATA,
      characters: created.characters.map((value) => ({ characterId: value.characterId, characterName: value.characterName, assetLevel: value.assetLevel,
        storyWeight: value.storyWeight, isObserver: true, snapshotSummary: value.snapshotSummary })), productAssociation: EMPTY_PRODUCT_ASSOCIATION, checks: [] })
    expect(() => stories!.saveImpact({ storyId: withObserver.id, characterId, characterName: '白榆', experience: '', beforeState: '', afterState: '',
      cognitionChange: '', actionChange: '', relationshipChange: '', newMemory: '', unresolved: '', publicInfoChange: '', continuityConstraints: '', confirmed: true }))
      .toThrow('观察层')
  })

  it('versions prompt templates and copies a historical story version', () => {
    const { characterId } = setup()
    const prompts = stories!.listPrompts()
    expect(prompts).toHaveLength(13)
    const current = prompts.find((prompt) => prompt.taskType === 'story_generate')!
    const savedPrompt = stories!.savePrompt('story_generate', `${current.content}\n保持结尾停留一秒。`)
    expect(savedPrompt.version).toBe(2)
    expect(savedPrompt.versions).toHaveLength(2)

    const created = stories!.createStory({ title: '版本故事', entryType: 'idea', characterIds: [characterId] })
    const saved = stories!.saveStory({ id: created.id, title: created.title, status: 'story_draft', creationMode: 'manual', visibility: 'unpublished',
      coordinates: EMPTY_STORY_COORDINATES, core: { ...EMPTY_STORY_CORE, action: '抬头', subtleChange: '看见一束光' }, coreLocked: false,
      storyText: '第一版正文', summary: '第一版', metadata: EMPTY_STORY_METADATA,
      characters: created.characters.map(({ characterId, characterName, assetLevel, storyWeight, isObserver, snapshotSummary }) => ({ characterId, characterName, assetLevel, storyWeight, isObserver, snapshotSummary })),
      productAssociation: EMPTY_PRODUCT_ASSOCIATION, checks: [] })
    const storyVersion = saved.versions.find((version) => version.kind === 'story')!
    const copy = stories!.copyVersion(saved.id, storyVersion.id)
    expect(copy.id).not.toBe(saved.id)
    expect(copy.storyText).toBe('第一版正文')
    expect(copy.readOnly).toBe(false)
  })
})
