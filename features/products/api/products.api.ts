import type { Equipment, Product, ProductionArea } from '@/lib/types'
import apiClient from '@/lib/api/client'
import { equipment, products, productionAreas } from '@/features/mock-data'

export interface CreateProductDto {
  code: string
  name: string
  unit: string
  description?: string
  status: 'ACTIVE' | 'INACTIVE'
}

export interface UpdateProductDto extends Partial<CreateProductDto> {}

const normalizeProduct = (item: any): Product => ({
  id: item.id || item._id,
  code: item.code,
  name: item.name,
  unit: item.unit,
  description: item.description || '',
  status: item.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
})

export const productsCatalogApi = {
  getProducts: async (): Promise<Product[]> => {
    const res = await apiClient.get('/products')
    const result = res.data
    const items = Array.isArray(result) ? result : (result?.data ?? [])
    return items.map(normalizeProduct)
  },
  createProduct: async (dto: CreateProductDto): Promise<Product> => {
    const res = await apiClient.post('/products', dto)
    const item = res.data?.data ?? res.data
    return normalizeProduct(item)
  },
  updateProduct: async (id: string, dto: UpdateProductDto): Promise<Product> => {
    const res = await apiClient.put(`/products/${id}`, dto)
    const item = res.data?.data ?? res.data
    return normalizeProduct(item)
  },
  deleteProduct: async (id: string): Promise<void> => {
    await apiClient.delete(`/products/${id}`)
  },
  getEquipment: async (): Promise<Equipment[]> => equipment,
  getProductionAreas: async (): Promise<ProductionArea[]> => productionAreas,
}
