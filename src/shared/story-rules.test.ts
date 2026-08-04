import { describe, expect, it } from 'vitest'
import { EMPTY_PRODUCT_ASSOCIATION, EMPTY_STORY_CORE } from './story-defaults'
import { runLocalStoryChecks } from './story-rules'

describe('story independence rules', () => {
  it('flags product-led emotional resolution and purchase endings', () => {
    const checks = runLocalStoryChecks('她换上眼镜后彻底获得自信，立即购买。', {
      ...EMPTY_STORY_CORE, action: '换上眼镜', subtleChange: '从此再也不自卑'
    }, { ...EMPTY_PRODUCT_ASSOCIATION, product: '测试镜框', survivesRemoval: false })
    expect(checks.find((check) => check.id === 'product-growth')?.verdict).toBe('deviation')
    expect(checks.find((check) => check.id === 'purchase-ending')?.verdict).toBe('deviation')
    expect(checks.find((check) => check.id === 'remove-product')?.verdict).toBe('deviation')
  })

  it('keeps a small character action independent from a product', () => {
    const checks = runLocalStoryChecks('她在门口停了一秒，转身把没说完的话写在便签上。', {
      ...EMPTY_STORY_CORE, action: '写下一张便签', subtleChange: '第一次允许对方稍后再理解她'
    }, EMPTY_PRODUCT_ASSOCIATION)
    expect(checks.find((check) => check.id === 'state-change')?.verdict).toBe('pass')
    expect(checks.find((check) => check.id === 'product-growth')?.verdict).toBe('pass')
  })
})
