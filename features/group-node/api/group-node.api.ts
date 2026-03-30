import apiClient from '@/lib/api/client'

export interface GroupNode {
  id: string
  name: string
  code: string
  parentId: string | null
  tenantId?: string
  levelId?: string | null
  description?: string
  status?: 'active' | 'inactive'
  createdAt?: string
  updatedAt?: string
}

export interface CreateGroupNodeDto {
  name: string
  code: string
  parentId?: string | null
  description?: string
  levelId?: string | null
  status?: 'active' | 'inactive'
}

export interface UpdateGroupNodeDto {
  name?: string
  code?: string
  parentId?: string | null
  description?: string
  levelId?: string | null
  status?: 'active' | 'inactive'
}

export const groupNodeApi = {
  getAll: async (): Promise<GroupNode[]> => {
    const res = await apiClient.get('/group-nodes')
    const result = res.data
    const items = Array.isArray(result) ? result : (result.data || [])
    return items.map((item: any) => ({
      ...item,
      id: item.id || item._id,
      parentId: item.parentId ?? null,
      levelId: item.levelId ?? null,
      description: item.description ?? '',
      status: item.status === 'inactive' ? 'inactive' : 'active',
    }))
  },

  create: async (dto: CreateGroupNodeDto): Promise<GroupNode> => {
    const res = await apiClient.post('/group-nodes', dto)
    return res.data
  },

  update: async (id: string, dto: UpdateGroupNodeDto): Promise<GroupNode> => {
    const res = await apiClient.put(`/group-nodes/${id}`, dto)
    return res.data
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/group-nodes/${id}`)
  },
}
