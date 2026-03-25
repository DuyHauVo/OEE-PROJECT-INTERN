import apiClient from './client'

export interface LoginDto {
  email: string
  password: string
}

export interface AuthUser {
  id: string
  email: string
  authority: string
  tenantId?: string
}

export interface AuthResponse {
  accessToken?: string
  token?: string
  user?: AuthUser
  authority?: string
}

export const authApi = {
  login: async (dto: LoginDto): Promise<AuthResponse> => {
    const res = await apiClient.post<AuthResponse>('/auth/login', dto)
    return res.data
  },
}
