'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  assignmentsApi,
  type CreateAssignmentDto,
  type UpdateAssignmentDto,
} from '@/features/production/api/assignments.api'

export const ASSIGNMENTS_QUERY_KEY = ['assignments'] as const

export function useAssignmentsQuery() {
  return useQuery({
    queryKey: ASSIGNMENTS_QUERY_KEY,
    queryFn: () => assignmentsApi.getAll(),
  })
}

export function useCreateAssignmentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateAssignmentDto) => assignmentsApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
      toast.success('Tạo phân công thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi tạo phân công')
    },
  })
}

export function useUpdateAssignmentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateAssignmentDto }) =>
      assignmentsApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
      toast.success('Cập nhật phân công thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi cập nhật phân công')
    },
  })
}

export function useUpdateAssignmentStatusMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string
      status: 'DRAFT' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
    }) => assignmentsApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
    },
  })
}

export function useDeleteAssignmentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => assignmentsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSIGNMENTS_QUERY_KEY })
      toast.success('Xóa phân công thành công')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Lỗi khi xóa phân công')
    },
  })
}
