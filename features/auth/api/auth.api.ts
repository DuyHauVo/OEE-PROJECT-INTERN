import apiClient from '@/lib/api/client'
import type { ApiResponse } from '@/lib/api/client'

export interface LoginDto {
  email: string
  password: string
}

export interface AuthUser {
  id: string
  email: string
  authority: string
  tenantId?: string
  roleId?: string
  permissions?: string[]
}

export interface AuthResponse {
  accessToken?: string
  token?: string
  user?: AuthUser
  authority?: string
}

export const authApi = {
  login: async (dto: LoginDto): Promise<AuthResponse> => {
    const res = await apiClient.post<ApiResponse<AuthResponse> | AuthResponse>(
      '/auth/login',
      dto
    )
    const body: any = res.data
    return body?.data ?? body
  },

  logout: async (): Promise<{ success?: boolean; message?: string }> => {
    const res = await apiClient.post<ApiResponse<any> | any>('/auth/logout')
    const body: any = res.data
    return body?.data ?? body
  },
}

