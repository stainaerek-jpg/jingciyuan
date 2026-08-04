const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif'])

export function isSupportedImageExtension(extension: string): boolean {
  return IMAGE_EXTENSIONS.has(extension.toLowerCase())
}

export function perceptualSimilarity(left: string, right: string): number {
  if (!/^[0-9a-f]{16}$/i.test(left) || !/^[0-9a-f]{16}$/i.test(right)) return 0
  let xor = BigInt(`0x${left}`) ^ BigInt(`0x${right}`)
  let distance = 0
  while (xor) { distance += Number(xor & 1n); xor >>= 1n }
  return 1 - distance / 64
}

export function differenceHash(bitmap: Buffer): string {
  if (bitmap.length < 9 * 8 * 4) throw new Error('图片像素数据不足，无法计算感知哈希。')
  let bits = 0n
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      const a = (y * 9 + x) * 4; const b = (y * 9 + x + 1) * 4
      const lumA = bitmap[a + 2] * 0.299 + bitmap[a + 1] * 0.587 + bitmap[a] * 0.114
      const lumB = bitmap[b + 2] * 0.299 + bitmap[b + 1] * 0.587 + bitmap[b] * 0.114
      bits = (bits << 1n) | (lumA > lumB ? 1n : 0n)
    }
  }
  return bits.toString(16).padStart(16, '0')
}
