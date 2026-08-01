import { contextBridge, ipcRenderer } from 'electron'
import type { JingciyuanApi } from '../shared/types'

const api: JingciyuanApi = {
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
  }
}

contextBridge.exposeInMainWorld('jingciyuan', api)
