import apiClient, { ApiResponse } from '@/lib/api/client'
import type { SystemUser } from '@/features/system-users/types'

export interface CreateSystemUserPayload {
  code: string
  displayName: string
  email: string
  password: string
  phone?: string
  department?: string
  roleId?: string
  status?: 'active' | 'inactive'
}

export interface UpdateSystemUserPayload {
  code?: string
  displayName?: string
  email?: string
  password?: string
  phone?: string
  department?: string
  roleId?: string
  status?: 'active' | 'inactive'
}

function unwrap<T>(res: { data: ApiResponse<T> | T }): T {
  const body = res.data as any
  return (body?.data ?? body) as T
}

function normalizeUser(row: any): SystemUser {
  const displayName = row.displayName ?? row.name ?? ''
  const name = row.name ?? displayName
  return {
    id: String(row.id),
    code: row.code ?? '',
    name,
    displayName,
    email: row.email ?? '',
    phone: row.phone ?? '',
    department: row.department ?? '',
    roleId: row.roleId ?? '',
    role: row.role ?? '',
    status: row.status === 'inactive' ? 'inactive' : 'active',
    createdAt: row.createdAt,
  }
}

export const systemUsersApi = {
  getAll: async (): Promise<SystemUser[]> => {
    const res = await apiClient.get<ApiResponse<any[]> | any[]>('/system/users')
    const data = unwrap<any[]>(res)
    const list = Array.isArray(data) ? data : []
    return list.map(normalizeUser)
  },

  create: async (payload: CreateSystemUserPayload): Promise<SystemUser> => {
    const res = await apiClient.post('/system/users', payload)
    return normalizeUser(unwrap(res))
  },

  update: async (id: string, payload: UpdateSystemUserPayload): Promise<SystemUser> => {
    const res = await apiClient.put(`/system/users/${id}`, payload)
    return normalizeUser(unwrap(res))
  },

  remove: async (id: string): Promise<{ deleted: boolean }> => {
    const res = await apiClient.delete(`/system/users/${id}`)
    return unwrap<{ deleted: boolean }>(res)
  },
}
