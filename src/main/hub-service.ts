import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, rename, stat, lstat, copyFile, unlink, writeFile, cp, rm } from 'node:fs/promises'
import { basename, extname, isAbsolute, join, normalize, relative, resolve, sep } from 'node:path'
import { nativeImage, shell } from 'electron'
import type {
  HubBackupRecord,
  HubImportRequest,
  HubImportResult,
  HubImportMode,
  HubInboxSource,
  HubScanItem,
  HubScanResult,
  HubSettings
} from '../shared/hub-types'
import type { CharacterRecord } from '../shared/types'
import { HubDatabase, type CreateAssetInput } from './hub-database'
import { differenceHash, isSupportedImageExtension, perceptualSimilarity } from './hub-utils'

const MIME_TYPES: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif'
}

function canonical(path: string): string {
  return normalize(resolve(path)).toLocaleLowerCase('en-US')
}

function toRelative(root: string, path: string): string {
  return relative(root, path).split(sep).join('/')
}

function parseJson<T>(value: string, fallback: T): T {
  try { return JSON.parse(value) as T } catch { return fallback }
}

export function isSupportedImage(path: string): boolean {
  return isSupportedImageExtension(extname(path))
}

async function sha256(path: string): Promise<string> {
  return createHash('sha256').update(await readFile(path)).digest('hex')
}

export class HubService {
  readonly originalsRoot: string
  readonly thumbnailsRoot: string
  readonly previewsRoot: string
  readonly backupsRoot: string
  readonly manifestsRoot: string

  constructor(readonly database: HubDatabase, readonly storageRoot: string, readonly knowledgeRoot?: string) {
    this.originalsRoot = join(storageRoot, 'originals')
    this.thumbnailsRoot = join(storageRoot, 'thumbnails')
    this.previewsRoot = join(storageRoot, 'previews')
    this.backupsRoot = join(storageRoot, 'backups')
    this.manifestsRoot = join(storageRoot, 'manifests')
  }

  async initialize(): Promise<void> {
    await Promise.all([this.originalsRoot, this.thumbnailsRoot, this.previewsRoot, this.backupsRoot, this.manifestsRoot].map((path) => mkdir(path, { recursive: true })))
  }

  settings(): HubSettings {
    return {
      storageRoot: this.storageRoot,
      inboxSources: this.database.getSetting<HubInboxSource[]>('inbox_sources', []),
      defaultImportMode: this.database.getSetting('default_import_mode', 'copy'),
      similarityThreshold: this.database.getSetting('similarity_threshold', 0.9),
      schemaVersion: this.database.schemaVersion()
    }
  }

  updateSettings(settings: Partial<HubSettings>): HubSettings {
    this.database.updateSettings(settings)
    return this.settings()
  }

  async revealStorage(): Promise<void> {
    const error = await shell.openPath(this.storageRoot)
    if (error) throw new Error(`无法打开中枢存储目录：${error}`)
  }

  async scan(paths?: string[]): Promise<HubScanResult> {
    const roots = (paths?.length ? paths : this.settings().inboxSources.filter((source) => source.enabled).map((source) => source.path))
      .map((path) => normalize(resolve(path)))
    const items: HubScanItem[] = []; const warnings: string[] = []
    let skippedSymlinks = 0; let skippedStorage = 0
    const storage = canonical(this.storageRoot)
    const walk = async (path: string): Promise<void> => {
      let info
      try { info = await lstat(path) } catch (error) { warnings.push(`${path}: ${error instanceof Error ? error.message : String(error)}`); return }
      if (info.isSymbolicLink()) { skippedSymlinks += 1; return }
      const current = canonical(path)
      if (current === storage || current.startsWith(`${storage}${sep}`)) { skippedStorage += 1; return }
      if (info.isDirectory()) {
        let entries
        try { entries = await readdir(path, { withFileTypes: true }) } catch (error) { warnings.push(`${path}: ${error instanceof Error ? error.message : String(error)}`); return }
        for (const entry of entries) await walk(join(path, entry.name))
        return
      }
      if (!info.isFile() || !isSupportedImage(path)) return
      items.push({ path: normalize(path), filename: basename(path), extension: extname(path).toLowerCase(), byteSize: info.size, modifiedAt: info.mtime.toISOString() })
    }
    for (const root of roots) await walk(root)
    items.sort((a, b) => a.path.localeCompare(b.path, 'zh-CN'))
    return { roots, items, skippedSymlinks, skippedStorage, warnings }
  }

  async importFiles(request: HubImportRequest): Promise<HubImportResult> {
    const jobId = this.database.createImportJob(request.mode, request.paths)
    const results: HubImportResult['items'] = []
    for (const sourcePath of request.paths) {
      try { results.push(await this.importOne(normalize(resolve(sourcePath)), request)) }
      catch (error) { results.push({ sourcePath, status: 'failed', message: error instanceof Error ? error.message : String(error) }) }
    }
    this.database.completeImportJob(jobId, results)
    return {
      jobId,
      success: results.filter((item) => item.status === 'success').length,
      duplicate: results.filter((item) => item.status === 'duplicate').length,
      failed: results.filter((item) => item.status === 'failed').length,
      warning: results.filter((item) => item.status === 'warning').length,
      items: results
    }
  }

  private async importOne(sourcePath: string, request: HubImportRequest): Promise<HubImportResult['items'][number]> {
    if (!isSupportedImage(sourcePath)) throw new Error('不支持的文件类型；仅接受 PNG、JPG、JPEG、WebP 和 GIF。')
    const sourceInfo = await stat(sourcePath)
    if (!sourceInfo.isFile()) throw new Error('导入路径不是普通文件。')
    const sourceHash = await sha256(sourcePath)
    const duplicate = this.database.findBySha(sourceHash)
    if (duplicate) return { sourcePath, status: 'duplicate', duplicateAssetId: duplicate.assetId, message: `与 ${duplicate.assetNo} 完全重复，未再次复制。` }

    const image = nativeImage.createFromPath(sourcePath)
    if (image.isEmpty()) throw new Error('图片损坏或当前 Electron 无法解码。')
    const size = image.getSize()
    const phash = differenceHash(image.resize({ width: 9, height: 8, quality: 'good' }).toBitmap())
    const threshold = this.settings().similarityThreshold
    const similar = this.database.perceptualHashes().map((candidate) => ({ assetId: candidate.assetId, similarity: perceptualSimilarity(phash, candidate.hash) }))
      .filter((candidate) => candidate.similarity >= threshold).sort((a, b) => b.similarity - a.similarity).slice(0, 20)

    const extension = extname(sourcePath).toLowerCase()
    const token = `YGL-${new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14)}-${sourceHash.slice(0, 10)}`
    const managedPath = join(this.originalsRoot, `${token}${extension}`)
    let originalPath = sourcePath
    const createdPaths: string[] = []
    if (request.mode !== 'index') {
      const partial = `${managedPath}.${randomUUID()}.partial`
      await copyFile(sourcePath, partial)
      const copiedHash = await sha256(partial)
      if (copiedHash !== sourceHash) { await unlink(partial).catch(() => undefined); throw new Error('复制后的 SHA-256 校验失败，源文件保持不变。') }
      await rename(partial, managedPath)
      createdPaths.push(managedPath); originalPath = managedPath
    }

    let thumbnailInput: CreateAssetInput['thumbnail']
    let previewInput: CreateAssetInput['preview']
    let thumbnailWarning = ''
    try {
      const thumbnailPath = join(this.thumbnailsRoot, `${token}-thumb.png`)
      const previewPath = join(this.previewsRoot, `${token}-preview.png`)
      const thumb = image.resize({ width: 320, height: 320, quality: 'good' }).toPNG()
      const preview = image.resize({ width: 1440, height: 1440, quality: 'best' }).toPNG()
      await writeFile(thumbnailPath, thumb); await writeFile(previewPath, preview)
      createdPaths.push(thumbnailPath, previewPath)
      thumbnailInput = { role: 'thumbnail', relativePath: toRelative(this.storageRoot, thumbnailPath), filename: basename(thumbnailPath), mimeType: 'image/png', byteSize: thumb.byteLength, width: image.resize({ width: 320, height: 320 }).getSize().width, height: image.resize({ width: 320, height: 320 }).getSize().height, sha256: createHash('sha256').update(thumb).digest('hex') }
      previewInput = { role: 'preview', relativePath: toRelative(this.storageRoot, previewPath), filename: basename(previewPath), mimeType: 'image/png', byteSize: preview.byteLength, width: image.resize({ width: 1440, height: 1440 }).getSize().width, height: image.resize({ width: 1440, height: 1440 }).getSize().height, sha256: createHash('sha256').update(preview).digest('hex') }
    } catch (error) {
      thumbnailWarning = `原图已保留，但缩略图生成失败：${error instanceof Error ? error.message : String(error)}`
    }

    try {
      const asset = this.database.createAsset({
        title: basename(sourcePath, extension), category: request.category || '未分类', source: request.source || sourcePath,
        managedMode: request.mode,
        original: {
          role: 'original',
          relativePath: request.mode === 'index' ? undefined : toRelative(this.storageRoot, originalPath),
          absolutePath: request.mode === 'index' ? normalize(sourcePath) : undefined,
          filename: basename(originalPath), mimeType: MIME_TYPES[extension], byteSize: sourceInfo.size,
          width: size.width, height: size.height, sha256: sourceHash, perceptualHash: phash
        },
        thumbnail: thumbnailInput, preview: previewInput, similar
      })
      if (request.mode === 'move') {
        try { await unlink(sourcePath) } catch (error) { thumbnailWarning = `${thumbnailWarning ? `${thumbnailWarning}；` : ''}托管副本已验证，但源文件未能删除：${error instanceof Error ? error.message : String(error)}` }
      }
      return { sourcePath, status: thumbnailWarning ? 'warning' : 'success', assetId: asset.id, assetNo: asset.assetNo, message: thumbnailWarning || (similar.length ? `导入成功；发现 ${similar.length} 个视觉相似候选。` : '导入成功。') }
    } catch (error) {
      for (const path of createdPaths) await unlink(path).catch(() => undefined)
      throw error
    }
  }

  async addVersion(assetId: string, sourcePath: string, mode: HubImportMode): Promise<{ asset: ReturnType<HubDatabase['getAsset']>; duplicate: boolean }> {
    const normalized = normalize(resolve(sourcePath))
    if (!isSupportedImage(normalized)) throw new Error('不支持的版本文件类型。')
    const sourceInfo = await stat(normalized); const sourceHash = await sha256(normalized)
    const image = nativeImage.createFromPath(normalized)
    if (image.isEmpty()) throw new Error('图片损坏或当前 Electron 无法解码。')
    const size = image.getSize(); const phash = differenceHash(image.resize({ width: 9, height: 8, quality: 'good' }).toBitmap())
    const extension = extname(normalized).toLowerCase(); const token = `YGL-V-${Date.now()}-${sourceHash.slice(0, 10)}`
    const createdPaths: string[] = []; let originalPath = normalized
    if (mode !== 'index') {
      originalPath = join(this.originalsRoot, `${token}${extension}`); const partial = `${originalPath}.${randomUUID()}.partial`
      await copyFile(normalized, partial)
      if (await sha256(partial) !== sourceHash) { await unlink(partial).catch(() => undefined); throw new Error('版本复制后的 SHA-256 校验失败。') }
      await rename(partial, originalPath); createdPaths.push(originalPath)
    }
    let thumbnail: CreateAssetInput['thumbnail']; let preview: CreateAssetInput['preview']
    try {
      const thumbPath = join(this.thumbnailsRoot, `${token}-thumb.png`); const previewPath = join(this.previewsRoot, `${token}-preview.png`)
      const thumb = image.resize({ width: 320, height: 320, quality: 'good' }).toPNG(); const previewBytes = image.resize({ width: 1440, height: 1440, quality: 'best' }).toPNG()
      await writeFile(thumbPath, thumb); await writeFile(previewPath, previewBytes); createdPaths.push(thumbPath, previewPath)
      thumbnail = { role: 'thumbnail', relativePath: toRelative(this.storageRoot, thumbPath), filename: basename(thumbPath), mimeType: 'image/png', byteSize: thumb.byteLength, width: 320, height: 320, sha256: createHash('sha256').update(thumb).digest('hex') }
      preview = { role: 'preview', relativePath: toRelative(this.storageRoot, previewPath), filename: basename(previewPath), mimeType: 'image/png', byteSize: previewBytes.byteLength, width: 1440, height: 1440, sha256: createHash('sha256').update(previewBytes).digest('hex') }
    } catch (error) { this.database.log('thumbnail_failed', 'asset', assetId, { sourcePath: normalized, message: error instanceof Error ? error.message : String(error) }, 'warning') }
    try {
      const result = this.database.addAssetVersion(assetId, { managedMode: mode, original: { role: 'original', relativePath: mode === 'index' ? undefined : toRelative(this.storageRoot, originalPath), absolutePath: mode === 'index' ? normalized : undefined, filename: basename(originalPath), mimeType: MIME_TYPES[extension], byteSize: sourceInfo.size, width: size.width, height: size.height, sha256: sourceHash, perceptualHash: phash }, thumbnail, preview })
      if (result.duplicate) for (const path of createdPaths) await unlink(path).catch(() => undefined)
      else if (mode === 'move') await unlink(normalized).catch((error) => this.database.log('move_source_delete_failed', 'asset', assetId, { sourcePath: normalized, message: String(error) }, 'warning'))
      return result
    } catch (error) { for (const path of createdPaths) await unlink(path).catch(() => undefined); throw error }
  }

  async previewDataUrl(fileId: string): Promise<string> {
    const file = this.database.fileById(fileId)
    const path = file.relativePath ? join(this.storageRoot, ...file.relativePath.split('/')) : file.absolutePath
    if (!path || !isAbsolute(path)) throw new Error('资产文件路径无效。')
    const bytes = await readFile(path)
    return `data:${file.mimeType};base64,${bytes.toString('base64')}`
  }

  async createBackup(): Promise<HubBackupRecord> {
    const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14)
    const id = `BKP-${stamp}-${randomUUID().slice(0, 8)}`
    const databasePath = join(this.backupsRoot, `${id}.sqlite`)
    await this.database.backupTo(databasePath)
    const integrity = await this.databaseIntegrityAt(databasePath)
    if (integrity !== 'ok') { await unlink(databasePath).catch(() => undefined); throw new Error(`备份完整性检查失败：${integrity}`) }
    const info = await stat(databasePath)
    const manifestPath = join(this.manifestsRoot, `${id}.json`)
    let knowledgePath: string | undefined
    let knowledgeFiles: number | undefined
    if (this.knowledgeRoot) {
      knowledgePath = join(this.backupsRoot, `${id}-brand-os`)
      try {
        await cp(this.knowledgeRoot, knowledgePath, { recursive: true, errorOnExist: true })
        knowledgeFiles = await this.countFiles(knowledgePath)
      } catch (error) {
        await unlink(databasePath).catch(() => undefined)
        await rm(knowledgePath, { recursive: true, force: true }).catch(() => undefined)
        throw new Error(`Brand OS 知识文件备份失败：${error instanceof Error ? error.message : String(error)}`)
      }
    }
    const record: HubBackupRecord = { id, databasePath, manifestPath, createdAt: new Date().toISOString(), byteSize: info.size, integrity, knowledgePath, knowledgeFiles }
    await writeFile(manifestPath, JSON.stringify({ ...record, settings: this.settings() }, null, 2), 'utf8')
    this.database.registerBackup(record)
    return record
  }

  async listBackups(): Promise<HubBackupRecord[]> {
    const entries = await readdir(this.manifestsRoot, { withFileTypes: true })
    const records: HubBackupRecord[] = []
    for (const entry of entries) {
      if (!entry.isFile() || extname(entry.name).toLowerCase() !== '.json') continue
      try { records.push(parseJson(await readFile(join(this.manifestsRoot, entry.name), 'utf8'), null as unknown as HubBackupRecord)) } catch { /* malformed manifests are ignored but never deleted */ }
    }
    return records.filter(Boolean).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  async backupById(id: string): Promise<HubBackupRecord> {
    const record = (await this.listBackups()).find((item) => item.id === id)
    if (!record) throw new Error('找不到指定备份。')
    if (canonical(record.databasePath).startsWith(`${canonical(this.backupsRoot)}${sep}`) === false) throw new Error('备份路径越界，已拒绝恢复。')
    const integrity = await this.databaseIntegrityAt(record.databasePath)
    if (integrity !== 'ok') throw new Error(`备份完整性检查失败：${integrity}`)
    if (record.knowledgePath) {
      if (canonical(record.knowledgePath).startsWith(`${canonical(this.backupsRoot)}${sep}`) === false) throw new Error('知识备份路径越界，已拒绝恢复。')
      const info = await stat(record.knowledgePath).catch(() => undefined)
      if (!info?.isDirectory()) throw new Error('联合备份中的 Brand OS 知识目录缺失。')
    }
    return record
  }

  async restoreKnowledge(record: HubBackupRecord): Promise<void> {
    if (!this.knowledgeRoot || !record.knowledgePath) return
    const parent = resolve(this.knowledgeRoot, '..')
    const staging = join(parent, `.brand-os-restore-${randomUUID()}`)
    const previous = join(parent, `.brand-os-previous-${randomUUID()}`)
    await cp(record.knowledgePath, staging, { recursive: true, errorOnExist: true })
    let movedPrevious = false
    try {
      const current = await stat(this.knowledgeRoot).catch(() => undefined)
      if (current) { await rename(this.knowledgeRoot, previous); movedPrevious = true }
      await rename(staging, this.knowledgeRoot)
      if (movedPrevious) await rm(previous, { recursive: true, force: true })
    } catch (error) {
      await rm(staging, { recursive: true, force: true }).catch(() => undefined)
      if (movedPrevious) await rename(previous, this.knowledgeRoot).catch(() => undefined)
      throw error
    }
  }

  private async countFiles(path: string): Promise<number> {
    let count = 0
    for (const entry of await readdir(path, { withFileTypes: true })) {
      if (entry.isDirectory()) count += await this.countFiles(join(path, entry.name))
      else if (entry.isFile()) count += 1
    }
    return count
  }

  private async databaseIntegrityAt(path: string): Promise<string> {
    const { DatabaseSync } = await import('node:sqlite')
    const database = new DatabaseSync(path, { readOnly: true })
    try { return (database.prepare('PRAGMA integrity_check').get() as { integrity_check: string }).integrity_check } finally { database.close() }
  }

  characterEnvelope(character: CharacterRecord): { schemaVersion: '1.0'; brandId: 'yuguangli'; sourceTool: string; exportedAt: string; character: CharacterRecord; assetReferences: ReturnType<HubDatabase['characterAssetRefs']> } {
    return { schemaVersion: '1.0', brandId: 'yuguangli', sourceTool: 'yuguangli-content-hub', exportedAt: new Date().toISOString(), character, assetReferences: this.database.characterAssetRefs(character.id) }
  }
}
