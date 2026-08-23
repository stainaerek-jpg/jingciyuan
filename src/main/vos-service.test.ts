import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it } from 'vitest'
import { AppDatabase } from './database'
import { HubDatabase } from './hub-database'
import { VosDatabase } from './vos-database'
import { VosService } from './vos-service'

const cleanup: string[] = []

afterEach(async () => {
  for (const path of cleanup.splice(0)) await rm(path, { recursive: true, force: true })
})

function campaign() {
  return {
    id: 'campaign-kejian', title: '课间', status: 'active', updatedAt: '2026-08-11T00:00:00.000Z', objective: '让课间企划被清晰看见',
    relationships: { productIds: ['product-tortoise'], characterIds: [], visualAssetIds: [], contentAssetIds: [], referenceIds: [] }, productSlots: [],
    visual: { keywords: ['轻松'], motifs: ['课桌'], colorDirection: ['暖棕'], photographyDirection: '', graphicDirection: '' }
  }
}

function product() { return { id: 'product-tortoise', name: '玳瑁圆方眼镜', links: { campaignIds: ['campaign-kejian'] } } }

describe('VOS V1 data boundaries and real-case workflow', () => {
  it('detects a first VOS migration before creating additive tables', async () => {
    const root = await mkdtemp(join(tmpdir(), 'ygl-vos-migration-')); cleanup.push(root)
    const path = join(root, 'app.sqlite'); const app = new AppDatabase(path); const hub = new HubDatabase(path)
    expect(VosDatabase.needsMigration(path)).toBe(true)
    const vos = new VosDatabase(path)
    try { expect(VosDatabase.needsMigration(path)).toBe(false) } finally { vos.close(); hub.close(); app.close() }
  })

  it('reuses BOS facts and Hub files while keeping structured VOS metadata and history', async () => {
    const root = await mkdtemp(join(tmpdir(), 'ygl-vos-')); cleanup.push(root)
    const path = join(root, 'app.sqlite'); const app = new AppDatabase(path); const hub = new HubDatabase(path); const vos = new VosDatabase(path)
    let sequence = 0
    const hubService = {
      importFiles: async (request: { paths: string[] }) => ({
        jobId: 'job', success: request.paths.length, duplicate: 0, failed: 0, warning: 0,
        items: request.paths.map((sourcePath) => {
          sequence += 1
          const created = hub.createAsset({
            title: sourcePath, category: 'VOS', source: 'camera', managedMode: 'copy',
            original: { role: 'original', relativePath: `originals/${sequence}.jpg`, filename: `${sequence}.jpg`, mimeType: 'image/jpeg', byteSize: 100, width: 1200, height: 800, sha256: String(sequence).padStart(64, '0') }
          })
          return { sourcePath, status: 'success' as const, assetId: created.id, assetNo: created.assetNo, message: 'ok' }
        })
      }),
      previewDataUrl: async () => 'data:image/png;base64,'
    }
    const brand = {
      campaigns: async () => [campaign()], campaign: async (id: string) => { if (id !== campaign().id) throw new Error('missing'); return campaign() },
      products: async () => [product()], product: async (id: string) => { if (id !== product().id) throw new Error('missing'); return product() }
    }
    const service = new VosService(vos, brand as never, hub, hubService as never, { getCharacter: () => ({}) } as never)
    try {
      await service.initialize()
      const result = await service.importAssets({
        paths: ['正面.jpg', '45度.jpg', '侧面.jpg', '铰链细节.jpg'], campaignId: 'campaign-kejian', assetType: 'product_photo',
        productId: 'product-tortoise', sourceType: 'camera', status: 'active'
      })
      expect(result.assets).toHaveLength(4)
      expect(result.assets.map((item) => item.shotType)).toEqual(['front', '45_degree', 'side', 'detail'])
      expect(new Set(result.assets.map((item) => item.hubAssetId)).size).toBe(4)
      expect((await service.campaignOverview('campaign-kejian')).campaign.title).toBe('课间')

      const globalTemplate = vos.template('product_main_v1')
      const derived = await service.deriveTemplate({ templateId: globalTemplate.templateId, campaignId: 'campaign-kejian', templateName: '课间商品主视觉 V1' })
      expect(derived.templateScope).toBe('campaign')
      expect(derived.parentTemplateId).toBe(globalTemplate.templateId)
      expect(vos.template(globalTemplate.templateId).templateName).toBe('Product Main Poster V1')

      await service.updateTemplate({ templateId: derived.templateId, titleArea: '右上', changeNote: '为课间企划调整标题区域' })
      expect(vos.template(derived.templateId).version).toBe(2)
      expect(vos.templateHistory(derived.templateId)).toHaveLength(2)

      const firstStandard = await service.createStandardVersion({ section: 'color', title: '品牌色彩 V1', rules: [{ label: '主色', value: '#5B4636' }], assetReferences: [], applicationExampleAssetIds: [], changeSummary: '首次建立' })
      const secondStandard = await service.createStandardVersion({ section: 'color', title: '品牌色彩 V2', rules: [{ label: '主色', value: '#604A3A' }], assetReferences: [], applicationExampleAssetIds: [], changeSummary: '修正色值' })
      expect([firstStandard.version, secondStandard.version]).toEqual([1, 2])
      expect(service.standardHistory('color')).toHaveLength(2)

      const poster = await service.updateAsset({ assetId: result.assets[0].assetId, assetName: '课间_玳瑁款_主图01', assetType: 'poster', templateId: derived.templateId, sourceType: 'design' })
      expect(poster.status).toBe('active')
      await service.createRecord({ assetId: poster.assetId, productionMethod: 'design', modelName: '', prompt: '', parameters: {}, inputAssets: result.assets.slice(1).map((item) => item.assetId), notes: '人工排版' })
      expect(service.records(poster.assetId)).toHaveLength(1)

      const photo = await service.savePhotography({ name: '商品正面图', category: 'eyewear', shotType: 'front', cameraAngle: '水平', background: '纯色', lighting: '柔光', distance: '中景', composition: '镜架居中', requiredDetails: ['鼻托'], correctExampleAssetIds: [poster.assetId], incorrectExampleAssetIds: [], notes: '', status: 'active', changeNote: '建立初始规范' })
      const photoV2 = await service.savePhotography({ ...photo, photographyTemplateId: photo.photographyTemplateId, correctExampleAssetIds: [poster.assetId], incorrectExampleAssetIds: [result.assets[1].assetId], changeNote: '补充错误案例' })
      expect(photoV2.version).toBe(2)
      expect(service.photographyHistory(photo.photographyTemplateId)).toHaveLength(2)

      const archived = await service.archive({ objectType: 'asset', objectId: poster.assetId, archiveType: 'error', reason: '测试素材不符合结构规范' })
      expect(service.asset(poster.assetId).status).toBe('archive')
      expect(service.assets({ campaignId: 'campaign-kejian' }).some((item) => item.assetId === poster.assetId)).toBe(false)
      expect(service.archives().some((item) => item.recordId === archived.recordId)).toBe(true)
      await service.restoreArchive(archived.recordId)
      expect(service.asset(poster.assetId).status).toBe('active')
      expect(service.archives().some((item) => item.objectType === 'template_version')).toBe(true)
      expect(service.archives().some((item) => item.objectType === 'brand_standard_version')).toBe(true)
      expect(service.archives().some((item) => item.objectType === 'photography_standard_version')).toBe(true)
    } finally { vos.close(); hub.close(); app.close() }
  })

  it('rejects a campaign template from a different campaign', async () => {
    const root = await mkdtemp(join(tmpdir(), 'ygl-vos-boundary-')); cleanup.push(root)
    const path = join(root, 'app.sqlite'); const app = new AppDatabase(path); const hub = new HubDatabase(path); const vos = new VosDatabase(path)
    const brand = { campaign: async (id: string) => ({ ...campaign(), id }), campaigns: async () => [campaign()], product: async () => product(), products: async () => [product()] }
    const service = new VosService(vos, brand as never, hub, { importFiles: async () => ({ items: [] }) } as never, { getCharacter: () => ({}) } as never)
    try {
      const template = vos.createTemplate({ templateName: 'A 专属', templateType: 'product_main', templateScope: 'campaign', campaignId: 'campaign-a', ratio: '4:5', canvasWidth: 1, canvasHeight: 1, layoutDescription: '', titleArea: '', productArea: '', copyArea: '', logoArea: '', typographyRule: '', spacingRule: '', visualExampleAssetId: '', status: 'active', changeNote: '初始版本' })
      await expect(service.importAssets({ paths: ['x.jpg'], campaignId: 'campaign-b', assetType: 'poster', templateId: template.templateId, sourceType: 'design', status: 'active' })).rejects.toThrow('其他企划')
    } finally { vos.close(); hub.close(); app.close() }
  })
})
