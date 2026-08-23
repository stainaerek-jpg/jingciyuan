import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { join } from 'node:path'
import { pastedImportRequestSchema } from '../shared/schemas'
import type { CompleteReviewInput, CompleteTaskInput, FocusMode, GuidedFeedbackInput, ImportPreview } from '../shared/types'
import { LearningDatabase } from './database'
import { ImportService } from './importer'

let mainWindow: BrowserWindow | null = null
let database: LearningDatabase | null = null
let importer: ImportService | null = null

function assertTrustedSender(event: Electron.IpcMainInvokeEvent): void {
  if (!mainWindow || event.sender !== mainWindow.webContents || event.senderFrame !== mainWindow.webContents.mainFrame) {
    throw new Error('拒绝来自非主界面的请求。')
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 680,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#f4f5f2',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  mainWindow.setMenu(null)
  mainWindow.once('ready-to-show', () => mainWindow?.show())
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  mainWindow.webContents.session.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false))

  const developmentUrl = process.env.ELECTRON_RENDERER_URL
  if (developmentUrl) void mainWindow.loadURL(developmentUrl)
  else void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
}

app.whenReady().then(() => {
  const dataDirectory = join(app.getPath('userData'), 'learning-executor-data')
  database = new LearningDatabase(join(dataDirectory, 'app.sqlite'))
  importer = new ImportService(database, dataDirectory)

  ipcMain.handle('overview:get', (event) => {
    assertTrustedSender(event)
    return database?.getOverview()
  })
  ipcMain.handle('data-location:get', (event) => {
    assertTrustedSender(event)
    return dataDirectory
  })
  ipcMain.handle('import:choose-files', async (event): Promise<ImportPreview[]> => {
    assertTrustedSender(event)
    const result = await dialog.showOpenDialog(mainWindow!, {
      title: '选择学习计划',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: '学习计划', extensions: ['json', 'md', 'markdown'] },
        { name: 'JSON', extensions: ['json'] },
        { name: 'Markdown', extensions: ['md', 'markdown'] }
      ]
    })
    if (result.canceled) return []
    return result.filePaths.map((filePath) => importer!.previewFile(filePath))
  })
  ipcMain.handle('import:preview-paste', (event, rawInput) => {
    assertTrustedSender(event)
    const input = pastedImportRequestSchema.parse(rawInput)
    return importer!.previewText(input.text, input.displayName)
  })
  ipcMain.handle('import:confirm', (event, importRunId: unknown) => {
    assertTrustedSender(event)
    if (typeof importRunId !== 'string' || importRunId.length > 100) throw new Error('导入预览 ID 无效。')
    return database!.confirmImport(importRunId)
  })
  ipcMain.handle('today:get', (event, localDate?: unknown) => {
    assertTrustedSender(event)
    if (localDate !== undefined && typeof localDate !== 'string') throw new Error('日期无效。')
    return database!.getToday(localDate)
  })
  ipcMain.handle('plan:workspace', (event, planId: unknown) => {
    assertTrustedSender(event)
    if (typeof planId !== 'string' || planId.length > 128) throw new Error('计划 ID 无效。')
    return database!.getPlanWorkspace(planId)
  })
  ipcMain.handle('task:move', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('任务排期参数无效。')
    const input = rawInput as { taskId?: unknown; localDate?: unknown }
    if (typeof input.taskId !== 'string' || input.taskId.length > 128 || typeof input.localDate !== 'string') {
      throw new Error('任务排期参数无效。')
    }
    return database!.moveTask(input.taskId, input.localDate)
  })
  ipcMain.handle('task:skip', (event, taskId: unknown) => {
    assertTrustedSender(event)
    if (typeof taskId !== 'string' || taskId.length > 128) throw new Error('任务 ID 无效。')
    database!.skipTask(taskId)
  })
  ipcMain.handle('focus:start', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('专注参数无效。')
    const input = rawInput as { taskId?: unknown; mode?: unknown; plannedMinutes?: unknown }
    if (typeof input.taskId !== 'string' || input.taskId.length > 128 ||
        typeof input.mode !== 'string' || typeof input.plannedMinutes !== 'number') throw new Error('专注参数无效。')
    return database!.startFocus(input.taskId, input.mode as FocusMode, input.plannedMinutes)
  })
  ipcMain.handle('focus:active', (event) => {
    assertTrustedSender(event)
    return database!.getActiveFocus()
  })
  ipcMain.handle('focus:pause', (event, sessionId: unknown) => {
    assertTrustedSender(event)
    if (typeof sessionId !== 'string' || sessionId.length > 128) throw new Error('专注记录 ID 无效。')
    return database!.pauseFocus(sessionId)
  })
  ipcMain.handle('focus:resume', (event, sessionId: unknown) => {
    assertTrustedSender(event)
    if (typeof sessionId !== 'string' || sessionId.length > 128) throw new Error('专注记录 ID 无效。')
    return database!.resumeFocus(sessionId)
  })
  ipcMain.handle('focus:finish', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('结束专注参数无效。')
    const input = rawInput as { sessionId?: unknown; normalEnd?: unknown; endReason?: unknown }
    if (typeof input.sessionId !== 'string' || input.sessionId.length > 128 || typeof input.normalEnd !== 'boolean' ||
        (input.endReason !== undefined && typeof input.endReason !== 'string')) throw new Error('结束专注参数无效。')
    return database!.finishFocus(input.sessionId, input.normalEnd, input.endReason)
  })
  ipcMain.handle('task:complete', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('任务完成参数无效。')
    const input = rawInput as CompleteTaskInput
    if (typeof input.taskId !== 'string' || input.taskId.length > 128 || typeof input.summary !== 'string' || input.summary.length > 10_000) {
      throw new Error('任务完成参数无效。')
    }
    return database!.completeTask(input)
  })
  ipcMain.handle('records:list', (event, limit?: unknown) => {
    assertTrustedSender(event)
    if (limit !== undefined && typeof limit !== 'number') throw new Error('记录数量无效。')
    return database!.getLearningRecords(limit)
  })
  ipcMain.handle('reviews:get', (event, localDate?: unknown) => {
    assertTrustedSender(event)
    if (localDate !== undefined && typeof localDate !== 'string') throw new Error('日期无效。')
    return database!.getReviews(localDate)
  })
  ipcMain.handle('review:defer', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('复习延期参数无效。')
    const input = rawInput as { reviewItemId?: unknown; dueDate?: unknown }
    if (typeof input.reviewItemId !== 'string' || input.reviewItemId.length > 128 || typeof input.dueDate !== 'string') throw new Error('复习延期参数无效。')
    return database!.deferReview(input.reviewItemId, input.dueDate)
  })
  ipcMain.handle('review:focus-start', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('复习专注参数无效。')
    const input = rawInput as { reviewItemId?: unknown; plannedMinutes?: unknown }
    if (typeof input.reviewItemId !== 'string' || input.reviewItemId.length > 128 || typeof input.plannedMinutes !== 'number') throw new Error('复习专注参数无效。')
    return database!.startReviewFocus(input.reviewItemId, input.plannedMinutes)
  })
  ipcMain.handle('review:complete', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('复习完成参数无效。')
    const input = rawInput as CompleteReviewInput
    if (typeof input.reviewItemId !== 'string' || input.reviewItemId.length > 128 ||
        typeof input.feedback !== 'string' || typeof input.note !== 'string' || input.note.length > 10_000) throw new Error('复习完成参数无效。')
    return database!.completeReview(input)
  })
  ipcMain.handle('task:next-study-day', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('任务排期参数无效。')
    const input = rawInput as { taskId?: unknown; fromDate?: unknown }
    if (typeof input.taskId !== 'string' || input.taskId.length > 128 || typeof input.fromDate !== 'string') throw new Error('任务排期参数无效。')
    return database!.moveTaskToNextStudyDay(input.taskId, input.fromDate)
  })
  ipcMain.handle('schedule:preview-overdue', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('均摊参数无效。')
    const input = rawInput as { planId?: unknown; localDate?: unknown }
    if (typeof input.planId !== 'string' || input.planId.length > 128 || typeof input.localDate !== 'string') throw new Error('均摊参数无效。')
    return database!.previewRedistributeOverdue(input.planId, input.localDate)
  })
  ipcMain.handle('plan:pause', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('计划暂停参数无效。')
    const input = rawInput as { planId?: unknown; plannedResumeDate?: unknown; pauseReviews?: unknown }
    if (typeof input.planId !== 'string' || input.planId.length > 128 || typeof input.pauseReviews !== 'boolean' ||
        (input.plannedResumeDate !== undefined && typeof input.plannedResumeDate !== 'string')) throw new Error('计划暂停参数无效。')
    return database!.pausePlan(input.planId, input.plannedResumeDate, input.pauseReviews)
  })
  ipcMain.handle('plan:pause-get', (event, planId: unknown) => {
    assertTrustedSender(event)
    if (typeof planId !== 'string' || planId.length > 128) throw new Error('计划 ID 无效。')
    return database!.getPlanPause(planId)
  })
  ipcMain.handle('schedule:preview-resume', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('恢复计划参数无效。')
    const input = rawInput as { planId?: unknown; resumedDate?: unknown }
    if (typeof input.planId !== 'string' || input.planId.length > 128 || typeof input.resumedDate !== 'string') throw new Error('恢复计划参数无效。')
    return database!.previewResumePlan(input.planId, input.resumedDate)
  })
  ipcMain.handle('schedule:confirm', (event, previewId: unknown) => {
    assertTrustedSender(event)
    if (typeof previewId !== 'string' || previewId.length > 128) throw new Error('排期预览 ID 无效。')
    database!.confirmSchedule(previewId)
  })
  ipcMain.handle('cockpit:get', (event, localDate?: unknown) => {
    assertTrustedSender(event)
    if (localDate !== undefined && typeof localDate !== 'string') throw new Error('日期无效。')
    return database!.getCockpit(localDate)
  })
  ipcMain.handle('guided:start-next', (event, rawInput?: unknown) => {
    assertTrustedSender(event)
    if (rawInput !== undefined && (!rawInput || typeof rawInput !== 'object')) throw new Error('开始参数无效。')
    const queueItemId = rawInput && typeof rawInput === 'object' ? (rawInput as { queueItemId?: unknown }).queueItemId : undefined
    if (queueItemId !== undefined && (typeof queueItemId !== 'string' || queueItemId.length > 128)) throw new Error('队列项 ID 无效。')
    return database!.startNextGuidedSession(queueItemId as string | undefined)
  })
  ipcMain.handle('guided:finish', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('周期完成参数无效。')
    const input = rawInput as { sessionId?: unknown; completionToken?: unknown }
    if (typeof input.sessionId !== 'string' || input.sessionId.length > 128 || typeof input.completionToken !== 'string' || input.completionToken.length > 128) {
      throw new Error('周期完成参数无效。')
    }
    return database!.finishGuidedSession(input.sessionId, input.completionToken)
  })
  ipcMain.handle('guided:feedback', (event, rawInput: unknown) => {
    assertTrustedSender(event)
    if (!rawInput || typeof rawInput !== 'object') throw new Error('反馈参数无效。')
    const input = rawInput as GuidedFeedbackInput
    if (typeof input.queueItemId !== 'string' || input.queueItemId.length > 128 || typeof input.result !== 'string' ||
        (input.evidenceText !== undefined && (typeof input.evidenceText !== 'string' || input.evidenceText.length > 100_000)) ||
        (input.feedback !== undefined && (typeof input.feedback !== 'string' || input.feedback.length > 20_000))) throw new Error('反馈参数无效。')
    return database!.submitGuidedFeedback(input)
  })
  ipcMain.handle('guided:switch-next', (event, queueItemId: unknown) => {
    assertTrustedSender(event)
    if (typeof queueItemId !== 'string' || queueItemId.length > 128) throw new Error('队列项 ID 无效。')
    return database!.switchNextGuidedSession(queueItemId)
  })

  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  database?.close()
  database = null
})
