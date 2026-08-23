import { contextBridge, ipcRenderer } from 'electron'
import type { LearningExecutorApi } from '../shared/types'

const api: LearningExecutorApi = {
  getOverview: () => ipcRenderer.invoke('overview:get'),
  chooseAndPreviewFiles: () => ipcRenderer.invoke('import:choose-files'),
  previewPastedText: (input) => ipcRenderer.invoke('import:preview-paste', input),
  confirmImport: (importRunId) => ipcRenderer.invoke('import:confirm', importRunId),
  getDataLocation: () => ipcRenderer.invoke('data-location:get'),
  getToday: (localDate) => ipcRenderer.invoke('today:get', localDate),
  getPlanWorkspace: (planId) => ipcRenderer.invoke('plan:workspace', planId),
  moveTask: (input) => ipcRenderer.invoke('task:move', input),
  skipTask: (taskId) => ipcRenderer.invoke('task:skip', taskId),
  startFocus: (input) => ipcRenderer.invoke('focus:start', input),
  getActiveFocus: () => ipcRenderer.invoke('focus:active'),
  pauseFocus: (sessionId) => ipcRenderer.invoke('focus:pause', sessionId),
  resumeFocus: (sessionId) => ipcRenderer.invoke('focus:resume', sessionId),
  finishFocus: (input) => ipcRenderer.invoke('focus:finish', input),
  completeTask: (input) => ipcRenderer.invoke('task:complete', input),
  getLearningRecords: (limit) => ipcRenderer.invoke('records:list', limit),
  getReviews: (localDate) => ipcRenderer.invoke('reviews:get', localDate),
  deferReview: (input) => ipcRenderer.invoke('review:defer', input),
  startReviewFocus: (input) => ipcRenderer.invoke('review:focus-start', input),
  completeReview: (input) => ipcRenderer.invoke('review:complete', input),
  moveTaskToNextStudyDay: (input) => ipcRenderer.invoke('task:next-study-day', input),
  previewRedistributeOverdue: (input) => ipcRenderer.invoke('schedule:preview-overdue', input),
  pausePlan: (input) => ipcRenderer.invoke('plan:pause', input),
  getPlanPause: (planId) => ipcRenderer.invoke('plan:pause-get', planId),
  previewResumePlan: (input) => ipcRenderer.invoke('schedule:preview-resume', input),
  confirmSchedule: (previewId) => ipcRenderer.invoke('schedule:confirm', previewId),
  getCockpit: (localDate) => ipcRenderer.invoke('cockpit:get', localDate),
  startNextGuidedSession: (input) => ipcRenderer.invoke('guided:start-next', input),
  finishGuidedSession: (input) => ipcRenderer.invoke('guided:finish', input),
  submitGuidedFeedback: (input) => ipcRenderer.invoke('guided:feedback', input),
  switchNextGuidedSession: (queueItemId) => ipcRenderer.invoke('guided:switch-next', queueItemId)
}

contextBridge.exposeInMainWorld('learningExecutor', Object.freeze(api))
