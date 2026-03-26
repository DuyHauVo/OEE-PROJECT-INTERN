import type { Equipment, Product, ProductionArea } from '@/lib/types'
import { equipment, products, productionAreas } from '@/features/mock-data'

export const productsCatalogApi = {
  getProducts: async (): Promise<Product[]> => products,
  getEquipment: async (): Promise<Equipment[]> => equipment,
  getProductionAreas: async (): Promise<ProductionArea[]> => productionAreas,
}
