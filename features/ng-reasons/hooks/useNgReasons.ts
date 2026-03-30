'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  ngReasonsApi,
  type CreateNgReasonDto,
  type UpdateNgReasonDto,
} from '@/features/ng-reasons/api/ng-reasons.api'

export const NG_REASONS_QUERY_KEY = ['ng-reasons'] as const

export function useNgReasonsQuery(filters?: { productId?: string }) {
  return useQuery({
    queryKey: [...NG_REASONS_QUERY_KEY, filters],
    queryFn: () => ngReasonsApi.getAll(filters),
  })
}

/** @deprecated Prefer `useNgReasonsQuery`; kept for backward compatibility */
export function useNgReasons(filters?: { productId?: string }) {
  return useNgReasonsQuery(filters)
}

export function useCreateNgReasonMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateNgReasonDto) => ngReasonsApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NG_REASONS_QUERY_KEY })
      toast.success('Đã tạo nguyên nhân NG')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể tạo nguyên nhân NG')
    },
  })
}

export function useUpdateNgReasonMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateNgReasonDto }) =>
      ngReasonsApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NG_REASONS_QUERY_KEY })
      toast.success('Đã cập nhật nguyên nhân NG')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể cập nhật nguyên nhân NG')
    },
  })
}

export function useDeleteNgReasonMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => ngReasonsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NG_REASONS_QUERY_KEY })
      toast.success('Đã xóa nguyên nhân NG')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể xóa nguyên nhân NG')
    },
  })
}
