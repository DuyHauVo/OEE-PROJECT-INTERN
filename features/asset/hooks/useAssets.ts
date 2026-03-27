'use client'

import React, { useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { assetApi } from '@/features/asset/api/asset.api'
import type { CreateAssetDto, UpdateAssetDto } from '@/features/asset/api/asset.api'

export const ASSET_QUERY_KEY = ['assets']

export function useAssets() {
  return useQuery({
    queryKey: ASSET_QUERY_KEY,
    queryFn: assetApi.getAll,
  })
}

export function useCreateAsset() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateAssetDto) => assetApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSET_QUERY_KEY })
      toast.success('Thêm thiết bị thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi thêm thiết bị')
    },
  })
}

export function useUpdateAsset() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateAssetDto }) =>
      assetApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSET_QUERY_KEY })
      toast.success('Cập nhật thiết bị thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi cập nhật')
    },
  })
}

export function useDeleteAsset() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => assetApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSET_QUERY_KEY })
      toast.success('Xóa thiết bị thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi xóa')
    },
  })
}

export interface Equipment {
  id: string
  code: string
  name: string
  areaId: string
  areaName: string
  tbIotDeviceId?: string
  description: string
  status: 'active' | 'inactive'
  purchaseDate: string
}

export function useMappedAssets(): {
  data: Equipment[]
  isLoading: boolean
} {
  const { data: rawAssets = [], isLoading } = useAssets()

  const equipmentList = useMemo<Equipment[]>(() => {
    return rawAssets.map((item: any) => ({
      id: item.id,
      code: item.code,
      name: item.name,
      areaId: item.groupNode?.id || item.groupNodeId || "",
      areaName: item.groupNode?.name || "Chưa xác định",
      tbIotDeviceId: item.tbIotDeviceId,
      description: item.description || "",
      status: item.status?.toLowerCase() === 'active' ? 'active' : 'inactive',
      purchaseDate: item.purchaseDate,
    }))
  }, [rawAssets])

  return {
    data: equipmentList,
    isLoading,
  }
}

