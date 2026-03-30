import apiClient from '@/lib/api/client'
import type { NGReason, NgReasonProductApplyScope } from '@/lib/types'

export interface CreateNgReasonDto {
  code: string
  name: string
  productApplyScope: NgReasonProductApplyScope
  productIds?: string[]
  description?: string
  status?: 'ACTIVE' | 'INACTIVE'
}

export type UpdateNgReasonDto = Partial<CreateNgReasonDto>

const normalizeNgReason = (item: any): NGReason => ({
  id: item.id || item._id,
  code: item.code || '',
  name: item.name || item.reasonName || '',
  productApplyScope:
    item.productApplyScope === 'SPECIFIC' ? 'SPECIFIC' : 'ALL',
  productIds: Array.isArray(item.productIds) ? item.productIds.map(String) : [],
  description: item.description || '',
  status: item.status === 'INACTIVE' ? 'inactive' : 'active',
})

export const ngReasonsApi = {
  getAll: async (params?: { productId?: string }): Promise<NGReason[]> => {
    const res = await apiClient.get('/ng-reasons', {
      params: params?.productId ? { productId: params.productId } : undefined,
    })
    const result = res.data
    const items = Array.isArray(result) ? result : (result?.data ?? [])
    return items.map(normalizeNgReason)
  },

  getById: async (id: string): Promise<NGReason> => {
    const res = await apiClient.get(`/ng-reasons/${id}`)
    const item = res.data?.data ?? res.data
    return normalizeNgReason(item)
  },

  create: async (dto: CreateNgReasonDto): Promise<NGReason> => {
    const res = await apiClient.post('/ng-reasons', dto)
    const item = res.data?.data ?? res.data
    return normalizeNgReason(item)
  },

  update: async (id: string, dto: UpdateNgReasonDto): Promise<NGReason> => {
    const res = await apiClient.put(`/ng-reasons/${id}`, dto)
    const item = res.data?.data ?? res.data
    return normalizeNgReason(item)
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/ng-reasons/${id}`)
  },
}
