'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { oeeVariableMappingApi } from '@/features/oee-variable-mapping/api/oee-variable-mapping.api'
import type {
  CreateOeeVariableMappingDto,
  UpdateOeeVariableMappingDto,
} from '@/features/oee-variable-mapping/api/oee-variable-mapping.api'

export const oeeVariableMappingQueryKeys = {
  all: ['oee-variable-mappings'] as const,
  byAsset: (assetId: string) =>
    [...oeeVariableMappingQueryKeys.all, 'asset', assetId] as const,
  detail: (id: string) =>
    [...oeeVariableMappingQueryKeys.all, 'detail', id] as const,
}

export function useOeeVariableMappingsByAsset(assetId: string | undefined) {
  return useQuery({
    queryKey: assetId
      ? oeeVariableMappingQueryKeys.byAsset(assetId)
      : oeeVariableMappingQueryKeys.all,
    queryFn: () => oeeVariableMappingApi.findByAssetId(assetId!),
    enabled: Boolean(assetId),
  })
}

export function useOeeVariableMapping(id: string | undefined) {
  return useQuery({
    queryKey: id ? oeeVariableMappingQueryKeys.detail(id) : oeeVariableMappingQueryKeys.all,
    queryFn: () => oeeVariableMappingApi.findById(id!),
    enabled: Boolean(id),
  })
}

export function useCreateOeeVariableMapping() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateOeeVariableMappingDto) =>
      oeeVariableMappingApi.create(dto),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: oeeVariableMappingQueryKeys.byAsset(variables.assetId),
      })
      queryClient.invalidateQueries({ queryKey: oeeVariableMappingQueryKeys.all })
      toast.success('Tạo mapping OEE thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi tạo mapping')
    },
  })
}

export function useUpdateOeeVariableMapping() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      dto,
      assetId,
    }: {
      id: string
      dto: UpdateOeeVariableMappingDto
      assetId?: string
    }) => oeeVariableMappingApi.update(id, dto),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: oeeVariableMappingQueryKeys.all })
      if (variables.assetId) {
        queryClient.invalidateQueries({
          queryKey: oeeVariableMappingQueryKeys.byAsset(variables.assetId),
        })
      }
      queryClient.invalidateQueries({
        queryKey: oeeVariableMappingQueryKeys.detail(variables.id),
      })
      toast.success('Cập nhật mapping thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi cập nhật')
    },
  })
}

export function useDeleteOeeVariableMapping() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      assetId,
    }: {
      id: string
      assetId?: string
    }) => oeeVariableMappingApi.delete(id),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: oeeVariableMappingQueryKeys.all })
      if (variables.assetId) {
        queryClient.invalidateQueries({
          queryKey: oeeVariableMappingQueryKeys.byAsset(variables.assetId),
        })
      }
      queryClient.removeQueries({
        queryKey: oeeVariableMappingQueryKeys.detail(variables.id),
      })
      toast.success('Đã xóa mapping')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi xóa')
    },
  })
}
