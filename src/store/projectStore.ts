import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ProjectState {
  projectId: number | null
  setProjectId: (projectId: number) => void
}

/** The project picked at the top of the page. Leads, statuses, sources and contracts all belong to a project. */
export const useProjectStore = create<ProjectState>()(
  persist((set) => ({ projectId: null, setProjectId: (projectId) => set({ projectId }) }), {
    name: 'prohome-project',
  })
)
