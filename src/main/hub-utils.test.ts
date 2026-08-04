import { describe, expect, it } from 'vitest'
import { differenceHash, isSupportedImageExtension, perceptualSimilarity } from './hub-utils'

describe('hub image helpers', () => {
  it('accepts the locked image formats', () => {
    for (const extension of ['.png', '.JPG', '.jpeg', '.webp', '.gif']) expect(isSupportedImageExtension(extension)).toBe(true)
    expect(isSupportedImageExtension('.svg')).toBe(false)
  })

  it('separates exact, near and unrelated hashes', () => {
    expect(perceptualSimilarity('0000000000000000', '0000000000000000')).toBe(1)
    expect(perceptualSimilarity('0000000000000000', '0000000000000001')).toBeCloseTo(63 / 64)
    expect(perceptualSimilarity('0000000000000000', 'ffffffffffffffff')).toBe(0)
    expect(perceptualSimilarity('bad', 'hash')).toBe(0)
  })

  it('creates a deterministic 64-bit difference hash', () => {
    const bitmap = Buffer.alloc(9 * 8 * 4)
    for (let y = 0; y < 8; y += 1) for (let x = 0; x < 9; x += 1) {
      const offset = (y * 9 + x) * 4
      bitmap[offset] = bitmap[offset + 1] = bitmap[offset + 2] = 255 - x * 20
      bitmap[offset + 3] = 255
    }
    expect(differenceHash(bitmap)).toBe('ffffffffffffffff')
    expect(() => differenceHash(Buffer.alloc(1))).toThrow(/像素数据不足/)
  })
})
