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

export function App(): React.JSX.Element {
  const { page, notice, setPage, refreshCharacters, refreshStories } = useAppStore()

  useEffect(() => {
    void refreshCharacters()
    void refreshStories()
  }, [refreshCharacters, refreshStories])

  return (
    <div className="app-shell">
      <header className="app-header">
        <button className="brand" onClick={() => setPage('hub-dashboard')} aria-label="返回内容中枢总览">
          <span className="brand-mark">余</span>
          <span><strong>{BRAND.nameZh}</strong><small>品牌内容中枢</small></span>
        </button>
        <nav className="hub-nav">
          <button className={page === 'hub-dashboard' ? 'nav-active' : ''} onClick={() => setPage('hub-dashboard')}>总览</button>
          <button className={page === 'hub-inbox' ? 'nav-active' : ''} onClick={() => setPage('hub-inbox')}>收件箱</button>
          <button className={page === 'hub-assets' ? 'nav-active' : ''} onClick={() => setPage('hub-assets')}>视觉资产库</button>
          <button className={page === 'hub-compare' ? 'nav-active' : ''} onClick={() => setPage('hub-compare')}>图片对比</button>
          <button className={['hub-characters', 'home', 'create', 'workspace'].includes(page) ? 'nav-active' : ''} onClick={() => setPage('hub-characters')}>角色库</button>
          <button className={['narrative', 'story-create', 'story-workspace'].includes(page) ? 'nav-active' : ''} onClick={() => setPage('narrative')}>故事工坊</button>
          <button className={page === 'hub-search' ? 'nav-active' : ''} onClick={() => setPage('hub-search')}>搜索</button>
          <button className={page === 'hub-migrations' ? 'nav-active' : ''} onClick={() => setPage('hub-migrations')}>导入与迁移</button>
          <button className={['hub-settings', 'settings'].includes(page) ? 'nav-active' : ''} onClick={() => setPage('hub-settings')}>系统设置</button>
        </nav>
      </header>

      <main className={['workspace', 'story-workspace'].includes(page) ? 'main-workspace' : 'main-page'}>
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
