import apiClient from '@/lib/api/client'
import type { StoppageReason, StoppageReasonAssetApplyScope } from '@/lib/types'

export interface CreateStoppageReasonDto {
  code: string
  name: string
  type: 'STOP' | 'ERROR'
  assetApplyScope: StoppageReasonAssetApplyScope
  assetIds?: string[]
  description?: string
  status?: 'ACTIVE' | 'INACTIVE'
}

export type UpdateStoppageReasonDto = Partial<CreateStoppageReasonDto>

const normalizeStoppageReason = (item: any): StoppageReason => ({
  id: item.id || item._id,
  code: item.code || '',
  name: item.name || item.reasonName || '',
  type: item.type === 'ERROR' ? 'error' : 'stop',
  assetApplyScope:
    item.assetApplyScope === 'SPECIFIC' ? 'SPECIFIC' : 'ALL',
  assetIds: Array.isArray(item.assetIds) ? item.assetIds.map(String) : [],
  description: item.description || '',
  status: item.status === 'INACTIVE' ? 'inactive' : 'active',
})

export const stoppageReasonsApi = {
  getAll: async (params?: { assetId?: string }): Promise<StoppageReason[]> => {
    const res = await apiClient.get('/stoppage-reasons', {
      params: params?.assetId ? { assetId: params.assetId } : undefined,
    })
    const result = res.data
    const items = Array.isArray(result) ? result : (result?.data ?? [])
    return items.map(normalizeStoppageReason)
  },

  getById: async (id: string): Promise<StoppageReason> => {
    const res = await apiClient.get(`/stoppage-reasons/${id}`)
    const item = res.data?.data ?? res.data
    return normalizeStoppageReason(item)
  },

  create: async (dto: CreateStoppageReasonDto): Promise<StoppageReason> => {
    const res = await apiClient.post('/stoppage-reasons', dto)
    const item = res.data?.data ?? res.data
    return normalizeStoppageReason(item)
  },

  update: async (id: string, dto: UpdateStoppageReasonDto): Promise<StoppageReason> => {
    const res = await apiClient.put(`/stoppage-reasons/${id}`, dto)
    const item = res.data?.data ?? res.data
    return normalizeStoppageReason(item)
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/stoppage-reasons/${id}`)
  },
}
