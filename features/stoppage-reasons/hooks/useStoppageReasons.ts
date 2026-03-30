'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  stoppageReasonsApi,
  type CreateStoppageReasonDto,
  type UpdateStoppageReasonDto,
} from '@/features/stoppage-reasons/api/stoppage-reasons.api'

export const STOPPAGE_REASONS_QUERY_KEY = ['stoppage-reasons'] as const

export function useStoppageReasonsQuery(filters?: { assetId?: string }) {
  return useQuery({
    queryKey: [...STOPPAGE_REASONS_QUERY_KEY, filters],
    queryFn: () => stoppageReasonsApi.getAll(filters),
  })
}

/** @deprecated Prefer `useStoppageReasonsQuery`; kept for backward compatibility */
export function useStoppageReasons(filters?: { assetId?: string }) {
  return useStoppageReasonsQuery(filters)
}

export function useCreateStoppageReasonMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateStoppageReasonDto) => stoppageReasonsApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STOPPAGE_REASONS_QUERY_KEY })
      toast.success('Đã tạo nguyên nhân dừng máy')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể tạo nguyên nhân dừng máy')
    },
  })
}

export function useUpdateStoppageReasonMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateStoppageReasonDto }) =>
      stoppageReasonsApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STOPPAGE_REASONS_QUERY_KEY })
      toast.success('Đã cập nhật nguyên nhân dừng máy')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể cập nhật nguyên nhân dừng máy')
    },
  })
}

export function useDeleteStoppageReasonMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => stoppageReasonsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STOPPAGE_REASONS_QUERY_KEY })
      toast.success('Đã xóa nguyên nhân dừng máy')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể xóa nguyên nhân dừng máy')
    },
  })
}
