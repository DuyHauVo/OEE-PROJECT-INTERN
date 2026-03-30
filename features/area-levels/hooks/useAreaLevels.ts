'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  areaLevelsApi,
  type CreateAreaLevelDto,
  type UpdateAreaLevelDto,
} from '@/features/area-levels/api/area-levels.api'

export const AREA_LEVELS_QUERY_KEY = ['area-levels'] as const

export function useAreaLevelsQuery() {
  return useQuery({
    queryKey: AREA_LEVELS_QUERY_KEY,
    queryFn: areaLevelsApi.getAll,
  })
}

export function useSeedAreaLevelsMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => areaLevelsApi.seedDefaults(),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: AREA_LEVELS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['group-nodes'] })
      if (data.createdLevels || data.backfilledNodes > 0) {
        toast.success(
          data.createdLevels
            ? 'Đã khởi tạo tầng mặc định và đồng bộ khu vực'
            : 'Đã đồng bộ tầng cho khu vực',
        )
      }
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || 'Không thể khởi tạo tầng mặc định',
      )
    },
  })
}

export function useCreateAreaLevelMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateAreaLevelDto) => areaLevelsApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AREA_LEVELS_QUERY_KEY })
      toast.success('Đã thêm tầng')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể thêm tầng')
    },
  })
}

export function useUpdateAreaLevelMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateAreaLevelDto }) =>
      areaLevelsApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AREA_LEVELS_QUERY_KEY })
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể cập nhật tầng')
    },
  })
}

export function useDeleteAreaLevelMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => areaLevelsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AREA_LEVELS_QUERY_KEY })
      toast.success('Đã xóa tầng')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể xóa tầng')
    },
  })
}

