import { create } from 'zustand'
import type { CharacterListItem, CharacterRecord } from '../../shared/types'
import type { StoryListItem, StoryRecord } from '../../shared/story-types'

export type Page = 'brand-dashboard' | 'brand-inbox' | 'brand-core' | 'brand-products' | 'brand-campaigns' | 'visual-os' | 'brand-decisions' | 'brand-ai' | 'hub-dashboard' | 'hub-inbox' | 'hub-assets' | 'hub-compare' | 'hub-characters' | 'hub-search' | 'hub-migrations' | 'hub-settings' | 'home' | 'create' | 'workspace' | 'settings' | 'narrative' | 'story-create' | 'story-workspace'

interface AppState {
  page: Page
  characters: CharacterListItem[]
  activeCharacter: CharacterRecord | null
  stories: StoryListItem[]
  activeStory: StoryRecord | null
  loading: boolean
  notice: { kind: 'success' | 'error' | 'info'; text: string } | null
  setPage: (page: Page) => void
  setNotice: (notice: AppState['notice']) => void
  refreshCharacters: () => Promise<void>
  openCharacter: (id: string) => Promise<void>
  setActiveCharacter: (character: CharacterRecord | null) => void
  refreshStories: () => Promise<void>
  openStory: (id: string) => Promise<void>
  setActiveStory: (story: StoryRecord | null) => void
}

function readableError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message.replace(/^Error invoking remote method '[^']+': Error: /, '')
}

export const useAppStore = create<AppState>((set) => ({
  page: 'brand-dashboard',
  characters: [],
  activeCharacter: null,
  stories: [],
  activeStory: null,
  loading: false,
  notice: null,
  setPage: (page) => set({ page }),
  setNotice: (notice) => {
    set({ notice })
    if (notice) window.setTimeout(() => set((state) => state.notice === notice ? { notice: null } : state), 3500)
  },
  refreshCharacters: async () => {
    set({ loading: true })
    try {
      set({ characters: await window.yuguangli.characters.list() })
    } catch (error) {
      set({ notice: { kind: 'error', text: readableError(error) } })
    } finally {
      set({ loading: false })
    }
  },
  openCharacter: async (id) => {
    set({ loading: true })
    try {
      const activeCharacter = await window.yuguangli.characters.get(id)
      set({ activeCharacter, page: 'workspace' })
    } catch (error) {
      set({ notice: { kind: 'error', text: readableError(error) } })
    } finally {
      set({ loading: false })
    }
  },
  setActiveCharacter: (activeCharacter) => set({ activeCharacter }),
  refreshStories: async () => {
    set({ loading: true })
    try {
      set({ stories: await window.yuguangli.narrative.list() })
    } catch (error) {
      set({ notice: { kind: 'error', text: readableError(error) } })
    } finally {
      set({ loading: false })
    }
  },
  openStory: async (id) => {
    set({ loading: true })
    try {
      const activeStory = await window.yuguangli.narrative.get(id)
      set({ activeStory, page: 'story-workspace' })
    } catch (error) {
      set({ notice: { kind: 'error', text: readableError(error) } })
    } finally {
      set({ loading: false })
    }
  },
  setActiveStory: (activeStory) => set({ activeStory })
}))

export { readableError }
