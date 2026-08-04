import { contextBridge, ipcRenderer } from 'electron'
import type { YuguangliApi } from '../shared/types'

const api: YuguangliApi = {
  app: {
    snapshot: () => ipcRenderer.invoke('app:snapshot')
  },
  characters: {
    list: () => ipcRenderer.invoke('characters:list'),
    get: (id) => ipcRenderer.invoke('characters:get', id),
    create: (input) => ipcRenderer.invoke('characters:create', input),
    duplicate: (id) => ipcRenderer.invoke('characters:duplicate', id),
    delete: (id) => ipcRenderer.invoke('characters:delete', id),
    rename: (id, name) => ipcRenderer.invoke('characters:rename', id, name),
    saveStage: (input) => ipcRenderer.invoke('characters:save-stage', input),
    export: (id, format) => ipcRenderer.invoke('characters:export', id, format)
  },
  settings: {
    list: () => ipcRenderer.invoke('settings:list'),
    save: (input) => ipcRenderer.invoke('settings:save', input),
    delete: (id) => ipcRenderer.invoke('settings:delete', id),
    test: (id) => ipcRenderer.invoke('settings:test', id)
  },
  ai: {
    assist: (input) => ipcRenderer.invoke('ai:assist', input)
  },
  narrative: {
    overview: () => ipcRenderer.invoke('narrative:overview'),
    list: (filters) => ipcRenderer.invoke('narrative:list', filters),
    get: (id) => ipcRenderer.invoke('narrative:get', id),
    create: (input) => ipcRenderer.invoke('narrative:create', input),
    save: (input) => ipcRenderer.invoke('narrative:save', input),
    delete: (id) => ipcRenderer.invoke('narrative:delete', id),
    saveImpact: (input) => ipcRenderer.invoke('narrative:save-impact', input),
    saveStoryboard: (input) => ipcRenderer.invoke('narrative:save-storyboard', input),
    generateHandoff: (storyId) => ipcRenderer.invoke('narrative:generate-handoff', storyId),
    restoreVersion: (storyId, versionId) => ipcRenderer.invoke('narrative:restore-version', storyId, versionId),
    copyVersion: (storyId, versionId) => ipcRenderer.invoke('narrative:copy-version', storyId, versionId),
    export: (storyId, format) => ipcRenderer.invoke('narrative:export', storyId, format),
    runAi: (input) => ipcRenderer.invoke('narrative:run-ai', input),
    setAiDecision: (recordId, accepted, written) => ipcRenderer.invoke('narrative:set-ai-decision', recordId, accepted, written),
    routes: () => ipcRenderer.invoke('narrative:routes'),
    saveRoute: (route) => ipcRenderer.invoke('narrative:save-route', route),
    prompts: () => ipcRenderer.invoke('narrative:prompts'),
    savePrompt: (taskType, content) => ipcRenderer.invoke('narrative:save-prompt', taskType, content)
  }
}

contextBridge.exposeInMainWorld('yuguangli', api)
// 已发布版本使用该名称；保留别名以避免旧 Renderer 或外部自动化失效。
contextBridge.exposeInMainWorld('jingciyuan', api)
