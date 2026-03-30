import apiClient from '@/lib/api/client'

export interface ProductionAreaLevel {
  id: string
  tenantId?: string
  order: number
  shortCode: string
  name: string
  color: string
  createdAt?: string
  updatedAt?: string
}

export interface CreateAreaLevelDto {
  name: string
  color?: string
}

export type UpdateAreaLevelDto = Partial<CreateAreaLevelDto>

function normalizeLevel(raw: any): ProductionAreaLevel {
  return {
    id: String(raw.id ?? raw._id ?? ''),
    tenantId: raw.tenantId,
    order: Number(raw.order ?? 0),
    shortCode: String(raw.shortCode ?? ''),
    name: String(raw.name ?? ''),
    color: String(raw.color ?? ''),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  }
}

export const areaLevelsApi = {
  getAll: async (): Promise<ProductionAreaLevel[]> => {
    const res = await apiClient.get('/area-levels')
    const result = res.data
    const items = Array.isArray(result) ? result : (result?.data ?? [])
    return items.map(normalizeLevel)
  },

  create: async (dto: CreateAreaLevelDto): Promise<ProductionAreaLevel> => {
    const res = await apiClient.post('/area-levels', dto)
    const item = res.data?.data ?? res.data
    return normalizeLevel(item)
  },

  update: async (
    id: string,
    dto: UpdateAreaLevelDto,
  ): Promise<ProductionAreaLevel> => {
    const res = await apiClient.patch(`/area-levels/${id}`, dto)
    const item = res.data?.data ?? res.data
    return normalizeLevel(item)
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/area-levels/${id}`)
  },

  seedDefaults: async (): Promise<{
    createdLevels: boolean
    backfilledNodes: number
    levels: ProductionAreaLevel[]
  }> => {
    const res = await apiClient.post('/area-levels/seed-defaults')
    const body = res.data?.data ?? res.data
    return {
      createdLevels: Boolean(body?.createdLevels),
      backfilledNodes: Number(body?.backfilledNodes ?? 0),
      levels: Array.isArray(body?.levels)
        ? body.levels.map(normalizeLevel)
        : [],
    }
  },
}
