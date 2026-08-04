import { useEffect } from 'react'
import { CreateCharacter } from './components/CreateCharacter'
import { Home } from './components/Home'
import { Settings } from './components/Settings'
import { Workspace } from './components/Workspace'
import { CreateStory } from './components/CreateStory'
import { NarrativeHome } from './components/NarrativeHome'
import { StoryWorkspace } from './components/StoryWorkspace'
import { useAppStore } from './store'

export function App(): React.JSX.Element {
  const { page, notice, setPage, refreshCharacters, refreshStories } = useAppStore()

  useEffect(() => {
    void refreshCharacters()
    void refreshStories()
  }, [refreshCharacters, refreshStories])

  return (
    <div className="app-shell">
      <header className="app-header">
        <button className="brand" onClick={() => setPage('home')} aria-label="返回角色首页">
          <span className="brand-mark">镜</span>
          <span><strong>镜次元</strong><small>角色创建器</small></span>
        </button>
        <nav>
          <button className={page === 'home' ? 'nav-active' : ''} onClick={() => setPage('home')}>角色</button>
          <button className={['narrative', 'story-create', 'story-workspace'].includes(page) ? 'nav-active' : ''} onClick={() => setPage('narrative')}>品牌叙事</button>
          <button className={page === 'settings' ? 'nav-active' : ''} onClick={() => setPage('settings')}>模型设置</button>
        </nav>
      </header>

      <main className={['workspace', 'story-workspace'].includes(page) ? 'main-workspace' : 'main-page'}>
        {page === 'home' && <Home />}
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
