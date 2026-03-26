'use client'

import { useQuery } from '@tanstack/react-query'
import { workSchedulesApi } from '@/features/work-schedules/api/work-schedules.api'

export const WORK_SCHEDULES_QUERY_KEY = ['work-schedules'] as const

export function useWorkSchedules() {
  return useQuery({
    queryKey: WORK_SCHEDULES_QUERY_KEY,
    queryFn: workSchedulesApi.getAll,
  })
}
