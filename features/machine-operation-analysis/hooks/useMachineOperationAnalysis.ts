'use client'

import { useQuery } from '@tanstack/react-query'
import { machineOperationAnalysisApi } from '@/features/machine-operation-analysis/api/machine-operation-analysis.api'

export function useDailyAvailability(
  machineId: string | undefined,
  startDate: string,
  endDate: string,
) {
  return useQuery({
    queryKey: ['machine-operation-analysis', 'daily', machineId, startDate, endDate],
    queryFn: () => machineOperationAnalysisApi.getAvailabilityByDay(machineId!, startDate, endDate),
    enabled: Boolean(machineId && startDate && endDate),
  })
}

export function useHourlyAvailability(
  machineId: string | undefined,
  startDate: string,
  endDate: string,
) {
  return useQuery({
    queryKey: ['machine-operation-analysis', 'hourly', machineId, startDate, endDate],
    queryFn: () => machineOperationAnalysisApi.getAvailabilityByHour(machineId!, startDate, endDate),
    enabled: Boolean(machineId && startDate && endDate),
  })
}

export function useTimeline(
  machineId: string | undefined,
  startDate: string,
  endDate: string,
) {
  return useQuery({
    queryKey: ['machine-operation-analysis', 'timeline', machineId, startDate, endDate],
    queryFn: () => machineOperationAnalysisApi.getTimeline(machineId!, startDate, endDate),
    enabled: Boolean(machineId && startDate && endDate),
  })
}

export function useTimelineBatch(
  machineIds: string[] | undefined,
  startDate: string,
  endDate: string,
) {
  const ids = machineIds ?? []
  return useQuery({
    queryKey: ['machine-operation-analysis', 'timeline-batch', ids, startDate, endDate],
    queryFn: () => machineOperationAnalysisApi.getTimelineBatch(ids, startDate, endDate),
    enabled: Boolean(ids.length > 0 && startDate && endDate),
  })
}

