import { app, BrowserWindow, dialog, ipcMain, safeStorage, session, type IpcMainInvokeEvent } from 'electron'
import { join } from 'node:path'
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { aiAssistSchema, createCharacterSchema, saveApiProfileSchema, saveStageSchema } from '../shared/schemas'
import { createStorySchema, saveImpactSchema, savePromptSchema, saveStoryboardSchema, saveStorySchema, storyAiInputSchema, storyRouteSchema } from '../shared/story-schemas'
import type { AiAssistInput, CharacterRecord, CreateCharacterInput, SaveApiProfileInput, SaveStageInput } from '../shared/types'
import type { CreateStoryInput, SaveCharacterImpactInput, SaveStoryboardInput, SaveStoryInput, StoryAiInput, StoryAiTask, StoryFilters, StoryTaskRoute } from '../shared/story-types'
import { assistWithFallback, encryptApiKey, OpenAiCompatibleAdapter, publicError, testProfile } from './ai'
import { AppDatabase } from './database'
import { characterToMarkdown, handoffToMarkdown, storyToMarkdown, storyToPrintableHtml } from './exporter'
import { NarrativeAiService, storyAiErrorDetails } from './story-ai'
import { StoryDatabase } from './story-database'
import { BRAND, HUB_PRODUCT_NAME } from '../shared/brand'
import { hubAssetFiltersSchema, hubAssetUpdateSchema, hubImportRequestSchema, hubInboxSourcesSchema, hubSearchSchema, hubSettingsUpdateSchema } from '../shared/hub-schemas'
import type { HubCharacterEnvelope, HubMigrationResult } from '../shared/hub-types'
import { HubDatabase } from './hub-database'
import { HubService } from './hub-service'

let database: AppDatabase
const adapter = new OpenAiCompatibleAdapter()
const narrativeAi = new NarrativeAiService(adapter)
let storyDatabase: StoryDatabase
let hubDatabase: HubDatabase
let hubService: HubService

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    title: HUB_PRODUCT_NAME,
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    show: true,
    autoHideMenuBar: true,
    backgroundColor: '#f3f0ea',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault())
  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function assertTrustedSender(event: IpcMainInvokeEvent): void {
  const url = event.senderFrame?.url ?? ''
  const devUrl = process.env.ELECTRON_RENDERER_URL
  const trusted = devUrl ? url.startsWith(devUrl) : url.startsWith('file://')
  if (!trusted) throw new Error('已拒绝来自非应用页面的 IPC 请求。')
}

function secureHandle<TArgs extends unknown[], TResult>(
  channel: string,
  handler: (...args: TArgs) => TResult | Promise<TResult>
): void {
  ipcMain.handle(channel, (event, ...args) => {
    assertTrustedSender(event)
    return handler(...(args as TArgs))
  })
}

function migrationResult(): HubMigrationResult {
  const items: HubMigrationResult['items'] = []
  for (const summary of database.listCharacters()) {
    try {
      const result = hubDatabase.saveCharacterVersion(database.getCharacter(summary.id), 'legacy-character-database')
      items.push({ characterId: summary.id, name: summary.name, status: result.status, message: result.status === 'duplicate' ? '内容哈希已存在，跳过重复版本。' : `已保存为 ${result.publicId}。` })
    } catch (error) {
      items.push({ characterId: summary.id, name: summary.name, status: 'failed', message: publicError(error) })
    }
  }
  return {
    success: items.filter((item) => item.status === 'created').length,
    failed: items.filter((item) => item.status === 'failed').length,
    skipped: 0,
    duplicate: items.filter((item) => item.status === 'duplicate').length,
    items
  }
}

async function importCharacterJsonFiles(): Promise<HubMigrationResult> {
  const result = await dialog.showOpenDialog({
    title: '导入角色 JSON', properties: ['openFile', 'multiSelections'],
    filters: [{ name: '角色 JSON', extensions: ['json'] }]
  })
  if (result.canceled) return { success: 0, failed: 0, skipped: 1, duplicate: 0, items: [] }
  const items: HubMigrationResult['items'] = []
  for (const filePath of result.filePaths) {
    try {
      const payload = JSON.parse(await readFile(filePath, 'utf8')) as Record<string, unknown>
      const character = (payload.character ?? payload) as CharacterRecord
      const imported = database.importCharacter(character)
      const saved = hubDatabase.saveCharacterVersion(imported.character, typeof payload.sourceTool === 'string' ? payload.sourceTool : 'legacy-character-json')
      items.push({ characterId: imported.character.id, name: imported.character.name, status: saved.status, message: imported.created ? `已导入并分配 ${saved.publicId}。` : saved.status === 'duplicate' ? '角色和版本均已存在。' : `现有角色新增版本 ${saved.publicId}。` })
    } catch (error) {
      items.push({ name: filePath, status: 'failed', message: publicError(error) })
    }
  }
  return { success: items.filter((item) => item.status === 'created').length, failed: items.filter((item) => item.status === 'failed').length, skipped: 0, duplicate: items.filter((item) => item.status === 'duplicate').length, items }
}

function registerIpc(): void {
  secureHandle('app:snapshot', () => ({
    version: app.getVersion(),
    databasePath: database.path,
    encryptionAvailable: safeStorage.isEncryptionAvailable()
  }))
  secureHandle('characters:list', () => database.listCharacters())
  secureHandle('characters:get', (id: string) => database.getCharacter(id))
  secureHandle('characters:create', (raw: CreateCharacterInput) => database.createCharacter(createCharacterSchema.parse(raw)))
  secureHandle('characters:duplicate', (id: string) => database.duplicateCharacter(id))
  secureHandle('characters:delete', (id: string) => database.deleteCharacter(id))
  secureHandle('characters:rename', (id: string, name: string) => database.renameCharacter(id, name))
  secureHandle('characters:save-stage', (raw: SaveStageInput) => database.saveStage(saveStageSchema.parse(raw)))
  secureHandle('characters:export', async (id: string, format: 'markdown' | 'json') => {
    const character = database.getCharacter(id)
    const extension = format === 'markdown' ? 'md' : 'json'
    const result = await dialog.showSaveDialog({
      title: '导出角色资料',
      defaultPath: `${character.name}.${extension}`,
      filters: format === 'markdown'
        ? [{ name: 'Markdown', extensions: ['md'] }]
        : [{ name: 'JSON', extensions: ['json'] }]
    })
    if (result.canceled || !result.filePath) return { canceled: true }
    const content = format === 'markdown' ? characterToMarkdown(character) : JSON.stringify({ ...character, brand: BRAND.nameZh, brandId: BRAND.slug }, null, 2)
    await writeFile(result.filePath, content, 'utf8')
    return { canceled: false, filePath: result.filePath }
  })

  secureHandle('settings:list', () => database.listApiProfiles())
  secureHandle('settings:save', (raw: SaveApiProfileInput) => {
    const input = saveApiProfileSchema.parse(raw)
    const encrypted = input.apiKey ? encryptApiKey(input.apiKey) : undefined
    return database.saveApiProfile(input, encrypted?.encrypted, encrypted?.suffix)
  })
  secureHandle('settings:delete', (id: string) => database.deleteApiProfile(id))
  secureHandle('settings:test', async (id: string) => {
    const profile = database.getApiProfile(id)
    if (!profile) throw new Error('找不到该模型配置。')
    try {
      const message = await testProfile(profile, adapter)
      database.setApiTestResult(id, true, message)
      return { success: true, message }
    } catch (error) {
      const message = publicError(error)
      database.setApiTestResult(id, false, message)
      return { success: false, message }
    }
  })

  secureHandle('ai:assist', async (raw: AiAssistInput) => {
    const input = aiAssistSchema.parse(raw)
    const character = database.getCharacter(input.characterId)
    const response = await assistWithFallback(character, input.stageId, input.action, database.getDefaultApiProfile(), adapter, input.focus)
    database.saveAiResult(input.characterId, input.stageId, JSON.stringify(response.result))
    return response
  })

  secureHandle('narrative:overview', () => storyDatabase.overview())
  secureHandle('narrative:list', (filters?: StoryFilters) => storyDatabase.listStories(filters))
  secureHandle('narrative:get', (id: string) => storyDatabase.getStory(id))
  secureHandle('narrative:create', (raw: CreateStoryInput) => storyDatabase.createStory(createStorySchema.parse(raw)))
  secureHandle('narrative:save', (raw: SaveStoryInput) => storyDatabase.saveStory(saveStorySchema.parse(raw)))
  secureHandle('narrative:delete', (id: string) => storyDatabase.deleteStory(id))
  secureHandle('narrative:save-impact', (raw: SaveCharacterImpactInput) => storyDatabase.saveImpact(saveImpactSchema.parse(raw)))
  secureHandle('narrative:save-storyboard', (raw: SaveStoryboardInput) => storyDatabase.saveStoryboard(saveStoryboardSchema.parse(raw)))
  secureHandle('narrative:generate-handoff', (storyId: string) => storyDatabase.generateHandoff(storyId))
  secureHandle('narrative:restore-version', (storyId: string, versionId: string) => storyDatabase.restoreVersion(storyId, versionId))
  secureHandle('narrative:copy-version', (storyId: string, versionId: string) => storyDatabase.copyVersion(storyId, versionId))
  secureHandle('narrative:export', async (storyId: string, format: 'markdown' | 'json' | 'html') => {
    const story = storyDatabase.getStory(storyId)
    const extension = format === 'markdown' ? 'md' : format
    const result = await dialog.showSaveDialog({
      title: story.handoff ? '导出制作交接包' : '导出故事档案',
      defaultPath: `${story.storyNumber}-${story.title}.${extension}`,
      filters: [{ name: format === 'markdown' ? 'Markdown' : format === 'html' ? '可打印 HTML' : 'JSON', extensions: [extension] }]
    })
    if (result.canceled || !result.filePath) return { canceled: true }
    const content = format === 'json' ? JSON.stringify({ ...(story.handoff?.content ?? story), brand: BRAND.nameZh, brandId: BRAND.slug }, null, 2)
      : format === 'html' ? storyToPrintableHtml(story)
        : story.handoff ? handoffToMarkdown(story) : storyToMarkdown(story)
    await writeFile(result.filePath, content, 'utf8')
    return { canceled: false, filePath: result.filePath }
  })
  secureHandle('narrative:run-ai', async (raw: StoryAiInput) => {
    const input = storyAiInputSchema.parse(raw)
    const story = storyDatabase.getStory(input.storyId)
    const routedId = storyDatabase.profileForTask(input.taskType)
    const profile = routedId ? database.getApiProfile(routedId) : database.getDefaultApiProfile()
    const prompt = storyDatabase.getPrompt(input.taskType)
    if (!profile || !profile.enabled) {
      const record = storyDatabase.saveAiRecord({ storyId: story.id, taskType: input.taskType, providerName: '未配置', model: '',
        promptVersion: `v${prompt.version}`, success: false, accepted: false, written: false, rawOutput: '', errorMessage: '没有启用可用的模型配置。' })
      return { success: false, record, repaired: false, preview: [], error: '没有启用可用的模型配置；手写流程仍可继续。' }
    }
    try {
      const response = await narrativeAi.run(story, input, profile, prompt)
      const record = storyDatabase.saveAiRecord({ storyId: story.id, taskType: input.taskType, providerName: profile.provider_name,
        model: profile.model, promptVersion: `${profile.system_prompt_version}/story-v${prompt.version}`, success: true,
        accepted: false, written: false, rawOutput: response.rawOutput, errorMessage: '' })
      return { success: true, result: response.result, record, repaired: response.repaired, preview: response.preview }
    } catch (error) {
      const details = storyAiErrorDetails(error)
      const record = storyDatabase.saveAiRecord({ storyId: story.id, taskType: input.taskType, providerName: profile.provider_name,
        model: profile.model, promptVersion: `${profile.system_prompt_version}/story-v${prompt.version}`, success: false,
        accepted: false, written: false, rawOutput: details.rawOutput, errorMessage: details.message })
      return { success: false, record, repaired: false, preview: details.preview, error: details.message }
    }
  })
  secureHandle('narrative:set-ai-decision', (recordId: string, accepted: boolean, written: boolean) => storyDatabase.setAiDecision(recordId, accepted, written))
  secureHandle('narrative:routes', () => storyDatabase.listRoutes())
  secureHandle('narrative:save-route', (raw: StoryTaskRoute) => storyDatabase.saveRoute(storyRouteSchema.parse(raw)))
  secureHandle('narrative:prompts', () => storyDatabase.listPrompts())
  secureHandle('narrative:save-prompt', (taskType: StoryAiTask, content: string) => {
    const input = savePromptSchema.parse({ taskType, content })
    return storyDatabase.savePrompt(input.taskType, input.content)
  })

  secureHandle('hub:dashboard:get', () => hubDatabase.dashboard())
  secureHandle('hub:inbox:sources', () => hubService.settings().inboxSources)
  secureHandle('hub:inbox:choose-directories', async () => {
    const result = await dialog.showOpenDialog({ title: '选择收件箱目录', properties: ['openDirectory', 'multiSelections', 'createDirectory'] })
    return result.canceled ? [] : result.filePaths
  })
  secureHandle('hub:inbox:save-sources', (raw: unknown) => {
    const inboxSources = hubInboxSourcesSchema.parse(raw)
    return hubService.updateSettings({ inboxSources }).inboxSources
  })
  secureHandle('hub:inbox:scan', (paths?: string[]) => hubService.scan(paths))
  secureHandle('hub:inbox:choose-files', async () => {
    const result = await dialog.showOpenDialog({ title: '选择视觉资产', properties: ['openFile', 'multiSelections'], filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }] })
    return result.canceled ? [] : result.filePaths
  })
  secureHandle('hub:inbox:import', (raw: unknown) => hubService.importFiles(hubImportRequestSchema.parse(raw)))
  secureHandle('hub:assets:list', (raw?: unknown) => hubDatabase.listAssets(hubAssetFiltersSchema.parse(raw)))
  secureHandle('hub:assets:get', (id: string) => hubDatabase.getAsset(id))
  secureHandle('hub:assets:update', (raw: unknown) => hubDatabase.updateAsset(hubAssetUpdateSchema.parse(raw)))
  secureHandle('hub:assets:soft-delete', (id: string) => hubDatabase.softDelete(id))
  secureHandle('hub:assets:set-best-version', (assetId: string, versionId: string) => hubDatabase.setBestVersion(assetId, versionId))
  secureHandle('hub:assets:add-version', async (assetId: string) => {
    hubDatabase.getAsset(assetId)
    const result = await dialog.showOpenDialog({ title: '选择新版本图片', properties: ['openFile'], filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }] })
    if (result.canceled || !result.filePaths[0]) return { canceled: true }
    const added = await hubService.addVersion(assetId, result.filePaths[0], hubService.settings().defaultImportMode)
    return { canceled: false, asset: added.asset, duplicate: added.duplicate }
  })
  secureHandle('hub:assets:preview-data-url', (fileId: string) => hubService.previewDataUrl(fileId))
  secureHandle('hub:search:query', (raw: unknown) => hubDatabase.search(hubSearchSchema.parse(raw)))
  secureHandle('hub:characters:list', () => hubDatabase.characterSummaries(database.listCharacters()))
  secureHandle('hub:characters:save', (id: string) => hubDatabase.saveCharacterVersion(database.getCharacter(id)))
  secureHandle('hub:characters:export-json', async (id: string) => {
    const character = database.getCharacter(id)
    const publicId = hubDatabase.characterSummaries([character])[0].publicId
    const result = await dialog.showSaveDialog({ title: '导出内容中枢角色 JSON', defaultPath: `${publicId}-${character.name}.json`, filters: [{ name: '角色 JSON', extensions: ['json'] }] })
    if (result.canceled || !result.filePath) return { canceled: true }
    const envelope: HubCharacterEnvelope = hubService.characterEnvelope(character)
    await writeFile(result.filePath, JSON.stringify(envelope, null, 2), 'utf8')
    return { canceled: false, filePath: result.filePath }
  })
  secureHandle('hub:characters:import-json', () => importCharacterJsonFiles())
  secureHandle('hub:migrations:preview', () => hubDatabase.migrationPreview(database.listCharacters()))
  secureHandle('hub:migrations:run', () => migrationResult())
  secureHandle('hub:backups:list', () => hubService.listBackups())
  secureHandle('hub:backups:create', () => hubService.createBackup())
  secureHandle('hub:backups:restore', async (id: string) => {
    const selected = await hubService.backupById(id)
    const safety = await hubService.createBackup()
    const livePath = database.path
    storyDatabase.close(); hubDatabase.close(); database.close()
    try { await copyFile(selected.databasePath, livePath) } catch (error) {
      database = new AppDatabase(livePath); storyDatabase = new StoryDatabase(livePath, database); hubDatabase = new HubDatabase(livePath); hubService = new HubService(hubDatabase, join(app.getPath('userData'), 'yuguangli-content-hub', 'storage')); await hubService.initialize()
      throw error
    }
    database = new AppDatabase(livePath); storyDatabase = new StoryDatabase(livePath, database); hubDatabase = new HubDatabase(livePath); hubService = new HubService(hubDatabase, join(app.getPath('userData'), 'yuguangli-content-hub', 'storage')); await hubService.initialize()
    hubDatabase.log('backup_restore', 'backup', id, { safetyBackupId: safety.id })
    return { restored: true, safetyBackupId: safety.id }
  })
  secureHandle('hub:settings:get', () => hubService.settings())
  secureHandle('hub:settings:update', (raw: unknown) => hubService.updateSettings(hubSettingsUpdateSchema.parse(raw)))
  secureHandle('hub:settings:reveal-storage', () => hubService.revealStorage())
}

app.whenReady().then(async () => {
  app.setAppUserModelId('cn.jingciyuan.charactercreator')
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false))
  database = new AppDatabase(join(app.getPath('userData'), 'jingciyuan.sqlite'))
  storyDatabase = new StoryDatabase(database.path, database)
  hubDatabase = new HubDatabase(database.path)
  hubService = new HubService(hubDatabase, join(app.getPath('userData'), 'yuguangli-content-hub', 'storage'))
  await hubService.initialize()
  registerIpc()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
}).catch((error) => {
  dialog.showErrorBox('启动失败', publicError(error))
  app.quit()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  storyDatabase?.close()
  hubDatabase?.close()
  database?.close()
})
