import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  nativeImage: {
    createFromPath: (path: string) => {
      const empty = path.includes('损坏')
      const thumbFail = path.includes('缩略图失败')
      const bitmap = Buffer.alloc(9 * 8 * 4, 120)
      return {
        isEmpty: () => empty,
        getSize: () => ({ width: 640, height: 480 }),
        resize: () => ({
          getSize: () => ({ width: 320, height: 240 }),
          toBitmap: () => bitmap,
          toPNG: () => { if (thumbFail) throw new Error('模拟缩略图故障'); return Buffer.from('png-preview') }
        })
      }
    }
  },
  shell: { openPath: vi.fn(async () => '') }
}))

import { AppDatabase } from './database'
import { HubDatabase } from './hub-database'
import { HubService } from './hub-service'

const roots: string[] = []
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }) })

async function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'ygl-hub-service-')); roots.push(root)
  const dbPath = join(root, 'app.sqlite'); const storage = join(root, '用户 数据', 'storage')
  const app = new AppDatabase(dbPath); const database = new HubDatabase(dbPath); const service = new HubService(database, storage)
  await service.initialize()
  return { root, app, database, service }
}

describe('HubService files', () => {
  it('scans recursive Chinese and spaced paths while excluding its own storage', async () => {
    const { root, app, database, service } = await fixture()
    const inbox = join(root, '中文 收件箱', '下一层'); mkdirSync(inbox, { recursive: true })
    for (const name of ['图 一.PNG', '动画.gif', '网页.webp', '忽略.svg']) writeFileSync(join(inbox, name), name)
    writeFileSync(join(service.originalsRoot, 'YGL-internal.png'), 'internal')
    const result = await service.scan([join(root, '中文 收件箱'), service.storageRoot])
    expect(result.items.map((item) => item.filename)).toEqual(['动画.gif', '图 一.PNG', '网页.webp'])
    expect(result.skippedStorage).toBe(1)
    database.close(); app.close()
  })

  it('supports copy, move, index, exact duplicate and thumbnail-failure recovery', async () => {
    const { root, app, database, service } = await fixture()
    const inbox = join(root, '导入 文件'); mkdirSync(inbox, { recursive: true })
    const copied = join(inbox, '复制.png'); const duplicate = join(inbox, '重复.jpg')
    const indexed = join(inbox, '仅索引.webp'); const moved = join(inbox, '移动.gif'); const bad = join(inbox, '损坏.png'); const thumbFail = join(inbox, '缩略图失败.png'); const nextVersion = join(inbox, '版本 二.png')
    writeFileSync(copied, 'same'); writeFileSync(duplicate, 'same'); writeFileSync(indexed, 'index'); writeFileSync(moved, 'move'); writeFileSync(bad, 'bad'); writeFileSync(thumbFail, 'thumb-fail'); writeFileSync(nextVersion, 'next-version')

    const copyResult = await service.importFiles({ paths: [copied], mode: 'copy', category: '测试' })
    expect(copyResult.success).toBe(1); expect(existsSync(copied)).toBe(true)
    expect(await service.previewDataUrl(database.getAsset(copyResult.items[0].assetId!).previewFileId!)).toMatch(/^data:image\/png;base64,/)
    expect((await service.addVersion(copyResult.items[0].assetId!, nextVersion, 'copy')).asset.versions).toHaveLength(2)
    const duplicateResult = await service.importFiles({ paths: [duplicate], mode: 'copy' })
    expect(duplicateResult.duplicate).toBe(1); expect(database.listAssets()).toHaveLength(1)
    const indexResult = await service.importFiles({ paths: [indexed], mode: 'index' })
    expect(indexResult.success).toBe(1)
    expect(database.getAsset(indexResult.items[0].assetId!).versions[0].files.find((file) => file.role === 'original')?.absolutePath).toBe(indexed)
    const moveResult = await service.importFiles({ paths: [moved], mode: 'move' })
    expect(moveResult.success).toBe(1); expect(existsSync(moved)).toBe(false)
    const corrupted = await service.importFiles({ paths: [bad], mode: 'copy' })
    expect(corrupted.failed).toBe(1); expect(existsSync(bad)).toBe(true)
    const warning = await service.importFiles({ paths: [thumbFail], mode: 'copy' })
    expect(warning.warning).toBe(1)
    expect(database.getAsset(warning.items[0].assetId!).versions[0].files.some((file) => file.role === 'original')).toBe(true)
    database.close(); app.close()
  })
})
