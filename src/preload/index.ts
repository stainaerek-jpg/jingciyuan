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
  brandOs: {
    knowledge: {
      status: () => ipcRenderer.invoke('brand-os:knowledge:status'),
      refresh: () => ipcRenderer.invoke('brand-os:knowledge:refresh'),
      openRoot: () => ipcRenderer.invoke('brand-os:knowledge:open-root')
    },
    dashboard: { get: () => ipcRenderer.invoke('brand-os:dashboard:get') },
    core: {
      list: () => ipcRenderer.invoke('brand-os:core:list'),
      assetDataUrl: (currentPath, source) => ipcRenderer.invoke('brand-os:core:asset-data-url', currentPath, source),
      proposals: () => ipcRenderer.invoke('brand-os:core:proposals'),
      propose: (input) => ipcRenderer.invoke('brand-os:core:propose', input),
      decide: (input) => ipcRenderer.invoke('brand-os:core:decide', input)
    },
    products: {
      list: () => ipcRenderer.invoke('brand-os:products:list'),
      get: (id) => ipcRenderer.invoke('brand-os:products:get', id),
      create: (input) => ipcRenderer.invoke('brand-os:products:create', input),
      save: (input) => ipcRenderer.invoke('brand-os:products:save', input)
    },
    campaigns: {
      list: () => ipcRenderer.invoke('brand-os:campaigns:list'),
      get: (id) => ipcRenderer.invoke('brand-os:campaigns:get', id),
      create: (input) => ipcRenderer.invoke('brand-os:campaigns:create', input),
      save: (input) => ipcRenderer.invoke('brand-os:campaigns:save', input),
      transition: (input) => ipcRenderer.invoke('brand-os:campaigns:transition', input),
      progress: (id) => ipcRenderer.invoke('brand-os:campaigns:progress', id)
    },
    inbox: {
      list: () => ipcRenderer.invoke('brand-os:inbox:list'),
      get: (id) => ipcRenderer.invoke('brand-os:inbox:get', id),
      create: (input) => ipcRenderer.invoke('brand-os:inbox:create', input),
      save: (input) => ipcRenderer.invoke('brand-os:inbox:save', input),
      transition: (input) => ipcRenderer.invoke('brand-os:inbox:transition', input),
      promote: (input) => ipcRenderer.invoke('brand-os:inbox:promote', input),
      suggest: (id) => ipcRenderer.invoke('brand-os:inbox:suggest', id),
      chooseFile: () => ipcRenderer.invoke('brand-os:inbox:choose-file')
    },
    briefs: {
      list: (campaignId) => ipcRenderer.invoke('brand-os:briefs:list', campaignId),
      get: (id) => ipcRenderer.invoke('brand-os:briefs:get', id),
      generate: (input) => ipcRenderer.invoke('brand-os:briefs:generate', input),
      review: (input) => ipcRenderer.invoke('brand-os:briefs:review', input),
      approve: (input) => ipcRenderer.invoke('brand-os:briefs:approve', input),
      exportHtml: (id) => ipcRenderer.invoke('brand-os:briefs:export-html', id),
      exportDocx: (id) => ipcRenderer.invoke('brand-os:briefs:export-docx', id)
    },
    internalReports: {
      list: (campaignId) => ipcRenderer.invoke('brand-os:internal-reports:list', campaignId),
      get: (id) => ipcRenderer.invoke('brand-os:internal-reports:get', id),
      generate: (input) => ipcRenderer.invoke('brand-os:internal-reports:generate', input),
      exportHtml: (id) => ipcRenderer.invoke('brand-os:internal-reports:export-html', id),
      exportDocx: (id) => ipcRenderer.invoke('brand-os:internal-reports:export-docx', id)
    },
    decisions: {
      list: () => ipcRenderer.invoke('brand-os:decisions:list'),
      create: (input) => ipcRenderer.invoke('brand-os:decisions:create', input)
    },
    ai: {
      preview: (input) => ipcRenderer.invoke('brand-os:ai:preview', input),
      run: (input) => ipcRenderer.invoke('brand-os:ai:run', input),
      history: () => ipcRenderer.invoke('brand-os:ai:history'),
      saveResult: (input) => ipcRenderer.invoke('brand-os:ai:save-result', input)
    }
  },
  vos: {
    dashboard: () => ipcRenderer.invoke('vos:dashboard'),
    campaignOverview: (campaignId) => ipcRenderer.invoke('vos:campaign-overview', campaignId),
    chooseFiles: () => ipcRenderer.invoke('vos:choose-files'),
    assets: {
      list: (filters) => ipcRenderer.invoke('vos:assets:list', filters),
      get: (assetId) => ipcRenderer.invoke('vos:assets:get', assetId),
      import: (input) => ipcRenderer.invoke('vos:assets:import', input),
      importReferences: (input) => ipcRenderer.invoke('vos:assets:import-references', input),
      update: (input) => ipcRenderer.invoke('vos:assets:update', input),
      previewDataUrl: (fileId) => ipcRenderer.invoke('vos:assets:preview', fileId)
    },
    rules: {
      get: (campaignId) => ipcRenderer.invoke('vos:rules:get', campaignId),
      save: (input) => ipcRenderer.invoke('vos:rules:save', input)
    },
    templates: {
      list: (scope, campaignId) => ipcRenderer.invoke('vos:templates:list', scope, campaignId),
      create: (input) => ipcRenderer.invoke('vos:templates:create', input),
      update: (input) => ipcRenderer.invoke('vos:templates:update', input),
      derive: (input) => ipcRenderer.invoke('vos:templates:derive', input),
      history: (templateId) => ipcRenderer.invoke('vos:templates:history', templateId)
    },
    photography: {
      list: () => ipcRenderer.invoke('vos:photography:list'),
      save: (input) => ipcRenderer.invoke('vos:photography:save', input),
      history: (photographyTemplateId) => ipcRenderer.invoke('vos:photography:history', photographyTemplateId)
    },
    standards: {
      latest: () => ipcRenderer.invoke('vos:standards:latest'),
      history: (section) => ipcRenderer.invoke('vos:standards:history', section),
      createVersion: (input) => ipcRenderer.invoke('vos:standards:create-version', input)
    },
    archive: {
      list: (filters) => ipcRenderer.invoke('vos:archive:list', filters),
      create: (input) => ipcRenderer.invoke('vos:archive:create', input),
      restore: (recordId) => ipcRenderer.invoke('vos:archive:restore', recordId)
    },
    records: {
      list: (assetId, campaignId) => ipcRenderer.invoke('vos:records:list', assetId, campaignId),
      create: (input) => ipcRenderer.invoke('vos:records:create', input)
    }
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
