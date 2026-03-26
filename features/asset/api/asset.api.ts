import apiClient from '@/lib/api/client'
import type { GroupNode } from '@/features/group-node/api/group-node.api'

export interface Asset {
  id: string
  code: string
  name: string
  description?: string
  status: 'ACTIVE' | 'INACTIVE'
  purchaseDate: string
  groupNodeId?: string
  groupNode?: GroupNode | null
  assetType?: string
  model?: string
  manufacturer?: string
  tbIotDeviceId?: string
  createdAt?: string
  updatedAt?: string
}

export interface CreateAssetDto {
  code: string
  name: string
  purchaseDate: string
  groupNodeId?: string
  description?: string
  status?: 'ACTIVE' | 'INACTIVE'
  assetType?: string
  model?: string
  manufacturer?: string
  tbIotDeviceId?: string
}

export interface UpdateAssetDto extends Partial<CreateAssetDto> {}

export const assetApi = {
  getAll: async (): Promise<Asset[]> => {
    const res = await apiClient.get('/assets')
    const result = res.data
    const items = Array.isArray(result) ? result : (result.data || [])
    return items.map((item: any) => ({
      ...item,
      id: item.id || item._id,
    }))
  },

  getById: async (id: string): Promise<Asset> => {
    const res = await apiClient.get(`/assets/${id}`)
    return res.data
  },

  create: async (dto: CreateAssetDto): Promise<Asset> => {
    const res = await apiClient.post('/assets', dto)
    return res.data
  },

  update: async (id: string, dto: UpdateAssetDto): Promise<Asset> => {
    const res = await apiClient.put(`/assets/${id}`, dto)
    return res.data
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/assets/${id}`)
  },
}
