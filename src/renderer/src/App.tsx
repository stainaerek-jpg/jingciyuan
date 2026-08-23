import { useEffect } from 'react'
import { CreateCharacter } from './components/CreateCharacter'
import { Settings } from './components/Settings'
import { Workspace } from './components/Workspace'
import { CreateStory } from './components/CreateStory'
import { NarrativeHome } from './components/NarrativeHome'
import { StoryWorkspace } from './components/StoryWorkspace'
import { useAppStore } from './store'
import { BRAND } from '../../shared/brand'
import { HubAssetLibrary, HubCharacters, HubCompare, HubDashboardPage, HubInbox, HubMigrations, HubSearch, HubSettings } from './components/HubPages'
import { BrandAiPage, BrandCampaignsPage, BrandCorePage, BrandDashboardPage, BrandDecisionsPage, BrandProductsPage } from './components/BrandOsPages'
import { BrandInboxPage } from './components/BrandInboxPage'
import { VisualOsPage } from './components/VisualOsPage'

const brandPages = ['brand-dashboard', 'brand-inbox', 'brand-core', 'brand-products', 'brand-campaigns', 'visual-os', 'brand-decisions', 'brand-ai']
const systemPages = ['hub-migrations', 'hub-settings', 'settings']

export function App(): React.JSX.Element {
  const { page, notice, setPage, refreshCharacters, refreshStories } = useAppStore()
  const workspace = brandPages.includes(page) ? 'brand' : systemPages.includes(page) ? 'system' : 'content'

  useEffect(() => {
    void refreshCharacters()
    void refreshStories()
  }, [refreshCharacters, refreshStories])

  useEffect(() => {
    if (workspace !== 'brand' || CSS.supports('field-sizing', 'content')) return
    const root = document.querySelector('main')
    if (!root) return
    const resize = (textarea: HTMLTextAreaElement) => {
      if (!textarea.closest('.brand-os-page')) return
      textarea.style.height = 'auto'
      textarea.style.height = `${Math.max(78, textarea.scrollHeight)}px`
    }
    const resizeAll = () => root.querySelectorAll<HTMLTextAreaElement>('.brand-os-page textarea').forEach(resize)
    const onInput = (event: Event) => { if (event.target instanceof HTMLTextAreaElement) resize(event.target) }
    const observer = new MutationObserver(resizeAll)
    const timers = [0, 200, 800].map((delay) => window.setTimeout(resizeAll, delay))
    observer.observe(root, { childList: true, subtree: true })
    root.addEventListener('input', onInput)
    window.addEventListener('resize', resizeAll)
    return () => {
      observer.disconnect()
      timers.forEach(window.clearTimeout)
      root.removeEventListener('input', onInput)
      window.removeEventListener('resize', resizeAll)
    }
  }, [page, workspace])

  return (
    <div className="app-shell">
      <header className="app-header">
        <button className="brand" onClick={() => setPage('brand-dashboard')} aria-label="返回品牌驾驶舱">
          <span className="brand-mark">余</span>
          <span><strong>{BRAND.nameZh}</strong><small>品牌内容中枢</small></span>
        </button>
        <div className="workspace-navigation">
          <nav className="workspace-tabs"><button className={workspace === 'brand' ? 'active' : ''} onClick={() => setPage('brand-dashboard')}>品牌经营</button><button className={workspace === 'content' ? 'active' : ''} onClick={() => setPage('hub-dashboard')}>内容生产</button><button className={workspace === 'system' ? 'active' : ''} onClick={() => setPage('hub-settings')}>系统管理</button></nav>
          <nav className="hub-nav">
            {workspace === 'brand' && <><button className={page === 'brand-dashboard' ? 'nav-active' : ''} onClick={() => setPage('brand-dashboard')}>驾驶舱</button><button className={page === 'brand-inbox' ? 'nav-active' : ''} onClick={() => setPage('brand-inbox')}>品牌收件箱</button><button className={page === 'brand-core' ? 'nav-active' : ''} onClick={() => setPage('brand-core')}>品牌罗盘</button><button className={page === 'brand-products' ? 'nav-active' : ''} onClick={() => setPage('brand-products')}>产品定义</button><button className={page === 'brand-campaigns' ? 'nav-active' : ''} onClick={() => setPage('brand-campaigns')}>企划中心</button><button className={page === 'visual-os' ? 'nav-active' : ''} onClick={() => setPage('visual-os')}>Visual OS</button><button className={page === 'brand-decisions' ? 'nav-active' : ''} onClick={() => setPage('brand-decisions')}>决策时间轴</button><button className={page === 'brand-ai' ? 'nav-active' : ''} onClick={() => setPage('brand-ai')}>AI 中枢</button></>}
            {workspace === 'content' && <><button className={page === 'hub-dashboard' ? 'nav-active' : ''} onClick={() => setPage('hub-dashboard')}>内容总览</button><button className={page === 'hub-inbox' ? 'nav-active' : ''} onClick={() => setPage('hub-inbox')}>收件箱</button><button className={page === 'hub-assets' ? 'nav-active' : ''} onClick={() => setPage('hub-assets')}>视觉资产</button><button className={page === 'hub-compare' ? 'nav-active' : ''} onClick={() => setPage('hub-compare')}>图片对比</button><button className={['hub-characters', 'home', 'create', 'workspace'].includes(page) ? 'nav-active' : ''} onClick={() => setPage('hub-characters')}>角色库</button><button className={['narrative', 'story-create', 'story-workspace'].includes(page) ? 'nav-active' : ''} onClick={() => setPage('narrative')}>故事工坊</button><button className={page === 'hub-search' ? 'nav-active' : ''} onClick={() => setPage('hub-search')}>搜索</button></>}
            {workspace === 'system' && <><button className={page === 'hub-migrations' ? 'nav-active' : ''} onClick={() => setPage('hub-migrations')}>导入与迁移</button><button className={page === 'hub-settings' ? 'nav-active' : ''} onClick={() => setPage('hub-settings')}>存储与备份</button><button className={page === 'settings' ? 'nav-active' : ''} onClick={() => setPage('settings')}>模型设置</button></>}
          </nav>
        </div>
      </header>

      <main className={['workspace', 'story-workspace'].includes(page) ? 'main-workspace' : 'main-page'}>
        {page === 'brand-dashboard' && <BrandDashboardPage />}
        {page === 'brand-inbox' && <BrandInboxPage />}
        {page === 'brand-core' && <BrandCorePage />}
        {page === 'brand-products' && <BrandProductsPage />}
        {page === 'brand-campaigns' && <BrandCampaignsPage />}
        {page === 'visual-os' && <VisualOsPage />}
        {page === 'brand-decisions' && <BrandDecisionsPage />}
        {page === 'brand-ai' && <BrandAiPage />}
        {page === 'hub-dashboard' && <HubDashboardPage />}
        {page === 'hub-inbox' && <HubInbox />}
        {page === 'hub-assets' && <HubAssetLibrary />}
        {page === 'hub-compare' && <HubCompare />}
        {['hub-characters', 'home'].includes(page) && <HubCharacters />}
        {page === 'hub-search' && <HubSearch />}
        {page === 'hub-migrations' && <HubMigrations />}
        {page === 'hub-settings' && <HubSettings />}
        {page === 'create' && <CreateCharacter />}
        {page === 'workspace' && <Workspace />}
        {page === 'settings' && <Settings />}
        {page === 'narrative' && <NarrativeHome />}
        {page === 'story-create' && <CreateStory />}
        {page === 'story-workspace' && <StoryWorkspace />}
      </main>

      {notice && <div className={`toast toast-${notice.kind}`}>{notice.text}</div>}
    </div>
  )
}
