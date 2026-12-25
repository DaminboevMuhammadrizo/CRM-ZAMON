import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '@/types'

interface AuthState {
  user: User | null
  accessToken: string | null
  isAuthenticated: boolean
  setAuth: (user: User, accessToken: string) => void
  /** After the person changes their own details. */
  updateUser: (changes: Partial<User>) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      setAuth: (user, accessToken) => set({ user, accessToken, isAuthenticated: true }),
      updateUser: (changes) => set(({ user }) => ({ user: user && { ...user, ...changes } })),
      logout: () => set({ user: null, accessToken: null, isAuthenticated: false }),
    }),
    { name: 'prohome-auth' }
  )
)
