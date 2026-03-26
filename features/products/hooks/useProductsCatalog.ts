'use client'

import { useQuery } from '@tanstack/react-query'
import { productsCatalogApi } from '@/features/products/api/products.api'

export const PRODUCTS_QUERY_KEY = ['products-catalog', 'products'] as const
export const EQUIPMENT_CATALOG_QUERY_KEY = ['products-catalog', 'equipment'] as const
export const PRODUCTION_AREAS_QUERY_KEY = ['products-catalog', 'production-areas'] as const

export function useProducts() {
  return useQuery({
    queryKey: PRODUCTS_QUERY_KEY,
    queryFn: productsCatalogApi.getProducts,
  })
}

export function useEquipmentCatalog() {
  return useQuery({
    queryKey: EQUIPMENT_CATALOG_QUERY_KEY,
    queryFn: productsCatalogApi.getEquipment,
  })
}

export function useProductionAreasCatalog() {
  return useQuery({
    queryKey: PRODUCTION_AREAS_QUERY_KEY,
    queryFn: productsCatalogApi.getProductionAreas,
  })
}
