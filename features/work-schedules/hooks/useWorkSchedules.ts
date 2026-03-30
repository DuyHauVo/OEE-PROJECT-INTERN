'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  workSchedulesApi,
  type CreateWorkScheduleDto,
  type UpdateWorkScheduleDto,
} from '@/features/work-schedules/api/work-schedules.api'

export const WORK_SCHEDULES_QUERY_KEY = ['work-schedules'] as const

export function useWorkSchedulesQuery() {
  return useQuery({
    queryKey: WORK_SCHEDULES_QUERY_KEY,
    queryFn: workSchedulesApi.getAll,
  })
}

/** @deprecated Prefer `useWorkSchedulesQuery` */
export function useWorkSchedules() {
  return useWorkSchedulesQuery()
}

export function useCreateWorkScheduleMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateWorkScheduleDto) => workSchedulesApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WORK_SCHEDULES_QUERY_KEY })
      toast.success('Đã tạo lịch làm việc')
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || 'Không thể tạo lịch làm việc',
      )
    },
  })
}

export function useUpdateWorkScheduleMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateWorkScheduleDto }) =>
      workSchedulesApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WORK_SCHEDULES_QUERY_KEY })
      toast.success('Đã cập nhật lịch làm việc')
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || 'Không thể cập nhật lịch làm việc',
      )
    },
  })
}

export function useDeleteWorkScheduleMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => workSchedulesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WORK_SCHEDULES_QUERY_KEY })
      toast.success('Đã xóa lịch làm việc')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Không thể xóa lịch làm việc')
    },
  })
}
