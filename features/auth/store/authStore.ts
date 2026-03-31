import { create } from 'zustand'

export interface AuthUser {
  id: string
  email: string
  authority: string
  tenantId?: string
  roleId?: string
  permissions?: string[]
}

interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  setAuth: (user: AuthUser, token: string) => void
  clearAuth: () => void
  initFromStorage: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,

  setAuth: (user, token) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', token)
      localStorage.setItem('user', JSON.stringify(user))
    }
    set({ user, accessToken: token })
  },

  clearAuth: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('user')
    }
    set({ user: null, accessToken: null })
  },

  initFromStorage: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken')
      const userStr = localStorage.getItem('user')
      if (token && userStr) {
        try {
          const user = JSON.parse(userStr)
          set({ user, accessToken: token })
        } catch {
          localStorage.removeItem('accessToken')
          localStorage.removeItem('user')
        }
      }
    }
  },
}))

