import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it } from 'vitest'
import { AppDatabase } from './database'
import { HubDatabase } from './hub-database'

const roots: string[] = []
function tempRoot(): string { const root = mkdtempSync(join(tmpdir(), 'ygl-hub-')); roots.push(root); return root }
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }) })

function file(role: 'original' | 'thumbnail' | 'preview', hash: string, path: string) {
  return { role, relativePath: path, filename: path, mimeType: 'image/png', byteSize: 16, width: 2, height: 2, sha256: hash, perceptualHash: role === 'original' ? '0000000000000000' : undefined }
}

describe('HubDatabase migration and records', () => {
  it('upgrades an existing character database idempotently and preserves old data', () => {
    const root = tempRoot(); const path = join(root, 'app.sqlite')
    const app = new AppDatabase(path)
    const character = app.createCharacter({ name: '迁移角色', entryType: 'blank' })
    const hub = new HubDatabase(path)
    const first = hub.characterSummaries(app.listCharacters())
    expect(first).toHaveLength(1)
    expect(first[0].publicId).toBe('CHR000001')
    expect(app.getCharacter(character.id).stages).toHaveLength(8)
    expect(hub.schemaVersion()).toBe(1)
    hub.close()

    const second = new HubDatabase(path)
    expect(second.characterSummaries(app.listCharacters())[0].publicId).toBe('CHR000001')
    expect(second.integrity()).toBe('ok')
    second.close(); app.close()
  })

  it('rolls back all hub DDL when migration fails', () => {
    const root = tempRoot(); const path = join(root, 'broken.sqlite')
    const raw = new DatabaseSync(path)
    raw.exec('CREATE TABLE characters (id TEXT PRIMARY KEY)')
    raw.close()
    expect(() => new HubDatabase(path)).toThrow()
    const verify = new DatabaseSync(path)
    const names = verify.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((row) => (row as { name: string }).name)
    expect(names).toEqual(['characters'])
    verify.close()
  })

  it('creates searchable soft-deletable assets and idempotent character versions', () => {
    const root = tempRoot(); const path = join(root, 'app.sqlite')
    const app = new AppDatabase(path); const character = app.createCharacter({ name: '角色甲', entryType: 'blank' })
    const hub = new HubDatabase(path)
    const asset = hub.createAsset({ title: '中文 文件', category: '角色立绘', source: '测试', managedMode: 'copy', original: file('original', 'a'.repeat(64), 'originals/a.png'), thumbnail: file('thumbnail', 'b'.repeat(64), 'thumbnails/a.png') })
    expect(asset.assetNo).toBe('AST000001')
    expect(hub.findBySha('a'.repeat(64))?.assetId).toBe(asset.id)
    hub.updateAsset({ id: asset.id, status: 'confirmed', rating: 5, tags: ['立绘', '角色'], skuRefs: ['SKU-001'], characterIds: [character.id], notes: '已确认' })
    expect(hub.search({ query: 'SKU-001' })[0].assetNo).toBe('AST000001')
    expect(hub.search({ characterName: '角色甲' })).toHaveLength(1)
    expect(hub.listAssets({ tag: '立绘' })).toHaveLength(1)
    const version = hub.addAssetVersion(asset.id, { managedMode: 'copy', original: file('original', 'c'.repeat(64), 'originals/c.png'), preview: file('preview', 'd'.repeat(64), 'previews/c.png') })
    expect(version.duplicate).toBe(false); expect(version.asset.versions).toHaveLength(2)
    expect(hub.addAssetVersion(asset.id, { managedMode: 'copy', original: file('original', 'c'.repeat(64), 'originals/c.png') }).duplicate).toBe(true)
    const best = hub.setBestVersion(asset.id, version.asset.versions[0].id)
    expect(best.versions.filter((item) => item.isBest)).toHaveLength(1)
    const first = hub.saveCharacterVersion(app.getCharacter(character.id))
    const duplicate = hub.saveCharacterVersion(app.getCharacter(character.id))
    expect(first.status).toBe('created'); expect(duplicate.status).toBe('duplicate')
    expect(hub.migrationPreview(app.listCharacters()).alreadyImported).toBe(1)
    hub.softDelete(asset.id)
    expect(hub.listAssets()).toHaveLength(0)
    hub.close(); app.close()
  })

  it('creates an online SQLite backup that passes integrity check', async () => {
    const root = tempRoot(); const path = join(root, 'app.sqlite'); const backupPath = join(root, 'backup.sqlite')
    const app = new AppDatabase(path); app.createCharacter({ name: '备份角色', entryType: 'blank' })
    const hub = new HubDatabase(path)
    expect(await hub.backupTo(backupPath)).toBeGreaterThan(0)
    expect(existsSync(backupPath)).toBe(true)
    const copy = new DatabaseSync(backupPath, { readOnly: true })
    expect((copy.prepare('PRAGMA integrity_check').get() as { integrity_check: string }).integrity_check).toBe('ok')
    expect(Number((copy.prepare('SELECT COUNT(*) AS count FROM characters').get() as { count: number }).count)).toBe(1)
    copy.close(); hub.close(); app.close()
  })
})
