import { create } from 'zustand'
import type { CharacterListItem, CharacterRecord } from '../../shared/types'

type Page = 'home' | 'create' | 'workspace' | 'settings'

interface AppState {
  page: Page
  characters: CharacterListItem[]
  activeCharacter: CharacterRecord | null
  loading: boolean
  notice: { kind: 'success' | 'error' | 'info'; text: string } | null
  setPage: (page: Page) => void
  setNotice: (notice: AppState['notice']) => void
  refreshCharacters: () => Promise<void>
  openCharacter: (id: string) => Promise<void>
  setActiveCharacter: (character: CharacterRecord | null) => void
}

function readableError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message.replace(/^Error invoking remote method '[^']+': Error: /, '')
}

export const useAppStore = create<AppState>((set) => ({
  page: 'home',
  characters: [],
  activeCharacter: null,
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
      set({ characters: await window.jingciyuan.characters.list() })
    } catch (error) {
      set({ notice: { kind: 'error', text: readableError(error) } })
    } finally {
      set({ loading: false })
    }
  },
  openCharacter: async (id) => {
    set({ loading: true })
    try {
      const activeCharacter = await window.jingciyuan.characters.get(id)
      set({ activeCharacter, page: 'workspace' })
    } catch (error) {
      set({ notice: { kind: 'error', text: readableError(error) } })
    } finally {
      set({ loading: false })
    }
  },
  setActiveCharacter: (activeCharacter) => set({ activeCharacter })
}))

export { readableError }
