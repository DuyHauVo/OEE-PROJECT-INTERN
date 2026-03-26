'use client'

import { useQuery } from '@tanstack/react-query'
import { workShiftsApi } from '@/features/work-shifts/api/work-shifts.api'

export const WORK_SHIFTS_QUERY_KEY = ['work-shifts'] as const

export function useWorkShifts() {
  return useQuery({
    queryKey: WORK_SHIFTS_QUERY_KEY,
    queryFn: workShiftsApi.getAll,
  })
}
