'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { productsCatalogApi } from '@/features/products/api/products.api'
import type {
  CreateProductDto,
  UpdateProductDto,
} from '@/features/products/api/products.api'

export const PRODUCTS_QUERY_KEY = ['products-catalog', 'products'] as const
export const EQUIPMENT_CATALOG_QUERY_KEY = ['products-catalog', 'equipment'] as const
export const PRODUCTION_AREAS_QUERY_KEY = ['products-catalog', 'production-areas'] as const

export function useProducts() {
  return useQuery({
    queryKey: PRODUCTS_QUERY_KEY,
    queryFn: productsCatalogApi.getProducts,
  })
}

export function useCreateProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateProductDto) => productsCatalogApi.createProduct(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY })
      toast.success('Thêm sản phẩm thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi thêm sản phẩm')
    },
  })
}

export function useUpdateProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateProductDto }) =>
      productsCatalogApi.updateProduct(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY })
      toast.success('Cập nhật sản phẩm thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi cập nhật sản phẩm')
    },
  })
}

export function useDeleteProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => productsCatalogApi.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY })
      toast.success('Xóa sản phẩm thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi xóa sản phẩm')
    },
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
