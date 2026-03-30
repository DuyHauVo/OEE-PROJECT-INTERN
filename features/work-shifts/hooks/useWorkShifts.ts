'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  workShiftsApi,
  type CreateWorkShiftDto,
  type UpdateWorkShiftDto,
} from '@/features/work-shifts/api/work-shifts.api'

export const WORK_SHIFTS_QUERY_KEY = ['work-shifts'] as const

export function useWorkShiftsQuery() {
  return useQuery({
    queryKey: WORK_SHIFTS_QUERY_KEY,
    queryFn: workShiftsApi.getAll,
  })
}

/** @deprecated Prefer `useWorkShiftsQuery` */
export function useWorkShifts() {
  return useWorkShiftsQuery()
}

export function useCreateWorkShiftMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateWorkShiftDto) => workShiftsApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WORK_SHIFTS_QUERY_KEY })
      toast.success('Đã tạo ca làm việc')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể tạo ca làm việc')
    },
  })
}

export function useUpdateWorkShiftMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateWorkShiftDto }) =>
      workShiftsApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WORK_SHIFTS_QUERY_KEY })
      toast.success('Đã cập nhật ca làm việc')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể cập nhật ca làm việc')
    },
  })
}

export function useDeleteWorkShiftMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => workShiftsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WORK_SHIFTS_QUERY_KEY })
      toast.success('Đã xóa ca làm việc')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể xóa ca làm việc')
    },
  })
}
