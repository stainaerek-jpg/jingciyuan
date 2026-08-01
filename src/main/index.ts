import { app, BrowserWindow, dialog, ipcMain, safeStorage, session, type IpcMainInvokeEvent } from 'electron'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'
import { aiAssistSchema, createCharacterSchema, saveApiProfileSchema, saveStageSchema } from '../shared/schemas'
import type { AiAssistInput, CreateCharacterInput, SaveApiProfileInput, SaveStageInput } from '../shared/types'
import { assistWithFallback, encryptApiKey, OpenAiCompatibleAdapter, publicError, testProfile } from './ai'
import { AppDatabase } from './database'
import { characterToMarkdown } from './exporter'

let database: AppDatabase
const adapter = new OpenAiCompatibleAdapter()

function createWindow(): void {
  const mainWindow = new BrowserWindow({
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
    const content = format === 'markdown' ? characterToMarkdown(character) : JSON.stringify(character, null, 2)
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
}

app.whenReady().then(() => {
  app.setAppUserModelId('cn.jingciyuan.charactercreator')
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false))
  database = new AppDatabase(join(app.getPath('userData'), 'jingciyuan.sqlite'))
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
  database?.close()
})
