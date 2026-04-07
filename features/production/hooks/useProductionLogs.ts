'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  productionLogsApi,
  type CompleteProductionLogDto,
  type StartProductionDto,
  type UpdateProductionLogDto,
} from '@/features/production/api/production-logs.api'
import { ASSIGNMENTS_QUERY_KEY } from './useAssignmentsApi'

export const PRODUCTION_LOGS_QUERY_KEY = ['production-logs'] as const

export function useProductionLogsQuery(filters?: Record<string, string | undefined>) {
  return useQuery({
    queryKey: [...PRODUCTION_LOGS_QUERY_KEY, filters],
    queryFn: () => productionLogsApi.getAll(filters),
  })
}

export function useProductionLogByIdQuery(
  logId: string | undefined,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options
  return useQuery({
    queryKey: [...PRODUCTION_LOGS_QUERY_KEY, 'detail', logId],
    queryFn: () => productionLogsApi.getById(logId!),
    enabled: Boolean(logId) && enabled,
    staleTime: 0,
  })
}

export function useStartProductionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: StartProductionDto) => productionLogsApi.start(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PRODUCTION_LOGS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
      toast.success('Bắt đầu sản xuất thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi bắt đầu sản xuất')
    },
  })
}

export function useUpdateProductionLogMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateProductionLogDto }) =>
      productionLogsApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PRODUCTION_LOGS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
      toast.success('Đã cập nhật tiến độ sản xuất')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi cập nhật tiến độ')
    },
  })
}

export function useCompleteProductionLogMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: CompleteProductionLogDto }) =>
      productionLogsApi.complete(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PRODUCTION_LOGS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
      toast.success('Hoàn thành sản xuất thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi hoàn thành sản xuất')
    },
  })
}

export function usePauseProductionLogMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => productionLogsApi.pause(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PRODUCTION_LOGS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi tạm dừng')
    },
  })
}

export function useResumeProductionLogMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => productionLogsApi.resume(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PRODUCTION_LOGS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi tiếp tục')
    },
  })
}
