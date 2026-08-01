import { contextBridge, ipcRenderer } from 'electron'
import type { DesktopApi } from '../shared/types'

const invoke=<T>(channel:string,...args:unknown[]):Promise<T>=>ipcRenderer.invoke(channel,...args) as Promise<T>
const api:DesktopApi={
  app:{snapshot:()=>invoke('app:snapshot')},dashboard:{get:()=>invoke('dashboard:get')},
  products:{list:(f)=>invoke('products:list',f),get:(id)=>invoke('products:get',id),save:(i)=>invoke('products:save',i),duplicate:(id)=>invoke('products:duplicate',id),remove:(id)=>invoke('products:remove',id),setStatus:(ids,s)=>invoke('products:set-status',ids,s),removeSamples:()=>invoke('products:remove-samples'),listSkus:(f)=>invoke('products:list-skus',f)},
  suppliers:{list:()=>invoke('suppliers:list'),save:(i)=>invoke('suppliers:save',i)},
  schemes:{list:()=>invoke('schemes:list'),get:(id)=>invoke('schemes:get',id),generate:(i)=>invoke('schemes:generate',i),save:(i)=>invoke('schemes:save',i),duplicate:(id)=>invoke('schemes:duplicate',id),remove:(id)=>invoke('schemes:remove',id),refresh:(id)=>invoke('schemes:refresh',id),export:(id,f)=>invoke('schemes:export',id,f)},
  profits:{list:()=>invoke('profits:list'),get:(id)=>invoke('profits:get',id),createFromScheme:(id)=>invoke('profits:create-from-scheme',id),save:(i)=>invoke('profits:save',i),remove:(id)=>invoke('profits:remove',id)},
  data:{previewImport:()=>invoke('data:preview-import'),commitImport:(t,m)=>invoke('data:commit-import',t,m),exportProducts:(s,f,format,c)=>invoke('data:export-products',s,f,format,c)},
  backup:{create:()=>invoke('backup:create'),restore:()=>invoke('backup:restore'),list:()=>invoke('backup:list')},
  settings:{get:()=>invoke('settings:get'),save:(i)=>invoke('settings:save',i),test:()=>invoke('settings:test'),aiSchemeSummary:(id)=>invoke('settings:ai-summary',id)},
  files:{pickImage:()=>invoke('files:pick-image'),imageData:(path)=>invoke('files:image-data',path)}
}
contextBridge.exposeInMainWorld('jingku',api)
