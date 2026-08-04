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
  },
  hub: {
    dashboard: {
      get: () => ipcRenderer.invoke('hub:dashboard:get')
    },
    inbox: {
      sources: () => ipcRenderer.invoke('hub:inbox:sources'),
      chooseDirectories: () => ipcRenderer.invoke('hub:inbox:choose-directories'),
      saveSources: (sources) => ipcRenderer.invoke('hub:inbox:save-sources', sources),
      scan: (paths) => ipcRenderer.invoke('hub:inbox:scan', paths),
      chooseFiles: () => ipcRenderer.invoke('hub:inbox:choose-files'),
      importFiles: (request) => ipcRenderer.invoke('hub:inbox:import', request)
    },
    assets: {
      list: (filters) => ipcRenderer.invoke('hub:assets:list', filters),
      get: (id) => ipcRenderer.invoke('hub:assets:get', id),
      update: (input) => ipcRenderer.invoke('hub:assets:update', input),
      softDelete: (id) => ipcRenderer.invoke('hub:assets:soft-delete', id),
      setBestVersion: (assetId, versionId) => ipcRenderer.invoke('hub:assets:set-best-version', assetId, versionId),
      addVersion: (assetId) => ipcRenderer.invoke('hub:assets:add-version', assetId),
      previewDataUrl: (fileId) => ipcRenderer.invoke('hub:assets:preview-data-url', fileId)
    },
    search: {
      query: (request) => ipcRenderer.invoke('hub:search:query', request)
    },
    characters: {
      list: () => ipcRenderer.invoke('hub:characters:list'),
      save: (id) => ipcRenderer.invoke('hub:characters:save', id),
      exportJson: (id) => ipcRenderer.invoke('hub:characters:export-json', id),
      importJson: () => ipcRenderer.invoke('hub:characters:import-json')
    },
    migrations: {
      preview: () => ipcRenderer.invoke('hub:migrations:preview'),
      run: () => ipcRenderer.invoke('hub:migrations:run')
    },
    backups: {
      list: () => ipcRenderer.invoke('hub:backups:list'),
      create: () => ipcRenderer.invoke('hub:backups:create'),
      restore: (id) => ipcRenderer.invoke('hub:backups:restore', id)
    },
    settings: {
      get: () => ipcRenderer.invoke('hub:settings:get'),
      update: (settings) => ipcRenderer.invoke('hub:settings:update', settings),
      revealStorage: () => ipcRenderer.invoke('hub:settings:reveal-storage')
    }
  }
}

contextBridge.exposeInMainWorld('yuguangli', api)
// 已发布版本使用该名称；保留别名以避免旧 Renderer 或外部自动化失效。
contextBridge.exposeInMainWorld('jingciyuan', api)
