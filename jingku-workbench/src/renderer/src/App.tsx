import { useEffect, useMemo, useState } from 'react'
import { Dashboard } from './pages/Dashboard'
import { ProductsPage } from './pages/ProductsPage'
import { SchemesPage } from './pages/SchemesPage'
import { SchemeHistory } from './pages/SchemeHistory'
import { ProfitPage } from './pages/ProfitPage'
import { DataPage } from './pages/DataPage'
import { SettingsPage } from './pages/SettingsPage'
import { BRAND } from '../../shared/brand'

type Page='dashboard'|'products'|'schemes'|'profits'|'history'|'data'|'settings'
const titles:Record<Page,string>={dashboard:'工作台首页',products:'商品资料库',schemes:'方案生成器',profits:'利润计算器',history:'历史方案',data:'数据导入导出',settings:'系统设置'}
const nav:Array<[Page,string,string]>=[['dashboard','⌂','工作台首页'],['products','▦','商品资料库'],['schemes','✦','方案生成器'],['profits','¥','利润计算器'],['history','◷','历史方案'],['data','⇄','数据导入导出'],['settings','⚙','系统设置']]

export function App(){
  const[page,setPage]=useState<Page>('dashboard'),[targetId,setTargetId]=useState<string|undefined>(),[search,setSearch]=useState(''),[toast,setToast]=useState('')
  const navigate=(next:string,id?:string)=>{setPage(next as Page);setTargetId(id);if(next!=='products')setSearch('')}
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),3500);return()=>clearTimeout(timer)},[toast])
  const content=useMemo(()=>{
    const common={targetId,navigate,notify:setToast}
    if(page==='dashboard')return <Dashboard navigate={navigate}/>
    if(page==='products')return <ProductsPage {...common} globalSearch={search}/>
    if(page==='schemes')return <SchemesPage {...common}/>
    if(page==='history')return <SchemeHistory {...common}/>
    if(page==='profits')return <ProfitPage {...common}/>
    if(page==='data')return <DataPage notify={setToast}/>
    return <SettingsPage notify={setToast}/>
  },[page,targetId,search])
  return <div className="app-shell"><aside><div className="brand"><div className="brand-mark">余</div><div><strong>{BRAND.nameZh}</strong><small>经营工作台</small></div></div><nav>{nav.map(([id,icon,label])=><button key={id} className={page===id?'active':''} onClick={()=>navigate(id)}><span>{icon}</span>{label}</button>)}</nav><div className="sidebar-foot"><span className="status-dot"></span><div><strong>本地数据模式</strong><small>无需联网即可使用</small></div></div></aside><main><header className="topbar"><div><span className="breadcrumb">{BRAND.shortCode} / {titles[page]}</span><h1>{titles[page]}</h1></div><div className="top-actions"><label className="global-search"><span>⌕</span><input value={search} onChange={(e)=>{setSearch(e.target.value);if(page!=='products')navigate('products')}} placeholder="搜索商品名称或 SKU"/></label><button onClick={()=>navigate('products','new')}>＋ 新建商品</button><button className="primary" onClick={()=>navigate('schemes','new')}>✦ 新建方案</button><button className="icon-button" title="数据备份" onClick={async()=>{const r=await window.jingku.backup.create();if(r)setToast(`备份已保存：${r.path}`)}}>↥</button></div></header><div className="content">{content}</div></main>{toast&&<div className="toast">✓ {toast}</div>}</div>
}
