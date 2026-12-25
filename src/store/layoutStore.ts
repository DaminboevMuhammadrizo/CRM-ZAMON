import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface LayoutState {
  /** The wide sidebar with labels next to the icons; otherwise a narrow rail. */
  sidebarExpanded: boolean
  toggleSidebar: () => void
  menuOpen: boolean
  setMenuOpen: (menuOpen: boolean) => void
}

export const useLayoutStore = create<LayoutState>()(
  persist(
    (set) => ({
      sidebarExpanded: false,
      toggleSidebar: () => set((state) => ({ sidebarExpanded: !state.sidebarExpanded })),
      menuOpen: false,
      setMenuOpen: (menuOpen) => set({ menuOpen }),
    }),
    {
      name: 'prohome-layout',
      version: 1,
      // The sidebar was redesigned: everyone starts with it closed again.
      migrate: () => ({ sidebarExpanded: false }),
      partialize: ({ sidebarExpanded }) => ({ sidebarExpanded }),
    }
  )
)
