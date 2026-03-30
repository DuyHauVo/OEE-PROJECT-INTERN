import apiClient from '@/lib/api/client'

export interface ProductCycle {
  id: string
  assetId: string
  productId: string
  productCode: string
  productName: string
  cycleTimeSec: number
  quantityFactor: number
  targetPerHour: number
  status: 'ACTIVE' | 'INACTIVE'
  createdAt?: string
  updatedAt?: string
}

export interface CreateProductCycleDto {
  assetId: string
  productId: string
  cycleTimeSec: number
  quantityFactor?: number
  status?: 'ACTIVE' | 'INACTIVE'
}

export interface UpdateProductCycleDto extends Partial<CreateProductCycleDto> {}

const normalizeProductCycle = (item: any): ProductCycle => ({
  id: item.id || item._id,
  assetId: item.assetId,
  productId: item.productId,
  productCode: item.productCode,
  productName: item.productName,
  cycleTimeSec: Number(item.cycleTimeSec || 0),
  quantityFactor:
    item.quantityFactor !== undefined && item.quantityFactor !== null
      ? Number(item.quantityFactor)
      : 1,
  targetPerHour: Number(item.targetPerHour || 0),
  status: item.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
})

export const productCyclesApi = {
  getByAsset: async (assetId: string): Promise<ProductCycle[]> => {
    const res = await apiClient.get('/product-cycles', { params: { assetId } })
    const result = res.data
    const items = Array.isArray(result) ? result : (result?.data ?? [])
    return items.map(normalizeProductCycle)
  },

  create: async (dto: CreateProductCycleDto): Promise<ProductCycle> => {
    const res = await apiClient.post('/product-cycles', dto)
    const item = res.data?.data ?? res.data
    return normalizeProductCycle(item)
  },

  update: async (id: string, dto: UpdateProductCycleDto): Promise<ProductCycle> => {
    const res = await apiClient.put(`/product-cycles/${id}`, dto)
    const item = res.data?.data ?? res.data
    return normalizeProductCycle(item)
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/product-cycles/${id}`)
  },
}
