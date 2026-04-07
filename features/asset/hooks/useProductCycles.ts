'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  type CreateProductCycleDto,
  productCyclesApi,
  type UpdateProductCycleDto,
  type ProductCycle,
} from '@/features/asset/api/product-cycles.api'

export type { ProductCycle }

export const PRODUCT_CYCLES_QUERY_KEY = ['product-cycles'] as const

export function useProductCycles(assetId?: string) {
  return useQuery({
    queryKey: [...PRODUCT_CYCLES_QUERY_KEY, assetId],
    queryFn: () => productCyclesApi.getByAsset(assetId as string),
    enabled: Boolean(assetId),
  })
}

export function useCreateProductCycle(assetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateProductCycleDto) => productCyclesApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...PRODUCT_CYCLES_QUERY_KEY, assetId],
      })
      toast.success('Thêm sản phẩm & chu kỳ thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi thêm dữ liệu')
    },
  })
}

export function useUpdateProductCycle(assetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateProductCycleDto }) =>
      productCyclesApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...PRODUCT_CYCLES_QUERY_KEY, assetId],
      })
      toast.success('Cập nhật sản phẩm & chu kỳ thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi cập nhật dữ liệu')
    },
  })
}

export function useDeleteProductCycle(assetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => productCyclesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...PRODUCT_CYCLES_QUERY_KEY, assetId],
      })
      toast.success('Xóa sản phẩm & chu kỳ thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi xóa dữ liệu')
    },
  })
}
