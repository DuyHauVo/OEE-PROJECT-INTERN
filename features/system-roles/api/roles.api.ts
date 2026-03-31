import apiClient, { ApiResponse } from '@/lib/api/client'

export interface TenantRoleDto {
  id: string
  tenantId?: string
  name: string
  description: string
  color: string
  permissions: string[]
  userCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface CreateRolePayload {
  name: string
  description?: string
  color?: string
  permissions?: string[]
}

export interface UpdateRolePayload {
  name?: string
  description?: string
  color?: string
  permissions?: string[]
}

function unwrap<T>(res: { data: ApiResponse<T> | T }): T {
  const body = res.data as any
  return (body?.data ?? body) as T
}

export const systemRolesApi = {
  getAll: async (): Promise<TenantRoleDto[]> => {
    const res = await apiClient.get<ApiResponse<TenantRoleDto[]> | TenantRoleDto[]>('/system/roles')
    const data = unwrap<TenantRoleDto[]>(res)
    return Array.isArray(data) ? data : []
  },

  create: async (payload: CreateRolePayload): Promise<TenantRoleDto> => {
    const res = await apiClient.post('/system/roles', payload)
    return unwrap<TenantRoleDto>(res)
  },

  update: async (id: string, payload: UpdateRolePayload): Promise<TenantRoleDto> => {
    const res = await apiClient.put(`/system/roles/${id}`, payload)
    return unwrap<TenantRoleDto>(res)
  },

  remove: async (id: string): Promise<{ deleted: boolean }> => {
    const res = await apiClient.delete(`/system/roles/${id}`)
    return unwrap<{ deleted: boolean }>(res)
  },
}
