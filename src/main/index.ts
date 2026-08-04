import { app, BrowserWindow, dialog, ipcMain, safeStorage, session, type IpcMainInvokeEvent } from 'electron'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'
import { aiAssistSchema, createCharacterSchema, saveApiProfileSchema, saveStageSchema } from '../shared/schemas'
import { createStorySchema, saveImpactSchema, savePromptSchema, saveStoryboardSchema, saveStorySchema, storyAiInputSchema, storyRouteSchema } from '../shared/story-schemas'
import type { AiAssistInput, CreateCharacterInput, SaveApiProfileInput, SaveStageInput } from '../shared/types'
import type { CreateStoryInput, SaveCharacterImpactInput, SaveStoryboardInput, SaveStoryInput, StoryAiInput, StoryAiTask, StoryFilters, StoryTaskRoute } from '../shared/story-types'
import { assistWithFallback, encryptApiKey, OpenAiCompatibleAdapter, publicError, testProfile } from './ai'
import { AppDatabase } from './database'
import { characterToMarkdown, handoffToMarkdown, storyToMarkdown, storyToPrintableHtml } from './exporter'
import { NarrativeAiService, storyAiErrorDetails } from './story-ai'
import { StoryDatabase } from './story-database'
import { BRAND, CHARACTER_PRODUCT_NAME } from '../shared/brand'

let database: AppDatabase
const adapter = new OpenAiCompatibleAdapter()
const narrativeAi = new NarrativeAiService(adapter)
let storyDatabase: StoryDatabase

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    title: CHARACTER_PRODUCT_NAME,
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
}

app.whenReady().then(() => {
  app.setAppUserModelId('cn.jingciyuan.charactercreator')
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false))
  database = new AppDatabase(join(app.getPath('userData'), 'jingciyuan.sqlite'))
  storyDatabase = new StoryDatabase(database.path, database)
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
  database?.close()
})
